import {
  createServer,
  type IncomingMessage,
  type ServerResponse,
} from "node:http";
import { DatabaseSync } from "node:sqlite";
import { createHash } from "node:crypto";
import { readFileSync, existsSync, statSync } from "node:fs";
import { extname, resolve } from "node:path";
import { z } from "zod";
import { clean } from "./src/model.ts";
const port = Number(process.env.PORT ?? 4191);
const origin = process.env.FLOWSPACE_ORIGIN ?? "http://127.0.0.1:" + port;
if (new URL(origin).origin !== origin)
  throw Error("Use a canonical origin without a trailing slash");
const db = new DatabaseSync(process.env.FLOWSPACE_DB ?? "snapshots.sqlite");
db.exec(
  "CREATE TABLE IF NOT EXISTS snapshots (id TEXT PRIMARY KEY, owner TEXT NOT NULL, expires INTEGER NOT NULL, body TEXT NOT NULL)",
);
const digest = (s: string) => createHash("sha256").update(s).digest("hex");

const publish = z.strictObject({
  owner: z.string().regex(/^[a-f0-9]{64}$/),
  project: z.unknown(),
  duplicate: z.boolean(),
  days: z.number().int().min(0).max(365),
});
const max = 4 * 1024 * 1024;
const rates = new Map<string, number>();
setInterval(() => rates.clear(), 60000).unref();
const purge = () =>
  db
    .prepare("DELETE FROM snapshots WHERE expires>0 AND expires<=?")
    .run(Date.now());
purge();
setInterval(purge, 60000).unref();
async function api(req: IncomingMessage, res: ServerResponse) {
  res.setHeader("Content-Type", "application/json");
  function finish(status: number, body = "{}") {
    res.writeHead(status);
    res.end(body);
  }
  const rule = req.socket.remoteAddress + ":" + req.method,
    n = (rates.get(rule) ?? 0) + 1;
  rates.set(rule, n);
  if (n > (req.method === "POST" ? 15 : 180)) return finish(429);
  if (req.method !== "GET" && req.headers.origin !== origin) return finish(403);
  if (req.method === "POST" && req.url === "/api/snapshots") {
    if (req.headers["content-type"] !== "application/json") return finish(415);
    if (Number(req.headers["content-length"]) > max) return finish(413);
    let size = 0;
    const buffers: Buffer[] = [];
    for await (const chunk of req) {
      size += chunk.length;
      if (size > max) return finish(413);
      buffers.push(chunk);
    }
    const body = publish.parse(JSON.parse(Buffer.concat(buffers).toString()));
    const p = clean(body.project);
    if (
      p.history.length ||
      p.others.length > 50 ||
      [p, ...p.others].some((d) => d.nodes.length + d.edges.length > 3000)
    )
      return finish(400);
    const owner = body.owner,
      id = digest(owner),
      published = Date.now(),
      expires = body.days ? published + body.days * 86400000 : 0;
    const snapshot = {
      project: p,
      duplicate: body.duplicate,
      published,
      expires,
    };
    if (
      (db.prepare("SELECT count(*) AS n FROM snapshots").get()!.n as number) >=
      250
    )
      return finish(507);
    db.prepare("INSERT INTO snapshots VALUES (?,?,?,?)").run(
      digest(id),
      digest("revoke:" + owner),
      expires,
      JSON.stringify(snapshot),
    );
    return finish(201, JSON.stringify({ id, published, expires }));
  }
  const match = req.url?.match(/^\/api\/snapshots\/([a-f0-9]{64})$/);
  if (!match) return finish(404);
  const id = digest(match[1]);
  if (req.method === "DELETE") {
    const token = req.headers.authorization?.match(
      /^Bearer ([a-f0-9]{64})$/,
    )?.[1];
    if (!token) return finish(403);
    const r = db
      .prepare("DELETE FROM snapshots WHERE id=? AND owner=?")
      .run(id, digest("revoke:" + token));
    return finish(r.changes ? 200 : 404);
  }
  if (req.method === "GET") {
    const row = db
      .prepare(
        "SELECT body FROM snapshots WHERE id=? AND (expires=0 OR expires>?)",
      )
      .get(id, Date.now());
    return row ? finish(200, String(row.body)) : finish(404);
  }
  return finish(405);
}
const types: Record<string, string> = {
  ".txt": "text/plain",
  ".js": "text/javascript",
  ".css": "text/css",
  ".woff2": "font/woff2",
  ".html": "text/html",
  ".webmanifest": "application/manifest+json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
};
createServer(async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  try {
    if (req.headers.host !== new URL(origin).host) {
      res.writeHead(403);
      return res.end();
    }
    if (req.url?.startsWith("/api/")) return await api(req, res);
    const path = new URL(req.url!, origin).pathname;
    const file = resolve("dist", path === "/" ? "index.html" : "." + path);
    if (
      !file.startsWith(resolve("dist") + "/") ||
      !types[extname(file)] ||
      !existsSync(file) ||
      !statSync(file).isFile()
    ) {
      res.writeHead(404);
      return res.end();
    }
    res.setHeader("Content-Type", types[extname(file)]);
    res.end(readFileSync(file));
  } catch {
    if (!res.headersSent) res.writeHead(400);
    res.end();
  }
}).listen(port, "127.0.0.1", () =>
  console.log("Flowspace listening on", origin),
);

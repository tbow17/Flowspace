import { spawn } from "node:child_process";
import { once } from "node:events";
import { DatabaseSync } from "node:sqlite";
import { randomBytes } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import assert from "node:assert/strict";
import { example } from "./src/model.ts";
const dir = mkdtempSync(resolve(tmpdir(), "flow-share-")),
  file = resolve(dir, "test.sqlite");
const port = 48716,
  origin = "http://127.0.0.1:" + port,
  url = origin + "/api/snapshots";
const server = spawn(process.execPath, ["serve.ts"], {
  env: {
    ...process.env,
    PORT: String(port),
    FLOWSPACE_DB: file,
    FLOWSPACE_ORIGIN: origin,
  },
});
const secret = () => randomBytes(32).toString("hex");
const owner = secret(),
  body = { project: example(), duplicate: false, days: 1, owner };
function post(data, source = origin) {
  return fetch(url, {
    method: "POST",
    headers: { origin: source, "content-type": "application/json" },
    body: JSON.stringify(data),
  });
}
try {
  await Promise.race([
    once(server.stdout, "data"),
    once(server, "exit").then(() => {
      throw Error("Server quit");
    }),
  ]);
  assert.equal((await post(body, "https://example.invalid")).status, 403);
  assert.equal((await post({ ...body, project: {} })).status, 400);
  assert.equal((await post({ ...body, days: -1 })).status, 400);
  assert.equal(
    (await post({ ...body, project: "x".repeat(4200000) })).status,
    413,
  );
  const created = await post(body);
  assert.equal(created.status, 201);
  const { id } = await created.json();
  const resource = url + "/" + id;
  const read = await fetch(resource);
  assert.equal(read.headers.get("cache-control"), "no-store");
  assert.equal((await read.text()).includes(owner), false);
  const remove = (token) =>
    fetch(resource, {
      method: "DELETE",
      headers: { origin, Authorization: "Bearer " + token },
    });
  assert.equal((await remove(secret())).status, 404);
  assert.equal((await fetch(resource)).status, 200);
  const db = new DatabaseSync(file);
  db.prepare("UPDATE snapshots SET expires=?").run(Date.now() - 1);
  db.close();
  assert.equal((await fetch(resource)).status, 404);
  assert.equal((await remove(owner)).status, 200);
  for (let i = 0; i < 10; i++) await post({});
  assert.equal((await post(body)).status, 429);
  console.log(
    "Snapshot origin, schema, size, owner, no-store, expiry, removal and rate checks passed on temporary local server.",
  );
} finally {
  server.kill();
  rmSync(dir, { recursive: true, force: true });
}

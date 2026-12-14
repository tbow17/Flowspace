import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { mkdtempSync, writeFileSync, unlinkSync, rmSync } from "node:fs";
import { resolve } from "node:path";
import { tmpdir } from "node:os";
import assert from "node:assert/strict";
import { example } from "./src/model.ts";
import { compile } from "./src/compiler.ts";
const dir = mkdtempSync(resolve(tmpdir(), "flowspace-")),
  file = resolve(dir, "example.flowspace.json"),
  old = resolve(dir, "older.flowspace.json"),
  p = example();
const client = new Client({ name: "flowspace-check", version: "1" });
try {
  writeFileSync(old, JSON.stringify(compile(p)));
  const previous = p.modified;
  p.modified++;
  p.edges[0].data.spec = { role: "Requires" };
  writeFileSync(file, JSON.stringify(compile(p)));
  writeFileSync(
    resolve(dir, "private.flowspace.json"),
    JSON.stringify(compile(example())),
  );
  await client.connect(
    new StdioClientTransport({
      command: process.execPath,
      args: [resolve("mcp.ts"), file, old],
    }),
  );
  const call = (action, extra = {}) =>
    client.callTool({
      name: "flowspace_read",
      arguments: { project: p.id, diagram: p.diagramId, action, ...extra },
    });
  assert.equal(
    JSON.parse(
      (await client.readResource({ uri: "flowspace://projects" })).contents[0]
        .text,
    ).length,
    2,
  );
  assert.equal((await call("list")).structuredContent.total, 2);
  assert.equal(
    (await call("nodes", { limit: 2 })).structuredContent.items.length,
    2,
  );
  assert.equal(
    (await call("changes", { previous })).structuredContent.total,
    1,
  );
  assert.equal(
    (await call("dependencies", { node: p.nodes[0].id })).structuredContent
      .nodes.total,
    2,
  );
  assert.equal(
    (await call("dependencies", { node: p.nodes[0].id, depth: 0 }))
      .structuredContent.nodes.total,
    1,
  );
  assert.equal(
    (await call("connected", { node: p.nodes[0].id, depth: 0 }))
      .structuredContent.nodes.total,
    1,
  );
  assert.equal((await call("summary", { project: "unknown" })).isError, true);
  unlinkSync(file);
  unlinkSync(old);
  assert.equal((await call("summary")).isError, true);
  console.log(
    "Official client verified snapshot discovery, filtering, changes, dependencies, denial and removal",
  );
} finally {
  await client.close();
  rmSync(dir, { recursive: true, force: true });
}

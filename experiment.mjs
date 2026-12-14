import { chromium } from "playwright";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { resolve } from "node:path";
import { tmpdir } from "node:os";
import { mkdtempSync, rmSync, writeFileSync, statSync } from "node:fs";
import { blank, block, link } from "./src/model.ts";
import { compile } from "./src/compiler.ts";
import assert from "node:assert/strict";
const dir = mkdtempSync(resolve(tmpdir(), "flowspace-bench-")),
  file = resolve(dir, "fixture.flowspace.json");
const browser = await chromium.launch(),
  client = new Client({ name: "experiment", version: "1" });
const size = (x) =>
  Buffer.byteLength(typeof x === "string" ? x : JSON.stringify(x));
try {
  await client.connect(
    new StdioClientTransport({
      command: process.execPath,
      args: [resolve("mcp.ts"), file],
    }),
  );
  for (const count of [6, 30, 120]) {
    const p = blank("Dispatch");
    p.id = "dispatch";
    p.modified = 1;
    p.globals = { details: { Requirements: "Log all attempts." } };
    const facts = ["Log all attempts."];
    const relevant = [...facts];
    p.nodes.push({
      ...block("Note", { x: 0, y: -165 }, { title: facts[0] }),
      id: "policy",
    });
    for (let i = 0; i < count; i++) {
      const fact = "Retry " + ((i % 4) + 1) + " times.";
      const n = block(
        "Rounded",
        { x: (i % 3) * 330, y: Math.floor(i / 3) * 160 },
        {
          title: "Step " + i,
          description: fact,
          spec: { details: { Requirements: fact } },
        },
      );
      n.id = "n" + i;
      p.nodes.push(n);
      facts.push("Step " + i + ". " + fact);
      if (i < 3) relevant.push(fact);
      if (i % 3) {
        const e = link(n.id, "n" + (i - 1), "left", "right", {
          label: "Requires",
          spec: { role: "Requires" },
        });
        e.id = "e" + i;
        p.edges.push(e);
        facts.push("Step " + i + " requires step " + (i - 1) + ".");
      }
    }
    const full = compile(p),
      selected = compile(p, "Dependency chain", ["n2"]);
    writeFileSync(file, JSON.stringify(full));
    const res = await client.callTool({
      name: "flowspace_read",
      arguments: {
        action: "dependencies",
        project: p.id,
        diagram: "overview",
        node: "n2",
      },
    });
    const mcp = res.structuredContent;
    for (const b of [full, selected, mcp])
      for (const fact of relevant) assert.ok(JSON.stringify(b).includes(fact));
    assert.deepEqual(
      mcp.edges.items,
      JSON.parse(JSON.stringify(selected.diagrams[0].edges)),
    );
    assert.equal(mcp.nodes.total, 3);
    const page = await browser.newPage();
    await page.goto("http://127.0.0.1:4191/#editor");
    await page
      .locator("#import")
      .setInputFiles({
        name: "fixture.json",
        mimeType: "application/json",
        buffer: Buffer.from(JSON.stringify(p)),
      });
    await page
      .locator(".react-flow__node[data-id=n2]")
      .waitFor({ state: "attached" });
    await page.getByTitle("Export", { exact: true }).click();
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      page.getByText("PNG · Image").click(),
    ]);
    console.log({
      count,
      naturalBytes: size(facts.join(" ")),
      PNG: statSync(await download.path()).size,
      full: size(full),
      scoped: size(selected),
      MCP: size(mcp),
    });
    await page.close();
  }
} finally {
  await browser.close();
  await client.close();
  rmSync(dir, { recursive: true, force: true });
}

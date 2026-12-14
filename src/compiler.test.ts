import { it, expect } from "vitest";
import { example, clean } from "./model";
import { versions, swap } from "./versions";
import { compare, compile, render, restricted } from "./compiler";
import { brief } from "./handoff";
it("migrates, switches without losing groups or rules and round trips history", () => {
  const old = { ...example(), version: 1 };
  const p = clean(old);
  p.globals = { details: { Requirements: "never lose" } };
  const q = swap(p, undefined, "Detail");
  q.history = versions(q, "Release");
  expect(clean(JSON.parse(JSON.stringify(q)))).toEqual(q);
  expect(swap(q, p.diagramId).nodes).toEqual(p.nodes);
  expect(compile(q).diagrams).toHaveLength(2);
});
it("retains prerequisite closure and globals, excludes private details and orphan links", () => {
  const p = example();
  p.globals = { details: { Requirements: "retain" } };
  p.edges[0].data.spec = { role: "Requires" };
  p.nodes[1].data.spec = { omit: ["Description"] };
  p.nodes[2].data.spec = { hidden: true };
  const b = compile(p, "Selected nodes", [p.nodes[0].id]);
  expect(b.diagrams[0].nodes).toHaveLength(2);
  expect(b.globals?.details?.Requirements).toBe("retain");
  expect(restricted(p)).toBe(true);
  for (const t of [render(compile(p), "JSON"), brief(p)]) {
    expect(t).not.toContain("Payment gateway");
    expect(t).not.toContain(p.nodes[2].id);
  }
});
it("separates position changes from meaning", () => {
  const p = example(),
    q = clean(p);
  q.nodes[0].position.x += 50;
  expect(compare(p, q).semantic).toEqual([]);
  expect(compare(p, q).visualDiagrams).toEqual(["overview"]);
  q.nodes[1].data.spec = { details: { Constraints: "new" } };
  expect(compare(p, q).semantic).toHaveLength(1);
});
it("protects filenames but keeps excluded changes visible for human review", async () => {
  const { briefFile } = await import("./handoff");
  const p = example();
  p.globals = { omit: ["Title"] };
  p.nodes[0].data.spec = {
    omit: ["Requirements"],
    details: { Requirements: "private" },
  };
  const q = clean(p);
  q.nodes[0].data.spec!.details!.Requirements = "updated";
  expect(briefFile(q).name).not.toContain(q.name);
  expect(JSON.stringify(compile(q))).not.toContain("updated");
  expect(JSON.stringify(compare(p, q))).toContain("updated");
});
it("strict MCP depth and context closure are distinct", async () => {
  const { subset } = await import("./compiler");
  const p = example();
  for (const e of p.edges.slice(0, 2)) e.data.spec = { role: "Requires" };
  const g = compile(p).diagrams[0],
    start = [p.nodes[0].id];
  expect(subset(g, "Dependency chain", start, "", 0, false).nodes).toHaveLength(
    1,
  );
  expect(subset(g, "Dependency chain", start, "", 1, false).nodes).toHaveLength(
    2,
  );
  expect(subset(g, "Selected nodes", start).nodes).toHaveLength(3);
});

import { it, expect } from "vitest";
import { example } from "./model";
import { proposed } from "./proposals";
it("rejects stale, unknown, unsafe and inconsistent operations atomically", () => {
  const p = example(),
    n = p.nodes[0],
    base = { project: p.id, diagram: p.diagramId, base: p.modified };
  const add = { op: "addNode", id: "a", title: "Archive" };
  const update = { op: "updateNode", id: n.id, requirements: "Retention" };
  const operations = [
    add,
    update,
    { op: "addEdge", id: "edge", source: n.id, target: "a" },
  ];
  const q = { ...base, operations };
  expect(proposed(p, q).nodes).toHaveLength(9);
  expect(
    proposed(p, q, new Set([1])).nodes[0].data.spec?.details?.Requirements,
  ).toBe("Retention");
  expect(() => proposed(p, q, new Set([2]))).toThrow();
  expect(() => proposed(p, { ...q, base: 1 })).toThrow();
  expect(() =>
    proposed(p, { ...q, operations: [{ ...add, script: "x" }] }),
  ).toThrow();
  expect(() =>
    proposed(p, { ...q, operations: [{ op: "removeNode", id: n.id }] }),
  ).toThrow();
  expect(p.nodes).toHaveLength(8);
});

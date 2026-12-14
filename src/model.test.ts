import { it, expect } from "vitest";
import { clean, example } from "./model";
import { copyGraph, world, group, ungroup, remove } from "./actions";
import { get, set, travel } from "./store";
it("preserves persisted fields and rejects corrupt graphs", () => {
  const p = example();
  expect(clean(JSON.parse(JSON.stringify(p)))).toEqual(p);
  expect(() => clean({ ...p, version: 3 })).toThrow();
  expect(() => clean({ ...p, nodes: p.nodes.slice(1) })).toThrow();
  expect(() => clean({ ...p, nodes: [...p.nodes, p.nodes[0]] })).toThrow();
  p.nodes[0].data.fill = "url(https://invalid)";
  expect(() => clean(p)).toThrow();
});
it("groups without moving children, copies a subgraph, cascades and restores", () => {
  const p = example();
  p.nodes[0].selected = p.nodes[1].selected = true;
  set({ p });
  group();
  const g = get().p;
  expect(world(g.nodes[1], g.nodes)).toEqual(p.nodes[0].position);
  const duplicate = copyGraph(g);
  expect(duplicate.edges).toHaveLength(1);
  expect(duplicate.edges[0].source).toBe(duplicate.nodes[1].id);
  expect(duplicate.nodes[1].parentId).toBe(duplicate.nodes[0].id);
  expect(duplicate.nodes[1].id).not.toBe(p.nodes[0].id);
  ungroup();
  expect(get().p.nodes[0].position).toEqual(p.nodes[0].position);
  remove();
  expect(get().p.edges).toHaveLength(4);
  travel();
  expect(get().p.edges).toHaveLength(6);
  travel(true);
  expect(get().p.edges).toHaveLength(4);
});
it("round-trips a large group and cleans its own wires on ungroup", () => {
  const p = example();
  p.nodes[0].selected = p.nodes[1].selected = true;
  p.nodes[0].position.x = -55000;
  set({ p });
  group();
  const grouped = get().p;
  const id = grouped.nodes[0].id;
  grouped.edges[0].source = id;
  expect(() => clean(grouped)).not.toThrow();
  ungroup();
  expect(clean(get().p).edges).toHaveLength(5);
  travel();
  expect(clean(get().p).edges[0].source).toBe(id);
});
it("preserves nested groups in world space, duplication and schema validation", () => {
  const p = example();
  p.nodes[0].selected = p.nodes[1].selected = true;
  set({ p });
  group();
  const next = get().p;
  set({
    p: {
      ...next,
      nodes: next.nodes.map((n, i) => ({ ...n, selected: i === 0 || i === 3 })),
    },
  });
  group();
  const nested = clean(get().p);
  expect(world(nested.nodes[2], nested.nodes)).toEqual(p.nodes[0].position);
  expect(copyGraph(get().p).nodes).toHaveLength(5);
});

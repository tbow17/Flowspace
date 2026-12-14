import { expect, it } from "vitest";
import {
  components,
  inspect,
  walk,
  path,
  dependencies,
  type Network,
} from "./graph";
function chain(count: number): Network {
  const nodes = Array.from({ length: count }, (_, i) => ({
    id: String(i),
    title: String(i),
    description: "",
  }));
  return {
    nodes,
    edges: nodes.slice(1).map(({ id }, i) => ({
      id: "e" + id,
      source: String(i),
      target: id,
      role: "Requires",
      direction: "Forward",
      label: "",
    })),
  };
}
it("keeps dependency order separate from recurring workflows", () => {
  const g = chain(3);
  g.edges.push({
    ...g.edges[0],
    id: "b",
    source: "2",
    target: "2",
    role: "Triggers",
  });
  expect(inspect(g).order).toEqual(["2", "1", "0"]);
  expect(inspect(g).issues[0].message).toContain("Workflow loop");
  g.edges.push({ ...g.edges[0], id: "c", source: "2", target: "0" });
  expect(inspect(g).order).toBeNull();
  expect(components(g, dependencies)).toHaveLength(1);
  expect(walk(g, ["1"], { direction: "in", depth: 1, dfs: true }).ids).toEqual([
    "1",
    "0",
  ]);
  expect(path(g, "0", "2")).toEqual(["0", "e1", "1", "e2", "2"]);
  expect(path(g, "0", "2", 1)).toEqual([]);
});
it("handles long chains, parallel edges and an island without recursion", () => {
  const g = chain(5000);
  g.edges.pop();
  g.edges.push({ ...g.edges[0], id: "p" });
  expect(inspect(g).sections).toHaveLength(2);
  expect(walk(g, ["0"]).ids).toHaveLength(4999);
  expect(walk(g, ["0"], { roles: ["Leads to"] }).ids).toEqual(["0"]);
});

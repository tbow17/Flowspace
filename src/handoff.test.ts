import { it, expect } from "vitest";
import { brief, workspaceFile, parseWorkspace } from "./handoff";
import { example, clean } from "./model";
import { stroke } from "./ink";
it("keeps duplicate names unambiguous and diagram text inside data", async () => {
  const p = example();
  p.name = "</title><script>alert(1)</script>";
  p.nodes[0].data.title = p.nodes[1].data.title = "\n```\nbad";
  const md = brief(p);
  expect(md.split("```")).toHaveLength(3);
  const graph = JSON.parse(md.split("```json")[1].split("```")[0]);
  expect(graph.elements[0].title).toBe(p.nodes[0].data.title);
  expect(graph.connections[0].sourceId).toBe(graph.elements[0].id);
  expect(graph.connections[0].targetId).toBe(graph.elements[1].id);
  expect(graph.connections[2].label).toBe("Yes");
  const html = await workspaceFile(p, "").text();
  expect(html).not.toContain("<script>");
  expect(parseWorkspace(html)).toEqual(p);
  expect(() => parseWorkspace("<b>broken</b>")).toThrow();
});
it("reads old graphs and rejects invalid pen data", () => {
  const p = example();
  expect(clean(p)).toEqual(p);
  const n = stroke([{ x: 40, y: 30 }], "#000000", 3);
  p.nodes.push(n);
  expect(clean(p)).toEqual(p);
  n.data.points = [[2, 3]];
  expect(() => clean(p)).toThrow();
});
it("flags missing decisions and free ends without inferring extra workflow steps", async () => {
  const { analyse } = await import("./agentGraph");
  const p = example();
  expect(analyse(p).checks.map((c) => c.id)).toEqual([p.nodes[7].id]);
  const connected = example();
  connected.edges.push({
    ...connected.edges[0],
    id: "note-link",
    source: connected.nodes[7].id,
  });
  expect(analyse(connected).checks).toEqual([]);
  p.edges[2].data.label = "";
  const a = analyse(p);
  expect(a.checks[0].id).toBe(p.edges[2].id);
  p.nodes[0].data.kind = "Point";
  expect(analyse(p).routes[0].loose).toBe(true);
  expect(brief(p, "Plan")).toContain("Do not modify files");
});

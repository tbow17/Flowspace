import { fitContent } from "./layout";
import {
  type Graph,
  type Block,
  type Data,
  type Wire,
  block,
  uid,
} from "./model";
import { change, get, select } from "./store";
export function world(n: Block, nodes: Block[]) {
  let { x, y } = n.position;
  while (n.parentId) {
    const parent = nodes.find((g) => g.id === n.parentId);
    if (!parent) break;
    x += parent.position.x;
    y += parent.position.y;
    n = parent;
  }
  return { x, y };
}
function topSelected(nodes: Block[]) {
  const ancestors = new Set<string>();
  return nodes.filter((n) => {
    const nested = n.parentId && ancestors.has(n.parentId);
    if (n.selected || nested) ancestors.add(n.id);
    return n.selected && !nested;
  });
}
export function bounds(nodes: Block[], all = nodes) {
  const pts = nodes.map((n) => world(n, all));
  const x = Math.min(...pts.map((p) => p.x)),
    y = Math.min(...pts.map((p) => p.y));
  return {
    x,
    y,
    width: Math.max(...nodes.map((n, i) => pts[i].x + n.width)) - x,
    height: Math.max(...nodes.map((n, i) => pts[i].y + n.height)) - y,
  };
}
export function patchNode(data: Partial<Data>, props: Partial<Block> = {}) {
  change({
    nodes: get().p.nodes.map((n) =>
      n.selected && n.data.kind !== "Point"
        ? fitContent({ ...n, ...props, data: { ...n.data, ...data } })
        : n,
    ),
  });
}
export function patchEdge(data: Partial<Wire>) {
  change({
    edges: get().p.edges.map((e) =>
      e.selected ? { ...e, data: { ...e.data, ...data } } : e,
    ),
  });
}
export function remove() {
  const { nodes, edges } = get().p,
    ids = new Set(nodes.filter((n) => n.selected).map((n) => n.id));
  if (!ids.size && !edges.some((e) => e.selected)) return;
  drop(ids, false);
}
function drop(ids: Set<string>, ungrouping: boolean) {
  const { nodes, edges } = get().p;
  const keep = edges.filter(
    (e) =>
      (ungrouping || !e.selected) && !ids.has(e.source) && !ids.has(e.target),
  );
  const attached = new Set(keep.flatMap((e) => [e.source, e.target]));
  change({
    edges: keep,
    nodes: nodes
      .filter(
        (n) =>
          !ids.has(n.id) && (n.data.kind !== "Point" || attached.has(n.id)),
      )
      .map((n) =>
        n.parentId && ids.has(n.parentId)
          ? {
              ...n,
              parentId: undefined,
              selected: ungrouping,
              position: world(n, nodes),
            }
          : n,
      ),
  });
}
export function group() {
  const { nodes } = get().p,
    list = topSelected(nodes).filter((n) => n.data.kind !== "Point");
  if (!list.length) return;
  const b = bounds(list, nodes),
    g = block("Group", { x: b.x - 30, y: b.y - 55 });
  g.width = b.width + 60;
  g.height = b.height + 85;
  g.selected = true;
  change({
    nodes: [
      g,
      ...nodes.map((n) => {
        if (!list.includes(n)) return { ...n, selected: false };
        const pos = world(n, nodes);
        return {
          ...n,
          parentId: g.id,
          selected: false,
          position: { x: pos.x - g.position.x, y: pos.y - g.position.y },
        };
      }),
    ],
  });
}
export function ungroup() {
  const { nodes } = get().p;
  const ids = new Set(
    nodes
      .filter((n) => n.selected)
      .map((n) => (n.data.kind === "Group" ? n.id : (n.parentId ?? ""))),
  );
  if ([...ids].some(Boolean)) drop(ids, true);
}
export function copyGraph({ nodes, edges }: Graph, offset = 36): Graph {
  const ids = new Set(nodes.filter((n) => n.selected).map((n) => n.id));
  for (const n of nodes) if (n.parentId && ids.has(n.parentId)) ids.add(n.id);
  const points = new Set(
    nodes.filter((n) => n.data.kind === "Point").map((n) => n.id),
  );
  for (const e of edges)
    if (e.selected)
      for (const id of [e.source, e.target]) if (points.has(id)) ids.add(id);
  const map = new Map([...ids].map((id) => [id, uid()]));
  return {
    nodes: nodes
      .filter((n) => ids.has(n.id))
      .map((n) => {
        const parentId = n.parentId ? map.get(n.parentId) : undefined,
          pos = world(n, nodes);
        return {
          ...n,
          id: map.get(n.id)!,
          parentId,
          selected: !parentId && n.data.kind !== "Point",
          position: parentId
            ? n.position
            : { x: pos.x + offset, y: pos.y + offset },
        };
      }),
    edges: edges
      .filter((e) => ids.has(e.source) && ids.has(e.target))
      .map((e) => ({
        ...e,
        id: uid(),
        source: map.get(e.source)!,
        target: map.get(e.target)!,
        selected: points.has(e.source),
      })),
  };
}
let clipboard: Graph | undefined;
export function copy() {
  clipboard = copyGraph(get().p);
}
export function paste(duplicate = false) {
  const graph = duplicate ? copyGraph(get().p) : clipboard;
  if (!graph?.nodes.length) return;
  const { nodes, edges } = get().p;
  change({
    nodes: [...nodes.map((n) => ({ ...n, selected: false })), ...graph.nodes],
    edges: [...edges.map((e) => ({ ...e, selected: false })), ...graph.edges],
  });
  if (!duplicate) clipboard = copyGraph(graph);
}
export function align(axis: "x" | "y", factor: number) {
  const { nodes } = get().p,
    size = axis === "x" ? "width" : "height";
  const list = topSelected(nodes).filter((n) => n.draggable !== false);
  if (list.length < 2) return;
  const b = bounds(list, nodes);
  list.sort((a, b) => world(a, nodes)[axis] - world(b, nodes)[axis]);
  const gap =
    (b[size] - list.reduce((v, n) => v + n[size], 0)) / (list.length - 1);
  let cursor = b[axis];
  const targets = new Map(
    list.map((n) => {
      const target =
        factor < 0 ? cursor : b[axis] + factor * (b[size] - n[size]);
      cursor += n[size] + gap;
      return [n.id, target];
    }),
  );
  change({
    nodes: nodes.map((n) =>
      targets.has(n.id)
        ? {
            ...n,
            position: {
              ...n.position,
              [axis]:
                n.position[axis] + targets.get(n.id)! - world(n, nodes)[axis],
            },
          }
        : n,
    ),
  });
}
export function all() {
  select([...get().p.nodes, ...get().p.edges].map((n) => n.id));
}

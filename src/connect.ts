import type { Connection, XYPosition } from "@xyflow/react";
import { block, link } from "./model";
import { get, change, set, select } from "./store";
export function connect(
  from: XYPosition,
  to: XYPosition,
  c?: Connection,
  replacing?: string,
) {
  const { p } = get(),
    nodes = p.nodes.map((n) => (n.selected ? { ...n, selected: false } : n));
  function end(pos: XYPosition) {
    for (const n of [...nodes].reverse()) {
      if (
        n.data.kind === "Stroke" ||
        n.data.kind === "Point" ||
        n.data.kind === "Group"
      )
        continue;
      const parent = p.nodes.find((g) => g.id === n.parentId);
      const x =
          (pos.x - n.position.x - (parent?.position.x ?? 0)) / n.width - 0.5,
        y = (pos.y - n.position.y - (parent?.position.y ?? 0)) / n.height - 0.5;
      if (Math.max(Math.abs(x), Math.abs(y)) <= 0.55)
        return [
          n.id,
          Math.abs(x) > Math.abs(y)
            ? x < 0
              ? "left"
              : "right"
            : y < 0
              ? "top"
              : "bottom",
        ];
    }
    const n = block("Point", { x: pos.x - 1, y: pos.y - 1 });
    nodes.push(n);
    return [n.id, "right"];
  }
  const [a, s] = c ? [c.source, c.sourceHandle!] : end(from),
    [b, t] = c ? [c.target, c.targetHandle!] : end(to);
  const edge = link(
    a,
    b,
    s,
    t,
    nodes.some((n) => n.data.kind === "Point" && (n.id === a || n.id === b))
      ? { route: "Straight" }
      : {},
  );
  const edges = replacing
    ? p.edges.map((e) =>
        e.id === replacing
          ? { ...edge, id: e.id, data: e.data, selected: true }
          : e,
      )
    : [
        ...p.edges.map((e) => ({ ...e, selected: false })),
        { ...edge, selected: true },
      ];
  const ids = new Set(edges.flatMap((e) => [e.source, e.target]));
  change({
    nodes: nodes.filter((n) => n.data.kind !== "Point" || ids.has(n.id)),
    edges,
  });
  set({ tool: "Select", panel: true });
  // React Flow finishes its pointer selection after the connection callback.
  if (c)
    requestAnimationFrame(() => {
      if (get().p.id === p.id) select([replacing ?? edge.id]);
    });
}

import { graphlib, layout } from "@dagrejs/dagre";
import type { Diagram } from "./model";
self.onmessage = ({
  data: { d, rankdir },
}: MessageEvent<{ d: Diagram; rankdir: "LR" | "TB" }>) => {
  const g = new graphlib.Graph({ multigraph: true })
    .setGraph({ rankdir, ranksep: 85, nodesep: 60 })
    .setDefaultEdgeLabel(() => ({}));
  const owner = new Map<string, string>();
  for (const n of d.nodes)
    owner.set(n.id, n.parentId ? owner.get(n.parentId)! : n.id);
  for (const n of d.nodes)
    if (!n.parentId) g.setNode(n.id, { width: n.width, height: n.height });
  for (const e of d.edges) {
    const a = owner.get(e.source)!,
      b = owner.get(e.target)!;
    if (a !== b) g.setEdge(a, b, {}, e.id);
  }
  layout(g);
  self.postMessage(
    d.nodes.map((n) => {
      if (n.parentId || n.draggable === false) return n;
      const { x, y } = g.node(n.id);
      return { ...n, position: { x: x - n.width / 2, y: y - n.height / 2 } };
    }),
  );
};

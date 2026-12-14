import { useRef, useState, type PointerEvent } from "react";
import { useReactFlow, type XYPosition } from "@xyflow/react";
import { change, get, select } from "./store";
import type { Wire } from "./model";
type XY = XYPosition;
const zero = { x: 0, y: 0 };

export function useWireDrag(id: string) {
  const { getZoom } = useReactFlow();
  const start = useRef<{
    x: number;
    y: number;
    pointer: number;
    free: boolean;
    zoom: number;
  } | null>(null);
  const [preview, show] = useState<{ delta: XY; free: boolean }>();
  function finish() {
    start.current = null;
    show(undefined);
  }
  function move(e: PointerEvent<SVGGElement>) {
    const s = start.current;
    if (!s || s.pointer !== e.pointerId) return;
    const dx = e.clientX - s.x,
      dy = e.clientY - s.y;
    const delta = { x: dx / s.zoom, y: dy / s.zoom };
    if (e.type === "pointermove") {
      show(Math.hypot(dx, dy) > 3 ? { delta, free: s.free } : undefined);
      return;
    }
    finish();
    if (Math.hypot(dx, dy) <= 3) return;
    const { p } = get(),
      edge = p.edges.find((w) => w.id === id);
    if (!edge) return;
    select([id]);
    const { nodes, edges } = get().p;
    if (s.free) {
      change({
        nodes: nodes.map((n) =>
          n.id === edge.source || n.id === edge.target
            ? {
                ...n,
                position: {
                  x: n.position.x + delta.x,
                  y: n.position.y + delta.y,
                },
              }
            : n,
        ),
      });
    } else {
      const base = edge.data.bend ?? zero;
      change({
        edges: edges.map((w) =>
          w.id === id
            ? {
                ...w,
                data: {
                  ...w.data,
                  bend: { x: base.x + delta.x, y: base.y + delta.y },
                },
              }
            : w,
        ),
      });
    }
  }
  return {
    preview,
    handlers: {
      onPointerDown: (e: PointerEvent<SVGGElement>) => {
        const { p, tool } = get();
        if (
          tool !== "Select" ||
          e.button !== 0 ||
          !e.isPrimary ||
          e.ctrlKey ||
          e.metaKey ||
          e.shiftKey
        )
          return;
        const edge = p.edges.find((w) => w.id === id);
        if (!edge) return;
        const free = [edge.source, edge.target].every((key) =>
          p.nodes.some((n) => n.id === key && n.data.kind === "Point"),
        );
        start.current = {
          pointer: e.pointerId,
          x: e.clientX,
          y: e.clientY,
          free,
          zoom: getZoom(),
        };
        e.currentTarget.setPointerCapture(e.pointerId);
      },
      onPointerMove: move,
      onPointerUp: move,
      onPointerCancel: finish,
      onLostPointerCapture: finish,
    },
  };
}

function rounded(points: XY[]) {
  const pts = points.filter(
    (p, i) => !i || p.x !== points[i - 1].x || p.y !== points[i - 1].y,
  );
  let path = "M" + pts[0].x + " " + pts[0].y;
  for (let i = 1; i < pts.length - 1; i++) {
    const p = pts[i];
    function towards(q: XY) {
      const dx = q.x - p.x,
        dy = q.y - p.y,
        r = Math.min(0.45, 12 / Math.hypot(dx, dy));
      return p.x + r * dx + " " + (p.y + r * dy);
    }
    path +=
      " L" +
      towards(pts[i - 1]) +
      " Q" +
      p.x +
      " " +
      p.y +
      " " +
      towards(pts[i + 1]);
  }
  return path + " L" + pts.at(-1)!.x + " " + pts.at(-1)!.y;
}
export function bentPath(
  route: Wire["route"],
  s: XY,
  t: XY,
  m: XY,
  sourceSide: string,
  targetSide: string,
  loop: boolean,
) {
  if (route === "Straight" && !loop)
    return `M${s.x} ${s.y} L${m.x} ${m.y} L${t.x} ${t.y}`;
  if (route === "Curve" || loop) {
    const x = 2 * m.x - (s.x + t.x) / 2,
      y = 2 * m.y - (s.y + t.y) / 2;
    if (loop)
      return `M${s.x} ${s.y} C${s.x + 130} ${s.y - 120} ${2 * m.x - t.x + 130} ${2 * m.y - t.y + 120} ${m.x} ${m.y} S${t.x - 130} ${t.y - 120} ${t.x} ${t.y}`;
    return `M${s.x} ${s.y} Q${x} ${y} ${t.x} ${t.y}`;
  }
  function leg(p: XY, side: string) {
    const horizontal = side === "left" || side === "right",
      sign = side === "left" || side === "top" ? -1 : 1;
    const axis = horizontal ? "x" : "y";
    const offset =
      p[axis] + sign * Math.max(8, (sign * (m[axis] - p[axis])) / 2);
    return [p, { ...p, [axis]: offset }, { ...m, [axis]: offset }];
  }
  return rounded([...leg(s, sourceSide), m, ...leg(t, targetSide).reverse()]);
}

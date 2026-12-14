import type { XYPosition } from "@xyflow/react";
import { block, type Data } from "./model";
export function darkPaper(color?: string, fallback = false) {
  if (!color) return fallback;
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
  return 0.299 * r + 0.587 * g + 0.114 * b < 140;
}
export function stroke(points: XYPosition[], ink: string, stroke: number) {
  let x = Infinity,
    y = Infinity,
    right = -Infinity,
    bottom = -Infinity;
  for (const p of points) {
    x = Math.min(x, p.x);
    y = Math.min(y, p.y);
    right = Math.max(right, p.x);
    bottom = Math.max(bottom, p.y);
  }
  const pad = 11,
    w = right - x + 2 * pad,
    h = bottom - y + 2 * pad;
  const n = block(
    "Stroke",
    { x: x - pad, y: y - pad },
    {
      title: "Sketch",
      ink,
      border: ink,
      stroke,
      points: points.map((p) => [(p.x - x + pad) / w, (p.y - y + pad) / h]),
    },
  );
  return { ...n, width: w, height: h };
}
export function segments(d: Data, w: number, h: number) {
  return (d.points ?? []).map(([x, y]) => ({ x: x * w, y: y * h }));
}
export function path(points: XYPosition[]) {
  if (!points.length) return "";
  let result = "M" + points[0].x + " " + points[0].y;
  for (let i = 1; i < points.length - 1; i++) {
    const p = points[i],
      q = points[i + 1];
    result +=
      " Q" + p.x + " " + p.y + " " + (p.x + q.x) / 2 + " " + (p.y + q.y) / 2;
  }
  const last = points[points.length - 1];
  return result + " L" + last.x + " " + last.y;
}

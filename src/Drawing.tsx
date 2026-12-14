import { useRef, useState } from "react";
import { useReactFlow, useViewport, type XYPosition } from "@xyflow/react";
import { Eraser, Pencil, Check } from "lucide-react";
import { get, select, change, set, useBoard } from "./store";
import { path, segments, stroke } from "./ink";
import { world, remove } from "./actions";
import { B } from "./UI";
export function Drawing() {
  const { screenToFlowPosition } = useReactFlow(),
    { x, y, zoom } = useViewport();
  const { p, pen, weight, menu } = useBoard();
  const [erase, erasing] = useState(false);
  const pointer = useRef<number | null>(null),
    points = useRef<XYPosition[]>([]),
    preview = useRef<SVGPathElement>(null);
  function sample(e: React.PointerEvent) {
    const next = screenToFlowPosition(
      { x: e.clientX, y: e.clientY },
      { snapToGrid: false },
    );
    const last = points.current.at(-1);
    if (last && Math.hypot(next.x - last.x, next.y - last.y) * zoom < 1.3)
      return;
    points.current.push(next);
    preview.current?.setAttribute("d", path(points.current));
  }
  function reset() {
    pointer.current = null;
    points.current = [];
    preview.current?.removeAttribute("d");
  }
  return (
    <>
      <svg
        className="draw size-full"
        style={{ cursor: erase ? "cell" : "crosshair" }}
        onPointerDown={(e) => {
          if (pointer.current !== null || e.button !== 0 || erase) return;
          pointer.current = e.pointerId;
          e.currentTarget.setPointerCapture(e.pointerId);
          sample(e);
        }}
        onPointerMove={(e) => {
          if (e.pointerId === pointer.current) sample(e);
        }}
        onPointerCancel={reset}
        onPointerUp={(e) => {
          if (e.pointerId !== pointer.current) return;
          sample(e);
          const { nodes, edges } = get().p;
          change({
            nodes: [
              ...nodes.map((n) => (n.selected ? { ...n, selected: false } : n)),
              stroke(points.current, pen, weight),
            ],
            edges: edges.map((e) =>
              e.selected ? { ...e, selected: false } : e,
            ),
          });
          reset();
        }}
      >
        <g
          transform={`translate(${x} ${y}) scale(${zoom})`}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        >
          <path ref={preview} stroke={pen} strokeWidth={weight} />
          {erase &&
            p.nodes.map((n) => {
              if (n.data.kind !== "Stroke" || n.draggable === false)
                return null;
              const pt = world(n, p.nodes);
              return (
                <path
                  key={n.id}
                  className="erasable"
                  transform={`translate(${pt.x} ${pt.y})`}
                  d={path(segments(n.data, n.width, n.height))}
                  stroke="transparent"
                  strokeWidth={n.data.stroke + 10 / zoom}
                  onPointerDown={(e) => {
                    if (e.button === 0) {
                      select([n.id]);
                      remove();
                    }
                  }}
                />
              );
            })}
        </g>
      </svg>
      {!menu && (
        <div className="surface row pens">
          <B title="Pen" aria-pressed={!erase} onClick={() => erasing(false)}>
            <Pencil />
          </B>
          <B
            title="Erase stroke"
            aria-pressed={erase}
            onClick={() => erasing(true)}
          >
            <Eraser />
          </B>
          <span className="divider" />
          <input
            aria-label="Pen colour"
            title="Pen colour"
            type="color"
            value={pen}
            onChange={(e) => {
              erasing(false);
              set({ pen: e.target.value });
            }}
          />
          {[2, 4, 8, 14].map((w) => (
            <B
              title={w + " px"}
              key={w}
              aria-pressed={w === weight}
              onClick={() => {
                erasing(false);
                set({ weight: w });
              }}
            >
              <span
                style={{
                  width: w,
                  height: w,
                  borderRadius: "50%",
                  background: "currentColor",
                }}
              />
            </B>
          ))}
          <B
            title="Finish drawing"
            className="primary"
            onClick={() => set({ tool: "Select" })}
          >
            <Check />
          </B>
        </div>
      )}
    </>
  );
}

import { useWireDrag, bentPath } from "./wireDrag";
import { fitContent } from "./layout";
import {
  Handle,
  Position,
  NodeResizer,
  BaseEdge,
  getBezierPath,
  getStraightPath,
  getSmoothStepPath,
  type EdgeProps,
  type NodeProps,
} from "@xyflow/react";
import { memo } from "react";
import { Art } from "./Art";
import { change, get, set, useBoard } from "./store";
import type { Block, Link } from "./model";
export const Element = memo(function Element({
  id,
  data,
  selected,
  width = 180,
  height = 96,
  draggable,
}: NodeProps<import("@xyflow/react").Node<Block["data"]>>) {
  const editing = useBoard((s) => s.edit === id),
    point = data.kind === "Point";
  return (
    <div
      className={"element " + (point ? "point" : "")}
      title={[data.title, data.description].join("\n")}
    >
      <NodeResizer
        isVisible={!!selected && !point && draggable}
        minWidth={64}
        minHeight={44}
        keepAspectRatio={data.kind === "Circle"}
      />
      <Art d={data} w={width} h={height} />
      {editing && (
        <textarea
          autoFocus
          aria-label="Edit title"
          className="nodrag nowheel inlineEdit"
          defaultValue={data.title}
          onFocus={(e) => e.target.select()}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              set({ edit: "" });
              e.stopPropagation();
            } else if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              e.currentTarget.blur();
            }
          }}
          onBlur={(e) => {
            const title = e.currentTarget.value;
            if (get().edit === id && data.title !== title)
              change({
                nodes: get().p.nodes.map((n) =>
                  n.id === id
                    ? fitContent({ ...n, data: { ...data, title } })
                    : n,
                ),
              });
            set({ edit: "" });
          }}
        />
      )}
      {Object.values(Position).map((side) => (
        <Handle key={side} type="source" id={side} position={side} />
      ))}
    </div>
  );
});
export function WireView(
  props: EdgeProps<import("@xyflow/react").Edge<Link["data"]>> & {
    readOnly?: boolean;
  },
) {
  const {
    data: d,
    sourceX: x,
    sourceY: y,
    targetX: a,
    targetY: b,
    selected,
    id,
  } = props;
  const { preview, handlers } = useWireDrag(id);
  if (!d) return null;
  const [autoPath, autoX, autoY] =
    props.source === props.target
      ? [
          `M${x} ${y} C${x + 130} ${y - 120} ${a - 130} ${b - 120} ${a} ${b}`,
          (x + a) / 2,
          (y + b) / 2 - 90,
        ]
      : d.route === "Straight"
        ? getStraightPath(props)
        : d.route === "Curve"
          ? getBezierPath(props)
          : getSmoothStepPath({ ...props, borderRadius: 16, offset: 16 });
  const cx = autoX + (d.bend?.x ?? 0) + (preview?.delta.x ?? 0),
    cy = autoY + (d.bend?.y ?? 0) + (preview?.delta.y ?? 0);
  const path = preview?.free
    ? autoPath
    : d.bend || preview
      ? bentPath(
          d.route,
          { x, y },
          { x: a, y: b },
          { x: cx, y: cy },
          props.sourcePosition,
          props.targetPosition,
          props.source === props.target,
        )
      : autoPath;
  const color = selected ? "#395df6" : d.color,
    marker = "url(#arrow" + id + ")",
    w = d.label.length * 8 + 22;
  return (
    <g className="wireArt" {...(props.readOnly ? {} : handlers)}>
      <g
        transform={
          preview?.free
            ? "translate(" + preview.delta.x + " " + preview.delta.y + ")"
            : undefined
        }
      >
        <defs>
          <marker
            id={"arrow" + id}
            markerWidth="10"
            markerHeight="10"
            refX="9"
            refY="5"
            orient="auto-start-reverse"
            markerUnits="userSpaceOnUse"
          >
            <path d="M0 0L10 5L0 10L2 5Z" fill={color} />
          </marker>
        </defs>
        <BaseEdge
          path={path}
          markerEnd={d.direction === "None" ? undefined : marker}
          markerStart={d.direction === "Both" ? marker : undefined}
          style={{
            fill: "none",
            stroke: color,
            strokeWidth: d.width,
            strokeLinecap: "round",
            strokeDasharray:
              d.pattern === "Solid"
                ? undefined
                : d.pattern === "Dashed"
                  ? "8 6"
                  : "1 6",
          }}
        />
      </g>
      {selected && !d.label && (
        <circle
          className="wireGrip"
          cx={cx}
          cy={cy}
          r={6}
          stroke="#395df6"
          strokeWidth="2"
          fill="white"
        />
      )}
      {d.label && (
        <g transform={`translate(${cx},${cy})`}>
          <rect
            x={-w / 2}
            y="-12"
            width={w}
            height={24}
            fill="#ffffff"
            stroke={color}
            strokeOpacity=".45"
            rx="7"
          />
          <text
            textAnchor="middle"
            y="4.5"
            fontFamily="Inter,Arial"
            fontWeight="600"
            fontSize="13"
            fill={color}
            style={{ filter: "brightness(.73)" }}
          >
            {d.label}
          </text>
        </g>
      )}
    </g>
  );
}

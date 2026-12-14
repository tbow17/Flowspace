import {
  ShoppingBag,
  CreditCard,
  Package,
  Truck,
  TriangleAlert,
  Mail,
  Database,
  User,
  Globe,
  Server,
  Check,
  Settings,
  Clock,
  File,
  Cloud,
  Bot,
  Star,
  Lock,
  Play,
} from "lucide-react";
import type { Data } from "./model";
export const icons = {
  Bag: ShoppingBag,
  Card: CreditCard,
  Box: Package,
  Truck,
  Alert: TriangleAlert,
  Mail,
  Database,
  User,
  Globe,
  Server,
  Check,
  Settings,
  Clock,
  File,
  Cloud,
  Bot,
  Star,
  Lock,
  Play,
};
import { layout } from "./layout";
function geometry(d: Data, w: number, h: number) {
  const { kind: k, stroke, border, fill, radius } = d;
  const s = stroke / 2,
    x = w / 2,
    y = h / 2,
    r = Math.min(radius, x / 2, y / 2),
    a = Math.min(18, h / 5);
  const style = {
    stroke: border,
    fill,
    strokeWidth: stroke,
    strokeLinejoin: "round" as const,
  };
  switch (k) {
    case "Text":
    case "Point":
      return null;
    case "Circle":
    case "Ellipse":
      return <ellipse {...style} cx={x} cy={y} rx={x - s} ry={y - s} />;
    case "Database":
      return (
        <path
          {...style}
          d={`M${s} ${a} C0 ${-a * 0.28} ${w} ${-a * 0.28} ${w - s} ${a} V${h - a} C${w} ${h + a * 0.28} 0 ${h + a * 0.28} ${s} ${h - a} Z M${s} ${a} C0 ${a * 2.2} ${w} ${a * 2.2} ${w - s} ${a}`}
        />
      );
    case "Input/output":
      return (
        <polygon
          {...style}
          points={`24,${s} ${w - s},${s} ${w - 24},${h - s} ${s},${h - s}`}
        />
      );
    case "Diamond": {
      const t = (r * y) / x;
      return (
        <path
          {...style}
          d={`M${x - r} ${t + s} Q${x} ${s - t / 2} ${x + r} ${t + s} L${w - s - r} ${y - t} Q${w - s + r / 2} ${y} ${w - s - r} ${y + t} L${x + r} ${h - s - t} Q${x} ${h - s + t / 2} ${x - r} ${h - s - t} L${s + r} ${y + t} Q${s - r / 2} ${y} ${s + r} ${y - t} Z`}
        />
      );
    }
    case "Note":
      return (
        <>
          <path {...style} d={`M0 0 H${w} V${h - 20} L${w - 20} ${h} H0Z`} />
          <path fill="#000" opacity=".12" d={`M${w - 20} ${h}v-20h20Z`} />
        </>
      );
    default:
      return (
        <rect
          {...style}
          x={s}
          y={s}
          width={w - stroke}
          height={h - stroke}
          rx={k === "Start/end" ? y : radius}
          fillOpacity={k === "Group" ? 0.43 : 1}
          strokeDasharray={k === "Group" ? "7 5" : undefined}
        />
      );
  }
}
import { path, segments } from "./ink";
export function Art({ d, w, h }: { d: Data; w: number; h: number }) {
  if (d.kind === "Stroke")
    return (
      <svg
        className="art Stroke"
        width={w}
        height={h}
        aria-label={d.title}
        role="img"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d={path(segments(d, w, h))}
          stroke={d.ink}
          strokeWidth={d.stroke}
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  const { kind: k, align } = d,
    group = k === "Group",
    db = k === "Database";
  const Icon = Object.hasOwn(icons, d.icon)
    ? icons[d.icon as keyof typeof icons]
    : undefined;
  const { size, lines, body, small, total, badge, pad, x, family } = layout(
    d,
    w,
    h,
  );
  const y = group ? 10 : (h - total) / 2 + (db ? 10 : 0),
    top = y + (Icon ? badge + 10 : 0);
  const bx =
    align === "left"
      ? pad
      : align === "right"
        ? w - pad - badge
        : (w - badge) / 2;
  return (
    <svg
      className={"art " + k}
      width={w}
      height={h}
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label={d.title + " " + d.description}
    >
      {geometry(d, w, h)}
      {Icon && (
        <g transform={`translate(${bx},${y})`}>
          <rect
            width={badge}
            height={badge}
            fill={d.accent}
            opacity=".12"
            rx="10"
          />
          <Icon
            x={badge * 0.21}
            y={badge * 0.21}
            width={badge * 0.58}
            height={badge * 0.58}
            color={d.accent}
            strokeWidth={2}
          />
        </g>
      )}
      <g
        textAnchor={
          align === "left" ? "start" : align === "right" ? "end" : "middle"
        }
        fill={d.ink}
        fontFamily={family}
      >
        {lines.map((l, i) => (
          <text
            key={i}
            x={x}
            y={top + size * (1 + i * 1.28)}
            fontSize={size}
            fontWeight="650"
          >
            {l}
          </text>
        ))}
        {body.map((l, i) => (
          <text
            key={i}
            x={x}
            y={top + lines.length * size * 1.28 + 4 + small * (1 + i * 1.34)}
            fontSize={small}
            opacity=".78"
          >
            {l}
          </text>
        ))}
      </g>
    </svg>
  );
}

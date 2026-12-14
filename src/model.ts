import { z } from "zod";
import type { Node, Edge, XYPosition } from "@xyflow/react";
export const kinds = [
  "Rectangle",
  "Rounded",
  "Circle",
  "Ellipse",
  "Diamond",
  "Database",
  "Input/output",
  "Start/end",
  "Note",
  "Text",
  "Group",
  "Point",
  "Stroke",
] as const;
export type Kind = (typeof kinds)[number];
const num = z.number(),
  size = num.min(1),
  color = z.string().regex(/^#[0-9a-f]{6}$/i),
  id = z
    .string()
    .regex(/^[a-zA-Z0-9_-]{1,100}$/)
    .refine((x) => !(x in Object.prototype)),
  position = z.object({ x: num, y: num });
export const semantics = z.object({
  role: z.string().optional(),
  details: z
    .record(z.string().regex(/^[A-Za-z ]{1,48}$/), z.string())
    .optional(),
  related: id.optional(),
  hidden: z.boolean().optional(),
  omit: z.array(z.string()).optional(),
});
const data = z.object({
  spec: semantics.optional(),
  kind: z.enum(kinds),
  points: z
    .array(z.tuple([num.min(0).max(1), num.min(0).max(1)]))
    .min(1)
    .optional(),
  title: z.string(),
  description: z.string(),
  icon: z.string(),
  fill: color,
  border: color,
  ink: color,
  accent: color,
  stroke: num.min(0).max(20),
  radius: num.min(0).max(5000),
  font: num.min(6).max(200),
  align: z.enum(["left", "center", "right"]),
});
const wire = z.object({
  spec: semantics.optional(),
  bend: position.optional(),
  label: z.string(),
  route: z.enum(["Corner", "Curve", "Straight"]),
  pattern: z.enum(["Solid", "Dashed", "Dotted"]),
  direction: z.enum(["Forward", "Both", "None"]),
  color,
  width: num.min(0.5).max(20),
});
export type Data = z.infer<typeof data>;
export type Wire = z.infer<typeof wire>;
export type Block = Node<Data, "block"> & { width: number; height: number };
export type Link = Edge<Wire, "wire"> & { data: Wire };
export type Graph = { nodes: Block[]; edges: Link[] };
const side = z.enum(["left", "right", "top", "bottom"]);
const diagram = z.object({
  diagramId: id,
  diagramName: z.string(),
  system: z.enum(["General", "Workflow", "Dependencies"]).optional(),
  dismissed: z.array(z.string()).optional(),
  paper: color.optional(),
  grid: z.enum(["Dots", "Lines", "Plain"]),
  spacing: num.min(5).max(150),
  snap: z.boolean(),
  view: position.extend({ zoom: num.min(0.05).max(4) }).optional(),
  nodes: z.array(
    z.object({
      type: z.literal("block"),
      id,
      position,
      width: size,
      height: size,
      data,
      parentId: id.optional(),
      draggable: z.boolean().optional(),
      zIndex: num.optional(),
    }),
  ),
  edges: z.array(
    z.object({
      type: z.literal("wire"),
      id,
      source: id,
      target: id,
      sourceHandle: side,
      targetHandle: side,
      data: wire,
    }),
  ),
});
export type Diagram = Omit<z.infer<typeof diagram>, "nodes" | "edges"> & Graph;
export const snapshot = diagram.extend({
  version: z.literal(2),
  id,
  name: z.string(),
  description: z.string(),
  created: num,
  modified: num
    .int()
    .min(0)
    .max(Number.MAX_SAFE_INTEGER - 1),
  opened: num,
  folder: z.string().optional(),
  tags: z.string().optional(),
  favourite: z.boolean().optional(),
  pinned: z.boolean().optional(),
  globals: semantics.optional(),
  others: z.array(diagram),
});
const schema = snapshot.extend({
  history: z.array(
    z.object({
      key: id,
      time: num,
      name: z.string(),
      description: z.string(),
      auto: z.boolean(),
      state: snapshot,
    }),
  ),
});
export type Project = Omit<
  z.infer<typeof schema>,
  "nodes" | "edges" | "others"
> &
  Graph & { others: Diagram[] };
export function active(p: Project): Diagram {
  return diagram.parse(p);
}
export function clean(value: unknown): Project {
  const result = schema.parse(
    value &&
      typeof value === "object" &&
      "version" in value &&
      value.version === 1
      ? {
          ...value,
          version: 2,
          diagramId: "overview",
          diagramName: "Overview",
          others: [],
          history: [],
        }
      : value,
  );
  if (result.id === "preferences") throw Error("Reserved project ID");
  for (const state of [result, ...result.history.map((h) => h.state)]) {
    const ids = new Set<string>();
    for (const d of [state, ...state.others]) {
      if (ids.has(d.diagramId)) throw Error("Duplicate diagram");
      ids.add(d.diagramId);
      validateDiagram(d);
    }
  }
  return result;
}
function validateDiagram(result: Diagram) {
  const ids = new Set<string>(),
    groups = new Set<string>();
  for (const n of result.nodes) {
    if (n.data.kind === "Stroke" && (!n.data.points || n.data.stroke <= 0))
      throw Error("Invalid stroke");
    if (ids.has(n.id) || (n.parentId && !groups.has(n.parentId)))
      throw Error("Invalid group or duplicate node");
    ids.add(n.id);
    if (n.data.kind === "Group") groups.add(n.id);
  }
  const available = new Set(ids);
  for (const e of result.edges) {
    if (!available.has(e.source) || !available.has(e.target) || ids.has(e.id))
      throw Error("Invalid connection");
    ids.add(e.id);
  }
}
export const uid = () => crypto.randomUUID();
export function blank(name = "Untitled project"): Project {
  return {
    id: uid(),
    version: 2,
    diagramId: "overview",
    diagramName: "Overview",
    others: [],
    history: [],
    name,
    description: "",
    created: Date.now(),
    modified: Date.now(),
    opened: Date.now(),
    nodes: [],
    edges: [],
    grid: "Dots",
    spacing: 20,
    snap: false,
  };
}
export function block(
  kind: Kind,
  position: XYPosition,
  options: Partial<Data> = {},
): Block {
  const group = kind === "Group",
    note = kind === "Note",
    text = kind === "Text",
    dot = kind === "Point",
    equal = kind === "Diamond" || kind === "Circle";
  const [width, height] = dot
    ? [2, 2]
    : equal
      ? [154, 154]
      : group
        ? [380, 260]
        : note
          ? [202, 122]
          : text
            ? [194, 58]
            : [188, 94];
  return {
    id: uid(),
    type: "block",
    position,
    width,
    height,
    zIndex: group ? -2 : 0,
    data: {
      kind,
      title: dot
        ? ""
        : text
          ? "Text"
          : note
            ? "New note"
            : group
              ? "Group"
              : "New node",
      description: "",
      icon: "",
      fill: note ? "#fff2a9" : group ? "#e2ebff" : "#ffffff",
      border: group ? "#88a1e9" : "#b2bccb",
      ink: note ? "#543e1b" : "#192338",
      accent: "#395df6",
      stroke: note || text || dot ? 0 : 1.4,
      radius: kind === "Rectangle" ? 0 : 13,
      font: note ? 23 : text ? 22 : 16,
      align: note || group ? "left" : "center",
      ...options,
    },
  };
}
export function link(
  source: string,
  target: string,
  sourceHandle = "right",
  targetHandle = "left",
  options: Partial<Wire> = {},
): Link {
  return {
    id: uid(),
    type: "wire",
    source,
    target,
    sourceHandle,
    targetHandle,
    data: {
      label: "",
      route: "Corner",
      pattern: "Solid",
      direction: "Forward",
      color: "#748097",
      width: 1.9,
      ...options,
    },
  };
}
export function example(): Project {
  const p = blank("Order fulfilment");
  function card(
    x: number,
    y: number,
    title: string,
    description: string,
    icon: string,
    accent: string,
    fill: string,
    border: string,
  ) {
    const n = block(
      "Rounded",
      { x, y },
      { title, description, icon, accent, fill, border, align: "left" },
    );
    n.width = 190;
    n.height = 132;
    p.nodes.push(n);
    return n.id;
  }
  const a = card(
    0,
    170,
    "Order placed",
    "Customer checkout",
    "Bag",
    "#2563eb",
    "#eef5ff",
    "#8db7fc",
  );
  const b = card(
    248,
    170,
    "Process payment",
    "Payment gateway",
    "Card",
    "#7941de",
    "#f5f0ff",
    "#baa0fa",
  );
  const d = block(
    "Diamond",
    { x: 508, y: 154 },
    {
      title: "Payment\napproved?",
      fill: "#fff7df",
      ink: "#754308",
      border: "#efb643",
      radius: 10,
    },
  );
  d.width = d.height = 164;
  p.nodes.push(d);
  const c = card(
    722,
    0,
    "Pack order",
    "Warehouse team",
    "Box",
    "#078560",
    "#e7faf2",
    "#71d4ae",
  );
  const e = card(
    970,
    0,
    "Ship order",
    "Courier collection",
    "Truck",
    "#078560",
    "#e7faf2",
    "#71d4ae",
  );
  const g = card(
    722,
    340,
    "Payment failed",
    "Decline received",
    "Alert",
    "#dc435e",
    "#fff0f2",
    "#fa9eac",
  );
  const h = card(
    970,
    340,
    "Notify customer",
    "Send retry link",
    "Mail",
    "#2862dc",
    "#eef5ff",
    "#8db7fc",
  );
  const note = block(
    "Note",
    { x: 183, y: 385 },
    { title: "Allow up to 3 retries\nbefore cancelling" },
  );
  note.width = 224;
  note.height = 104;
  p.nodes.push(note);
  p.edges = [
    link(a, b),
    link(b, d.id),
    link(d.id, c, "top", "left", { label: "Yes", color: "#16996e" }),
    link(d.id, g, "bottom", "left", { label: "No", color: "#e25568" }),
    link(c, e),
    link(g, h),
  ];
  return p;
}

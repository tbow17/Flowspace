import { z } from "zod";
import { block, link, clean, type Project } from "./model";
const id = z.string().regex(/^[A-Za-z0-9_-]{1,100}$/);
const text = z.string().max(8000);
const node = z.strictObject({
  op: z.enum(["addNode", "updateNode"]),
  id,
  title: text.optional(),
  description: text.optional(),
  requirements: text.optional(),
  role: text.optional(),
  x: z.number().optional(),
  y: z.number().optional(),
});
const edge = z.strictObject({
  op: z.enum(["addEdge", "updateEdge"]),
  id,
  source: id.optional(),
  target: id.optional(),
  label: text.optional(),
  role: text.optional(),
  condition: text.optional(),
});
export const proposal = z.strictObject({
  project: id,
  diagram: id,
  base: z.number(),
  operations: z
    .array(
      z.union([
        node,
        edge,
        z.strictObject({ op: z.enum(["removeNode", "removeEdge"]), id }),
      ]),
    )
    .min(1)
    .max(200),
});
export type Proposal = z.infer<typeof proposal>;
export function proposed(p: Project, input: unknown, accepted?: Set<number>) {
  const q = proposal.parse(input);
  if (p.modified !== q.base || p.id !== q.project || p.diagramId !== q.diagram)
    throw Error(
      "Version conflict. Request a proposal for the current diagram.",
    );
  const result = clean({ ...p, history: [] });
  const used = new Set<string>();
  for (const [i, op] of q.operations.entries()) {
    if (accepted && !accepted.has(i)) continue;
    if (used.has(op.id)) throw Error("Combine repeated operations on one ID.");
    used.add(op.id);
    const n = result.nodes.find((n) => n.id === op.id),
      e = result.edges.find((e) => e.id === op.id);
    if (op.op === "removeNode" && n) {
      result.nodes = result.nodes.filter((x) => x !== n);
      continue;
    }
    if (op.op === "removeEdge" && e) {
      result.edges = result.edges.filter((x) => x !== e);
      continue;
    }
    if (op.op === "addNode" || op.op === "updateNode") {
      if (op.op === "addNode" ? !!n || !!e || !op.title?.trim() : !n)
        throw Error("Check node ID and title.");
      const target = n ?? { ...block("Rounded", { x: 0, y: 0 }), id: op.id };
      if (!n) result.nodes.push(target);
      target.position = {
        x: op.x ?? target.position.x,
        y: op.y ?? target.position.y,
      };
      target.data.title = op.title ?? target.data.title;
      target.data.description = op.description ?? target.data.description;
      const s = target.data.spec;
      target.data.spec = {
        ...s,
        role: op.role ?? s?.role,
        details: {
          ...s?.details,
          ...(op.requirements !== undefined
            ? { Requirements: op.requirements }
            : {}),
        },
      };
    } else if (op.op === "addEdge" || op.op === "updateEdge") {
      if (op.op === "addEdge" ? !!n || !!e || !op.source || !op.target : !e)
        throw Error("Check relationship and endpoints.");
      const target = e ?? { ...link(op.source!, op.target!), id: op.id };
      if (!e) result.edges.push(target);
      target.source = op.source ?? target.source;
      target.target = op.target ?? target.target;
      target.data.label = op.label ?? target.data.label;
      const s = target.data.spec;
      target.data.spec = {
        ...s,
        role: op.role ?? s?.role,
        details: {
          ...s?.details,
          ...(op.condition !== undefined ? { Condition: op.condition } : {}),
        },
      };
    } else throw Error("Unknown removal ID.");
  }
  return clean(result);
}

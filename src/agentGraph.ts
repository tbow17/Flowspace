import type { Project } from "./model";

export const tasks = {
  Build:
    "Implement the system described in this diagram within the authorised project. First map each named step to the existing code or a proposed component. Preserve labelled branches, loops and failure paths. Add tests for each distinct outcome and report what you verified. Ask about missing requirements that would change behaviour before implementing those parts.",
  Plan: "Create an implementation plan from this diagram. Map components, inputs, outputs, dependencies and tests to the element references. Separate the defined behaviour from open decisions. Do not modify files.",
  Review:
    "Review the diagram for missing paths, unclear responsibilities, contradictions and unhandled failures. Cite element references, explain the consequences and ask focused questions. Do not modify files.",
};
export type Task = keyof typeof tasks;
export function analyse(p: Project) {
  const refs = new Map(p.nodes.map((n, i) => [n.id, "N" + (i + 1)]));
  const vertices = new Map(p.nodes.map((n) => [n.id, n]));
  const linked = new Set(p.edges.flatMap((e) => [e.source, e.target]));
  const exits = new Map<string, typeof p.edges>();
  const checks: { id: string; message: string }[] = [];
  const routes = p.edges.map((e, i) => {
    const from = vertices.get(e.source)!,
      to = vertices.get(e.target)!;
    const loose = from.data.kind === "Point" || to.data.kind === "Point";
    if (loose)
      checks.push({
        id: e.id,
        message:
          "E" +
          (i + 1) +
          " has a free endpoint. Check whether it should connect.",
      });
    if (e.data.direction === "Forward" && !loose) {
      const list = exits.get(e.source) ?? [];
      list.push(e);
      exits.set(e.source, list);
    }
    const arrow = { Forward: "→", Both: "↔", None: "—" }[e.data.direction];
    const describe = (n: typeof from) =>
      refs.get(n.id) + " " + (n.data.title || n.data.kind);
    return {
      ref: "E" + (i + 1),
      link: describe(from) + " " + arrow + " " + describe(to),
      label: e.data.label,
      loose,
    };
  });
  for (const n of p.nodes) {
    const name = refs.get(n.id) + " " + (n.data.title || n.data.kind);
    if (
      n.data.kind === "Stroke" &&
      !n.data.description.trim() &&
      (!n.data.title.trim() || n.data.title === "Sketch")
    )
      checks.push({
        id: n.id,
        message: name + " has no caption. Describe what it means.",
      });
    if (
      n.data.kind !== "Point" &&
      n.data.kind !== "Stroke" &&
      (!n.data.title.trim() || n.data.title === "New node")
    )
      checks.push({ id: n.id, message: name + " needs a specific title." });
    if (
      n.data.kind === "Note" &&
      p.edges.length &&
      !linked.has(n.id) &&
      !n.parentId
    )
      checks.push({
        id: n.id,
        message:
          refs.get(n.id) +
          " is a standalone note. Is it general or should it link to a step?",
      });
    const list = exits.get(n.id) ?? [];
    if (list.length < 2) continue;
    const seen = new Set<string>();
    for (const e of list) {
      const label = e.data.label.trim().toLowerCase();
      if (!label || seen.has(label))
        checks.push({
          id: e.id,
          message:
            name +
            (!label
              ? " has an unlabelled branch."
              : " has repeated branch labels."),
        });
      seen.add(label);
    }
  }
  return { refs, routes, checks };
}

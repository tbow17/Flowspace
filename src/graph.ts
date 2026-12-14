export type Vertex = {
  id: string;
  title: string;
  description: string;
  group?: string;
  related?: string;
  role?: string;
  details?: Record<string, string>;
};
export type Relation = {
  id: string;
  source: string;
  target: string;
  label: string;
  direction: string;
  role?: string;
  details?: Record<string, string>;
};
export type Network = { nodes: Vertex[]; edges: Relation[] };
export const dependencies = ["Depends on", "Requires"],
  workflow = ["Leads to", "Triggers", "Conditional branch"];
type Direction = "out" | "in" | "both";
type Options = {
  direction?: Direction;
  roles?: string[];
  depth?: number;
  dfs?: boolean;
};
function index(g: Network, { direction = "out", roles }: Options = {}) {
  const rows = new Map(
    g.nodes.map((n) => [n.id, [] as { to: string; edge: string }[]]),
  );
  for (const e of g.edges) {
    if (roles?.length && !roles.includes(e.role ?? "")) continue;
    const symmetric =
      e.role === "Related to" || (!e.role && e.direction !== "Forward");
    if (direction !== "in" || symmetric)
      rows.get(e.source)?.push({ to: e.target, edge: e.id });
    if (direction !== "out" || symmetric)
      rows.get(e.target)?.push({ to: e.source, edge: e.id });
  }
  return rows;
}
export function walk(g: Network, roots: string[], opt: Options = {}) {
  const adj = index(g, opt),
    seen = new Map<string, number>(),
    parents = new Map<string, { from: string; edge: string }>();
  const queue = roots.map((id) => ({ id, d: 0 }));
  let cursor = 0;
  while (cursor < queue.length) {
    const { id, d } = opt.dfs ? queue.pop()! : queue[cursor++];
    if (!adj.has(id) || (seen.get(id) ?? Infinity) <= d) continue;
    seen.set(id, d);
    if (d >= (opt.depth ?? Infinity)) continue;
    for (const { to, edge } of adj.get(id)!) {
      if (!parents.has(to)) parents.set(to, { from: id, edge });
      if (
        !seen.has(to) ||
        (opt.dfs && opt.depth !== undefined && seen.get(to)! > d + 1)
      )
        queue.push({ id: to, d: d + 1 });
    }
  }
  return { ids: [...seen.keys()], parents };
}
export function path(g: Network, start: string, end: string, depth = 100) {
  const { ids, parents } = walk(g, [start], { depth });
  if (!ids.includes(end)) return [];
  const result = [end];
  while (end !== start) {
    const prev = parents.get(end)!;
    result.push(prev.edge, prev.from);
    end = prev.from;
  }
  return result.reverse();
}
// Iterative Kosaraju. Explicit stack frames avoid recursion limits on long chains.
export function components(g: Network, roles?: string[], weak = false) {
  const adj = index(g, { roles, direction: weak ? "both" : "out" }),
    back = index(g, { roles, direction: weak ? "both" : "in" });
  const seen = new Set<string>(),
    order: string[] = [],
    parts: string[][] = [];
  for (const first of adj.keys()) {
    if (seen.has(first)) continue;
    const stack = [{ id: first, i: 0 }];
    seen.add(first);
    while (stack.length) {
      const top = stack.at(-1)!,
        next = adj.get(top.id)![top.i++];
      if (!next) {
        order.push(top.id);
        stack.pop();
      } else if (!seen.has(next.to)) {
        seen.add(next.to);
        stack.push({ id: next.to, i: 0 });
      }
    }
  }
  seen.clear();
  for (const id of order.reverse()) {
    if (seen.has(id)) continue;
    const part = [id];
    seen.add(id);
    for (const v of part)
      for (const { to } of back.get(v)!)
        if (!seen.has(to)) {
          part.push(to);
          seen.add(to);
        }
    parts.push(part);
  }
  return parts;
}
export function inspect(
  g: Network,
  system = "General",
  diagramIds: string[] = [],
) {
  const issues: { level: string; id: string; message: string }[] = [];
  function report(level: string, id: string, message: string) {
    issues.push({ level, id, message });
  }
  const deps = g.edges.filter((e) => dependencies.includes(e.role ?? "")),
    linked = new Set(deps.flatMap((e) => [e.source, e.target]));
  const condensed = components(g, dependencies)
    .filter((part) => linked.has(part[0]))
    .reverse();
  const self = new Set(
    deps.filter((e) => e.source === e.target).map((e) => e.source),
  );
  const cycles = condensed.filter(
    (part) => part.length > 1 || self.has(part[0]),
  );
  for (const c of cycles)
    report("Potential issue", c[0], "Circular dependency · " + c.join(", "));
  const loops = new Set(
    g.edges
      .filter((e) => e.source === e.target && workflow.includes(e.role ?? ""))
      .map((e) => e.source),
  );
  for (const part of components(g, workflow))
    if (part.length > 1 || loops.has(part[0]))
      report("Information", part[0], "Workflow loop · " + part.join(", "));
  const sections = components(g, undefined, true);
  if (system !== "General" && sections.length > 1)
    report(
      "Potential issue",
      "sections",
      sections.length + " disconnected sections",
    );
  for (const n of g.nodes) {
    if (n.related && !diagramIds.includes(n.related))
      report("Error", n.id, "Missing diagram reference");
    if (n.role && (!n.title.trim() || n.title === "New node"))
      report("Potential issue", n.id, "Component needs a name");
  }
  for (const e of g.edges) {
    if (!e.role && system !== "General")
      report("Information", e.id, "Relationship unspecified");
    if (
      e.role === "Conditional branch" &&
      !e.details?.Condition?.trim() &&
      !e.label.trim()
    )
      report("Potential issue", e.id, "Branch condition missing");
    if (dependencies.includes(e.role ?? "") && e.direction !== "Forward")
      report(
        "Potential issue",
        e.id,
        "Check arrow direction against dependency",
      );
  }
  if (system === "Workflow") {
    const roots = g.nodes.filter(
      (n) => n.role === "Input" || n.role === "Event",
    );
    if (roots.length) {
      const reach = new Set(
        walk(
          g,
          roots.map((n) => n.id),
          { roles: workflow },
        ).ids,
      );
      for (const n of g.nodes)
        if (n.role && !reach.has(n.id))
          report(
            "Potential issue",
            n.id,
            "No declared workflow path from an input or event",
          );
    }
  }
  return {
    issues,
    sections,
    cycles,
    condensed,
    order: cycles.length ? null : condensed.flat(),
    dependencies: deps,
  };
}

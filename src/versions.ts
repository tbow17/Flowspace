import {
  active,
  blank,
  uid,
  snapshot,
  type Project,
  type Diagram,
} from "./model";
export function versions(
  p: Project,
  name: string,
  description = "",
  auto = false,
) {
  const state = snapshot.parse({ ...p, history: [] });
  let count = 0;
  return [
    { key: uid(), time: Date.now(), name, description, auto, state },
    ...p.history,
  ].filter((v) => !v.auto || ++count <= 10);
}
export function swap(p: Project, id?: string, name = "Diagram"): Project {
  const next = id
    ? p.others.find((d) => d.diagramId === id)
    : { ...active(blank()), diagramId: uid(), diagramName: name };
  if (!next) throw Error("Missing diagram");
  return {
    ...p,
    view: undefined,
    system: undefined,
    paper: undefined,
    dismissed: undefined,
    ...next,
    others: [active(p), ...p.others.filter((d) => d !== next)],
  };
}
export function diagrams(p: Project): Diagram[] {
  return [p, ...p.others];
}

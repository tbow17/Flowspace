import { versions } from "./versions";
import { create } from "zustand";
import { example, type Project, type Graph, type Kind } from "./model";
export type Tool = Kind | "Select" | "Pan" | "Connect";
import type { Task } from "./agentGraph";
type State = {
  task: Task;
  p: Project;
  tool: Tool;
  pen: string;
  weight: number;
  past: Graph[];
  future: Graph[];
  edit: string;
  panel: boolean;
  menu: string;
  message: string;
  dark: boolean;
  mini: boolean;
  revision: number;
};
export const useBoard = create<State>(() => ({
  p: example(),
  task: "Build",
  tool: "Select",
  pen: "#3865ef",
  weight: 4,
  past: [],
  future: [],
  edit: "",
  panel: true,
  menu: "",
  message: "",
  dark: false,
  mini: true,
  revision: 0,
}));
export const get = useBoard.getState,
  set = useBoard.setState;
export function checkpoint() {
  const { p, past } = get();
  set({
    past: [...past.slice(-79), { nodes: p.nodes, edges: p.edges }],
    future: [],
  });
}
export function change(diff: Partial<Project>, history = true, persist = true) {
  if (history) checkpoint();
  const { p, revision } = get();
  set({
    p: {
      ...p,
      ...(persist &&
      !diff.history &&
      (!p.history.length || Date.now() - p.history[0].time > 300000)
        ? { history: versions(p, "Automatic", "", true) }
        : {}),
      ...diff,
      ...(persist ? { modified: Math.max(p.modified + 1, Date.now()) } : {}),
    },
    revision: revision + Number(persist),
  });
}
export function travel(redo = false) {
  const { p, past, future } = get(),
    stack = redo ? future : past,
    graph = stack.at(-1);
  if (!graph) return;
  const now = { nodes: p.nodes, edges: p.edges };
  set(
    redo
      ? { past: [...past, now], future: future.slice(0, -1) }
      : { past: past.slice(0, -1), future: [...future, now] },
  );
  change(graph, false);
}
export function select(ids: string[]) {
  const { nodes, edges } = get().p,
    s = new Set(ids);
  const patch = <T extends { id: string; selected?: boolean }>(n: T) =>
    !!n.selected === s.has(n.id) ? n : { ...n, selected: s.has(n.id) };
  change({ nodes: nodes.map(patch), edges: edges.map(patch) }, false, false);
  set({ panel: true, edit: "" });
}

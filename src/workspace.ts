import { openProject, save } from "./storage";
import { get, set, change } from "./store";
import { swap } from "./versions";
import type { Project } from "./model";
export async function enter(p: Project, menu = "") {
  await openProject(p);
  if (get().p.id === p.id) {
    set({ menu });
    location.hash = "editor";
  }
}
export async function home() {
  if (await save()) {
    set({ menu: "", edit: "" });
    location.hash = "";
  }
}
export function switchDiagram(id?: string, name?: string) {
  const p = get().p;
  if (id === p.diagramId) return;
  change(swap(p, id, name), false);
  set({ menu: "", edit: "", past: [], future: [], tool: "Select" });
}

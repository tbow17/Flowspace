import { createStore, entries, setMany, promisifyRequest } from "idb-keyval";
import { clean, blank, example, type Project, uid } from "./model";
import { get, set, useBoard } from "./store";
import { create } from "zustand";
const db = createStore("flowspace-v2", "boards");
type Library = { status: string; projects: Project[]; blocked: boolean };
export const useLibrary = create<Library>(() => ({
  status: "Saving…",
  projects: [],
  blocked: false,
}));
let timer: number,
  notice: number,
  job = 0;
export function notify(message: string) {
  clearTimeout(notice);
  set({ message });
  notice = window.setTimeout(() => set({ message: "" }), 4800);
}
function fail() {
  useLibrary.setState({ status: "Unsaved" });
  notify("Could not save locally. Export a JSON backup before leaving.");
}
class Conflict extends Error {}
// Read, compare and write inside one IndexedDB transaction. A missing
// previously saved row means another tab deleted it.
async function commit(project: Project, remove = false, next?: Project) {
  const { mini, dark } = get();
  await db(
    "readwrite",
    (store) =>
      new Promise<void>((resolve, reject) => {
        const read = store.get(project.id);
        read.onsuccess = () => {
          const expected = useLibrary
            .getState()
            .projects.find((q) => q.id === project.id);
          if (read.result?.modified !== expected?.modified) {
            reject(new Conflict());
            return;
          }
          if (remove) {
            store.delete(project.id);
            if (next) {
              if (!useLibrary.getState().projects.some((q) => q.id === next.id))
                store.add(next, next.id);
              store.put({ id: next.id, mini, dark }, "preferences");
            }
          } else {
            store.put(project, project.id);
            store.put({ id: project.id, mini, dark }, "preferences");
          }
          resolve(promisifyRequest(store.transaction));
        };
        read.onerror = () => reject(read.error);
      }),
  );
}
export async function save() {
  clearTimeout(timer);
  if (useLibrary.getState().blocked) {
    fail();
    return false;
  }
  const current = ++job;
  try {
    const { p } = get(),
      project = clean(p);
    useLibrary.setState({ status: "Saving…" });
    await commit(project);
    useLibrary.setState((s) => ({
      projects: [project, ...s.projects.filter((q) => q.id !== p.id)],
      status: current === job ? "Saved" : s.status,
    }));
    return true;
  } catch (error) {
    fail();
    if (error instanceof Conflict)
      notify(
        "This project changed in another tab. Export JSON to keep your edits, then reload.",
      );
    return false;
  }
}
function switchTo(p: Project) {
  set({
    p: { ...p, opened: Date.now() },
    past: [],
    future: [],
    edit: "",
    tool: "Select",
    menu: "",
    panel: true,
  });
}
export async function openProject(p: Project) {
  if (p.id === get().p.id) {
    set({ p: { ...get().p, opened: Date.now() } });
    void save();
    set({ menu: "" });
    return;
  }
  if (!(await save())) return;
  switchTo(p);
  await save();
}
export async function deleteProject(id: string) {
  if (localStorage.getItem("links-" + id)) {
    notify(
      "Revoke or remove this project's snapshot links in Share before deleting.",
    );
    return;
  }
  if (!confirm("Delete this local project permanently?")) return;
  try {
    const active = get().p.id === id;
    if (active && !(await save())) return;
    const projects = useLibrary.getState().projects;
    const next = active
      ? (projects.find((q) => q.id !== id) ?? blank())
      : undefined;
    await commit(
      projects.find((q) => q.id === id)!,
      true,
      next,
    );
    useLibrary.setState((s) => ({
      projects: [
        ...(next ? [next] : []),
        ...s.projects.filter((q) => q.id !== id && q.id !== next?.id),
      ],
    }));
    if (next) {
      switchTo(next);
      await save();
    }
  } catch {
    notify("Could not delete this project.");
  }
}
export async function restore() {
  try {
    let rows = await entries<string, unknown>(db);
    if (!rows.length) {
      const old = await entries<string, unknown>(
        createStore("flowspace-v1", "boards"),
      );
      if (old.length) {
        await db("readwrite", (store) => {
          const count = store.count();
          count.onsuccess = () => {
            if (!count.result)
              for (const [id, value] of old) store.add(value, id);
          };
          return promisifyRequest(store.transaction);
        });
        rows = await entries<string, unknown>(db);
      }
    }
    const projects: Project[] = [];
    let current = "";
    for (const [key, value] of rows) {
      if (key === "preferences") {
        const prefs = value as { dark: boolean; mini: boolean; id: string };
        current = prefs.id;
        set({ dark: !!prefs.dark, mini: !!prefs.mini });
        continue;
      }
      try {
        const p = clean(value);
        if (p.id !== key) throw Error();
        projects.push(p);
      } catch {
        notify(
          "An unreadable project was left untouched. Restore a JSON backup.",
        );
      }
    }
    useLibrary.setState({ projects });
    const active =
      projects.find((p) => p.id === current) ?? projects[0] ?? example();
    switchTo(active);
    if (!projects.length) {
      const sample = blank("Reading list");
      sample.description = "A simple planning example";
      sample.nodes = example()
        .nodes.slice(0, 3)
        .map((n, i) => ({
          ...n,
          position: { x: i * 248, y: 0 },
          data: {
            ...n.data,
            kind: "Rounded",
            icon: ["File", "Clock", "Check"][i],
            title: ["To read", "Reading", "Finished"][i],
            description: "",
          },
        }));
      sample.edges = [0, 1].map((i) => ({
        ...example().edges[0],
        id: uid(),
        source: sample.nodes[i].id,
        target: sample.nodes[i + 1].id,
      }));
      await setMany([[sample.id, sample]], db);
      useLibrary.setState({ projects: [sample] });
    }
    await save();
  } catch {
    useLibrary.setState({ blocked: true });
    fail();
  }
  useBoard.subscribe((s, old) => {
    if (
      s.revision !== old.revision ||
      s.mini !== old.mini ||
      s.dark !== old.dark ||
      s.p.view !== old.p.view
    ) {
      clearTimeout(timer);
      job++;
      useLibrary.setState({ status: "Saving…" });
      timer = window.setTimeout(save, 280);
    }
  });
  const flush = () => {
    if (useLibrary.getState().status === "Saving…") void save();
  };
  window.addEventListener("pagehide", flush);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) flush();
  });
}

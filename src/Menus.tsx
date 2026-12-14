import { Copy, Plus, Trash2, Sun, Moon } from "lucide-react";
import { useReactFlow } from "@xyflow/react";
import { useState } from "react";
import { get, set, change, useBoard, select } from "./store";
import { useLibrary, openProject, deleteProject } from "./storage";
import { Panel, B, Field } from "./UI";
import { blank, uid, type Project } from "./model";
import { keys } from "./shortcuts";
import { bounds, world } from "./actions";
function Preview({ project: p }: { project: Project }) {
  const b = bounds(p.nodes);
  return (
    <svg
      width={52}
      height={42}
      className="thumb"
      viewBox={
        p.nodes.length
          ? [b.x - 10, b.y - 10, b.width + 20, b.height + 20].join(" ")
          : "0 0 50 40"
      }
    >
      {p.nodes.map((n) => (
        <rect
          key={n.id}
          {...world(n, p.nodes)}
          width={n.width}
          height={n.height}
          fill={n.data.border}
          rx={8}
        />
      ))}
    </svg>
  );
}
function Projects() {
  const { projects } = useLibrary(),
    [query, search] = useState("");
  return (
    <Panel title="Projects" className="library">
      <input
        autoFocus
        aria-label="Search projects"
        placeholder="Search projects"
        value={query}
        onChange={(e) => search(e.target.value)}
      />
      <button
        className="primary w-full my-3"
        onClick={() => openProject(blank())}
      >
        <Plus />
        New project
      </button>
      <p>Recently opened</p>
      {projects
        .filter((q) => q.name.toLowerCase().includes(query.toLowerCase()))
        .sort((a, b) => b.opened - a.opened)
        .map((q) => (
          <div className="row projectRow" key={q.id}>
            <button onClick={() => openProject(q)}>
              <Preview project={q} />
              <span>
                {q.name}
                <small>
                  Edited{" "}
                  {new Date(q.modified).toLocaleString("en-GB", {
                    dateStyle: "short",
                    timeStyle: "short",
                  })}
                </small>
              </span>
            </button>
            <B
              title={"Duplicate " + q.name}
              onClick={() =>
                openProject({
                  ...(q.id === get().p.id ? get().p : q),
                  id: uid(),
                  name: (q.id === get().p.id ? get().p : q).name + " copy",
                  created: Date.now(),
                  modified: Date.now(),
                })
              }
            >
              <Copy />
            </B>
            <B title={"Delete " + q.name} onClick={() => deleteProject(q.id)}>
              <Trash2 />
            </B>
          </div>
        ))}
      <p>
        Saved in this browser only. Clearing site data can remove projects.
        Export JSON backups to keep them.
      </p>
    </Panel>
  );
}
function Search() {
  const [query, search] = useState(""),
    flow = useReactFlow();
  const results = get().p.nodes.filter(
    (n) =>
      n.data.kind !== "Point" &&
      n.data.title.toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <Panel title="Find a node">
      <input
        autoFocus
        placeholder="Search by title"
        aria-label="Search by title"
        onKeyDown={(e) => {
          if (e.key === "Enter")
            e.currentTarget.parentElement
              ?.querySelector<HTMLButtonElement>(".menuitem")
              ?.click();
        }}
        value={query}
        onChange={(e) => search(e.target.value)}
      />
      {results.map((n) => (
        <button
          className="menuitem"
          key={n.id}
          onClick={() => {
            select([n.id]);
            set({ menu: "" });
            flow.fitView({ nodes: [{ id: n.id }], maxZoom: 1.2 });
          }}
        >
          {n.data.title || n.data.kind}
        </button>
      ))}
      {!results.length && <p>No matching nodes</p>}
    </Panel>
  );
}
export function Menus() {
  const { menu, dark, p } = useBoard();
  if (menu === "Projects") return <Projects />;
  if (menu === "Search") return <Search />;
  if (menu === "Settings")
    return (
      <Panel title="Settings">
        <button className="menuitem" onClick={() => set({ dark: !dark })}>
          {dark ? <Sun /> : <Moon />}Use {dark ? "light" : "dark"} mode
        </button>
        <Field
          label="Project description"
          value={p.description}
          type="textarea"
          update={(description) => change({ description }, false)}
        />
        <button className="menuitem" onClick={() => set({ menu: "Keyboard" })}>
          Keyboard shortcuts
        </button>
        <p>
          Projects are stored locally in this browser. Clearing browser data can
          delete them. Save a JSON backup before switching devices.
        </p>
      </Panel>
    );
  if (menu === "Keyboard")
    return (
      <Panel title="Keyboard shortcuts" className="reference">
        {Object.entries({
          ...keys,
          Space: "Temporary pan",
          Delete: "Delete",
          Escape: "Cancel",
          "⌘ Z": "Undo",
          "⌘ ⇧ Z": "Redo",
          "⌘ C / V": "Copy / paste",
          "⌘ D": "Duplicate",
          "⌘ A": "Select all",
          "⌘ G": "Group",
          "⌘ ⇧ G": "Ungroup",
          "⌘ S": "Save",
          "⌘ F": "Find node",
        }).map(([key, name]) => (
          <div key={key} className="row justify-between my-2">
            {name}
            <kbd>{key.toUpperCase()}</kbd>
          </div>
        ))}
        <p>
          Use Ctrl in place of ⌘. Double-click a node to edit. Drag between side
          handles to connect or use A to draw a free arrow.
        </p>
      </Panel>
    );
  return null;
}

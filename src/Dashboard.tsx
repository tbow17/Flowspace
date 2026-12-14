import { useState, useMemo } from "react";
import {
  House,
  Folder,
  History,
  Users,
  LayoutTemplate,
  Unplug,
  Settings,
  PanelLeft,
  Plus,
  Search,
  Grid2X2,
  List,
  Star,
  Pin,
  SlidersHorizontal,
  Share2,
  Upload,
  HardDrive,
} from "lucide-react";
import { useLibrary, notify } from "./storage";
import { useBoard, set } from "./store";
import {
  blank,
  block,
  link,
  example,
  uid,
  type Diagram,
  type Project,
} from "./model";
import { enter } from "./workspace";
import { bounds, world } from "./actions";
import { Art } from "./Art";
import { B } from "./UI";
import { parseWorkspace } from "./handoff";
import "./workspace.css";
export function Preview({ d }: { d: Diagram }) {
  if (!d.nodes.length) return <span>Empty diagram</span>;
  const b = bounds(d.nodes),
    coords = new Map(
      d.nodes.map((n) => {
        const { x, y } = world(n, d.nodes);
        return [n.id, { x: x + n.width / 2, y: y + n.height / 2 }];
      }),
    );
  return (
    <svg
      aria-hidden="true"
      width="100%"
      height="100%"
      viewBox={[b.x - 24, b.y - 24, b.width + 48, b.height + 48].join(" ")}
    >
      {d.edges.map((e) => {
        const a = coords.get(e.source)!,
          b = coords.get(e.target)!;
        return (
          <line
            key={e.id}
            x1={a.x}
            y1={a.y}
            x2={b.x}
            y2={b.y}
            stroke={e.data.color}
            strokeWidth={4}
          />
        );
      })}
      {d.nodes.map((n) => {
        const { x, y } = world(n, d.nodes);
        return (
          <g key={n.id} transform={"translate(" + x + " " + y + ")"}>
            <Art d={n.data} w={n.width} h={n.height} />
          </g>
        );
      })}
    </svg>
  );
}
const sections = {
  Overview: House,
  "My projects": Folder,
  "Recently opened": History,
  "Shared projects": Users,
  Templates: LayoutTemplate,
  "AI integrations": Unplug,
  Settings: Settings,
};
function dependencyTemplate() {
  const project = blank("Dependency map");
  project.system = "Dependencies";
  project.description = "A release with two prerequisites";
  project.nodes = ["Release", "Approval", "Test suite"].map((title, i) =>
    block(
      "Rounded",
      { x: i * 300, y: 0 },
      {
        title,
        description: i ? "Required" : "Ready when approved",
        fill: i ? "#ecfdf5" : "#eff6ff",
        border: i ? "#41bb8d" : "#91b4ff",
        spec: { role: "Process" },
      },
    ),
  );
  project.edges = project.nodes.slice(1).map((n, i) =>
    link(project.nodes[i].id, n.id, "right", "left", {
      label: "Requires",
      spec: { role: "Requires" },
    }),
  );
  return project;
}
function sharedAt(p: Project) {
  try {
    return (
      Number(
        JSON.parse(localStorage.getItem("links-" + p.id) ?? "[]").find(
          (x: { expires: number; pending?: boolean }) =>
            !x.pending && (!x.expires || x.expires > Date.now()),
        )?.published,
      ) || 0
    );
  } catch {
    return 0;
  }
}
export function Dashboard() {
  const { projects, status } = useLibrary(),
    { dark, message } = useBoard();
  const [page, go] = useState("Overview"),
    [small, collapse] = useState(innerWidth < 760),
    [query, search] = useState(""),
    [folder, pick] = useState(""),
    [sort, order] = useState("Recently opened"),
    [list, view] = useState(false),
    [filter, show] = useState("All");
  const templates = useMemo(() => [example(), dependencyTemplate()], []);
  const folders = [...new Set(projects.map((p) => p.folder).filter(Boolean))];
  const recent = projects
    .filter(sharedAt)
    .sort((a, b) => sharedAt(b) - sharedAt(a))
    .slice(0, 5);
  const template = page === "Templates" && !query;
  const rows = (template ? templates : projects)
    .filter(
      (p) =>
        [
          p.name,
          p.description,
          p.tags,
          p.folder,
          p.diagramName,
          ...p.others.map((d) => d.diagramName),
        ]
          .join(" ")
          .toLowerCase()
          .includes(query.toLowerCase()) &&
        (!folder || p.folder === folder) &&
        (filter === "All" ||
          (filter === "Favourites" ? p.favourite : p.pinned)) &&
        (query ||
          page !== "Shared projects" ||
          recent.includes(p) ||
          !!sharedAt(p)),
    )
    .sort(
      (a, b) =>
        Number(!!b.pinned) - Number(!!a.pinned) ||
        (sort === "Name"
          ? a.name.localeCompare(b.name)
          : sort === "Modified"
            ? b.modified - a.modified
            : b.opened - a.opened),
    );
  function navigate(name: string, f = "") {
    go(name);
    search("");
    pick(f);
    show("All");
    order("Recently opened");
    if (innerWidth < 760) collapse(true);
  }
  function create() {
    const name = prompt("Project name", "Untitled project")?.trim();
    if (name) void enter({ ...blank(name), folder });
  }
  function open(p: Project) {
    void enter(
      template
        ? { ...p, id: uid(), created: Date.now(), modified: Date.now() }
        : p,
    );
  }
  return (
    <main
      className={"desk " + (dark ? "dark " : "") + (small ? "compact" : "")}
    >
      <aside>
        <div className="brand row">
          <img src="./mark.svg" width="32" alt="" />
          Flowspace
        </div>
        {Object.entries(sections).map(([name, Icon]) => (
          <button
            key={name}
            aria-current={page === name && !folder ? "page" : undefined}
            onClick={() => navigate(name)}
          >
            <Icon />
            {name}
          </button>
        ))}
        {folders.length > 0 && (
          <>
            <h3>Folders</h3>
            {folders.map((f) => (
              <button
                key={f}
                aria-current={f === folder ? "page" : undefined}
                onClick={() => navigate("My projects", f)}
              >
                <Folder />
                {f}
              </button>
            ))}
          </>
        )}
        <div className="grow" />
        <button onClick={() => navigate("AI integrations")}>
          <Unplug />
          AI · No live connection
        </button>
        <div className="row">
          <HardDrive size={16} /> Local workspace · {status}
        </div>
      </aside>
      <section className="libraryBody">
        <div className="row deskBar">
          <B title="Toggle sidebar" onClick={() => collapse(!small)}>
            <PanelLeft />
          </B>
          <label className="row">
            <Search size={17} />
            <input
              aria-label="Search projects"
              placeholder={innerWidth < 760 ? "Search" : "Search projects"}
              value={query}
              onChange={(e) => {
                search(e.target.value);
                pick("");
                show("All");
              }}
            />
          </label>
          <div className="grow" />
          <B
            title="Import project"
            onClick={() => document.getElementById("backup")?.click()}
          >
            <Upload />
            <span>Import</span>
          </B>
          <input
            id="backup"
            type="file"
            hidden
            accept=".json,.html"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file)
                try {
                  await enter({
                    ...parseWorkspace(await file.text()),
                    id: uid(),
                  });
                } catch {
                  notify("Choose a valid Flowspace backup.");
                }
            }}
          />
          <button className="primary" onClick={create}>
            <Plus />
            New project
          </button>
        </div>
        <div className="shelf">
          <h1>{query ? "Search results" : folder || page}</h1>
          {message && <p role="alert">{message}</p>}
          {!query && page === "Settings" ? (
            <>
              <label>
                <input
                  type="checkbox"
                  checked={dark}
                  onChange={() => set({ dark: !dark })}
                />{" "}
                Dark theme
              </label>
              <p>
                Browser data can be cleared. Use Export → JSON to back up each
                project, including its history.
              </p>
            </>
          ) : !query && page === "AI integrations" ? (
            <>
              <h2>Claude Desktop</h2>
              <p>
                Draft links only. Choose Share → AI agents in a diagram and
                review before sending.
              </p>
              <h2>Local MCP</h2>
              <p>
                Offline snapshots only. Browser connection status is
                unavailable. Open AI context, choose Complete project and save
                the MCP file. Remove the file to revoke future reads.
              </p>
              <a href="https://github.com/tbow17/Flowspace/blob/V2/MCP_INTEGRATION.md">
                Setup and verification guide ↗
              </a>
            </>
          ) : (
            <>
              <div className="row sorters">
                <h2>
                  {page === "Overview" && !query
                    ? "Recently opened"
                    : template
                      ? "Start from a template"
                      : "Projects"}
                </h2>
                <div className="grow" />
                {!template && (
                  <>
                    <select
                      aria-label="Filter"
                      value={filter}
                      onChange={(e) => show(e.target.value)}
                    >
                      {["All", "Favourites", "Pinned"].map((x) => (
                        <option key={x}>{x}</option>
                      ))}
                    </select>
                    <select
                      aria-label="Sort"
                      value={sort}
                      onChange={(e) => order(e.target.value)}
                    >
                      {["Recently opened", "Name", "Modified"].map((x) => (
                        <option key={x}>{x}</option>
                      ))}
                    </select>
                  </>
                )}
                <B
                  title="Grid view"
                  aria-pressed={!list}
                  onClick={() => view(false)}
                >
                  <Grid2X2 />
                </B>
                <B
                  title="List view"
                  aria-pressed={list}
                  onClick={() => view(true)}
                >
                  <List />
                </B>
              </div>
              <div className={list ? "rows" : "tiles"}>
                {rows.map((p) => (
                  <article key={p.id}>
                    <button className="openTile" onClick={() => open(p)}>
                      <span className="sr-only">Open </span>
                      <span className="drawing" aria-hidden="true">
                        <Preview d={p} />
                      </span>
                      <span className="caption">
                        <strong>
                          {p.pinned && <Pin size={14} />}
                          {p.favourite && <Star size={14} />}
                          {p.name}
                        </strong>
                        {p.description && <span>{p.description}</span>}
                        <small>
                          {p.others.length + 1} diagram
                          {p.others.length ? "s" : ""} ·{" "}
                          {template
                            ? "Template"
                            : new Date(p.modified).toLocaleDateString("en-GB", {
                                day: "numeric",
                                month: "short",
                                year: "numeric",
                              })}
                        </small>
                      </span>
                    </button>
                    {!template && (
                      <div className="row tileTools">
                        <B
                          title={"Share " + p.name}
                          onClick={() => enter(p, "Share")}
                        >
                          <Share2 />
                        </B>
                        <B
                          title={"Organise " + p.name}
                          onClick={() => enter(p, "Diagrams")}
                        >
                          <SlidersHorizontal />
                        </B>
                      </div>
                    )}
                  </article>
                ))}
              </div>
              {!rows.length && (
                <p>
                  {page === "Shared projects"
                    ? "No published snapshots here. Use Share in a project to publish one."
                    : "No matches. Try another search or create a project."}
                </p>
              )}
              {page === "Overview" && !query && (
                <>
                  {recent.length > 0 && (
                    <>
                      <h2>Recently shared</h2>
                      {recent.map((p) => (
                        <button key={p.id} onClick={() => enter(p, "Share")}>
                          <Share2 />
                          {p.name} ·{" "}
                          {new Date(sharedAt(p)).toLocaleDateString()}
                        </button>
                      ))}
                    </>
                  )}
                  <h2>Folders</h2>
                  <div className="row flex-wrap">
                    {folders.map((f) => (
                      <button
                        key={f}
                        onClick={() => navigate("My projects", f)}
                      >
                        <Folder />
                        {f}
                      </button>
                    ))}
                    <button
                      onClick={() => enter(projects[0] ?? blank(), "Diagrams")}
                    >
                      <Plus />
                      Organise a project
                    </button>
                  </div>
                </>
              )}
            </>
          )}
        </div>
      </section>
    </main>
  );
}

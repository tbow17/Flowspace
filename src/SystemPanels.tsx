import { useState, useMemo } from "react";
import { useReactFlow } from "@xyflow/react";
import { zipSync, strToU8 } from "fflate";
import { Panel, Field } from "./UI";
import { useBoard, get, set, change, select } from "./store";
import { active, clean, type Project, type Block } from "./model";
import { inspect, path } from "./graph";
import {
  network,
  compile,
  compare,
  render,
  scopes,
  type Scope,
  difference,
  redacted,
} from "./compiler";
import { versions, diagrams } from "./versions";
import { saveFile } from "./export";
import { notify } from "./storage";
function VersionPicker({
  p,
  value,
  choose,
}: {
  p: Project;
  value: string;
  choose: (id: string) => void;
}) {
  return (
    <label className="field">
      Compare with
      <select value={value} onChange={(e) => choose(e.target.value)}>
        {p.history.map((h) => (
          <option value={h.key} key={h.key}>
            {h.name} · {new Date(h.time).toLocaleString()}
          </option>
        ))}
      </select>
    </label>
  );
}
export function HistoryPanel() {
  const p = useBoard((s) => s.p),
    [id, choose] = useState(p.history[0]?.key ?? ""),
    [name, title] = useState(""),
    [desc, describe] = useState("");
  const v = p.history.find((h) => h.key === id),
    before = v && clean({ ...v.state, id: p.id, history: [] });
  return (
    <Panel title="Version history" className="wide">
      <Field label="Version name" value={name} update={title} />
      <Field label="Version notes" value={desc} update={describe} />
      <button
        className="primary w-full"
        disabled={!name.trim()}
        onClick={() => {
          const history = versions(p, name, desc);
          change({ history }, false);
          choose(history[0].key);
          title("");
          describe("");
        }}
      >
        Save version
      </button>
      <p>
        Up to ten automatic checkpoints. Named versions stay until you delete
        them.
      </p>
      {p.history.length > 0 && (
        <VersionPicker p={p} value={id} choose={choose} />
      )}
      {v && before && (
        <>
          <p>{v.description}</p>
          <pre>{JSON.stringify(compare(before, clean(p)), null, 2)}</pre>
          <button
            onClick={() => {
              if (
                confirm(
                  "Restore this project version? The current state will be checkpointed.",
                )
              ) {
                const restored = {
                  ...before,
                  history: versions(p, "Before restore", "", true),
                  opened: p.opened,
                  modified: p.modified,
                };
                set({ p: restored, past: [], future: [], menu: "", edit: "" });
                change({}, false);
                location.hash = "editor";
              }
            }}
          >
            Restore version
          </button>
          <button
            onClick={() => {
              if (confirm("Delete this checkpoint permanently?")) {
                const history = p.history.filter((h) => h !== v);
                change({ history }, false);
                choose(history[0]?.key ?? "");
              }
            }}
          >
            Delete version
          </button>
        </>
      )}
    </Panel>
  );
}
export function AnalysisPanel() {
  const p = useBoard((s) => s.p),
    g = useMemo(() => network(p, true), [p]),
    report = inspect(
      g,
      p.system,
      diagrams(p).map((d) => d.diagramId),
    ),
    flow = useReactFlow();
  const chosen = p.nodes.filter((n) => n.selected);
  const [from, start] = useState(chosen[0]?.id ?? g.nodes[0]?.id ?? ""),
    [to, end] = useState(chosen[1]?.id ?? g.nodes.at(-1)?.id ?? "");
  const route = path(g, from, to);
  function label(id: string) {
    return (
      p.nodes.find((n) => n.id === id)?.data.title ||
      p.edges.find((e) => e.id === id)?.data.label ||
      id
    );
  }
  function arrange(rankdir: string) {
    const worker = new Worker(new URL("./arrange.worker.ts", import.meta.url), {
      type: "module",
    });
    worker.onerror = () => {
      notify("Layout failed. Keep your existing positions.");
      worker.terminate();
    };
    worker.onmessage = ({ data }: { data: Block[] }) => {
      worker.terminate();
      if (
        get().p.modified !== p.modified ||
        get().p.id !== p.id ||
        get().menu !== "Analysis"
      )
        return notify("Project changed. Try again.");
      change({
        nodes: data,
        edges: p.edges.map((e) => ({
          ...e,
          sourceHandle: rankdir === "LR" ? "right" : "bottom",
          targetHandle: rankdir === "LR" ? "left" : "top",
          data: { ...e.data, bend: undefined },
        })),
      });
      set({ menu: "" });
      requestAnimationFrame(() => flow.fitView({ padding: 0.18 }));
    };
    worker.postMessage({ d: active(p), rankdir });
  }
  return (
    <Panel title="System analysis" className="wide">
      <p>
        {g.nodes.length} nodes · {g.edges.length} connections ·{" "}
        {report.sections.length} sections
      </p>
      <Field
        label="System type"
        value={p.system ?? "General"}
        options={["General", "Workflow", "Dependencies"]}
        update={(v) => change({ system: v as typeof p.system }, false)}
      />
      <p>{report.dependencies.length} explicit dependencies</p>
      {report.dependencies.map((e) => (
        <p key={e.id}>
          {label(e.source)} → {label(e.target)}
        </p>
      ))}
      {report.order?.length ? (
        <p>Prerequisites first · {report.order.map(label).join(" → ")}</p>
      ) : null}
      {report.issues.map((i) => {
        const key = i.id + " " + i.message;
        return p.dismissed?.includes(key) ? null : (
          <div key={key}>
            <strong>
              {i.level} · {label(i.id)}
            </strong>
            <p>{i.message}</p>
            <div className="row">
              <button
                onClick={() => {
                  select([i.id]);
                  set({ menu: "" });
                }}
              >
                Inspect
              </button>
              <button
                onClick={() =>
                  change({ dismissed: [...(p.dismissed ?? []), key] }, false)
                }
              >
                Dismiss
              </button>
            </div>
          </div>
        );
      })}
      {!!p.dismissed?.length && (
        <button onClick={() => change({ dismissed: [] }, false)}>
          Show dismissed
        </button>
      )}
      <h3>Trace a path</h3>
      {[from, to].map((id, i) => (
        <label key={i} className="field">
          {i ? "To" : "From"}
          <select
            value={id}
            onChange={(e) => (i ? end : start)(e.target.value)}
          >
            {g.nodes.map((n) => (
              <option key={n.id} value={n.id}>
                {n.title} · {n.id.slice(0, 6)}
              </option>
            ))}
          </select>
        </label>
      ))}
      <p>
        {route.length
          ? route.map(label).join(" → ")
          : "No path within 100 steps"}
      </p>
      <button
        disabled={!route.length}
        onClick={() => {
          select(route);
          set({ menu: "", panel: false });
        }}
      >
        Highlight path
      </button>
      <p>Rearrange unlocked elements and reset line bends. Undo to revert.</p>
      <div className="row">
        <button onClick={() => arrange("LR")}>Left to right</button>
        <button onClick={() => arrange("TB")}>Top to bottom</button>
      </div>
    </Panel>
  );
}
export function ContextPanel() {
  const p = useBoard((s) => s.p),
    [scope, choose] = useState<Scope>("Selected diagram"),
    [format, mode] = useState("JSON"),
    [id, pick] = useState(p.history[0]?.key ?? ""),
    [depth, limit] = useState(12),
    [role, filter] = useState(""),
    [query, find] = useState("");
  const selection = p.nodes.filter((n) => n.selected).map((n) => n.id);
  const partial = !["Complete project", "Selected diagram", "Changes"].includes(
    scope,
  );
  const seeds = query
    ? network(redacted(p))
        .nodes.filter((n) =>
          JSON.stringify(n).toLowerCase().includes(query.toLowerCase()),
        )
        .map((n) => n.id)
    : selection;
  const b = compile(p, scope, seeds, role, depth);
  const checkpoint = p.history.find((h) => h.key === id);
  const changes = scope === "Changes";
  const text = changes
    ? checkpoint
      ? JSON.stringify(
          {
            id: p.id,
            from: checkpoint.state.modified,
            to: p.modified,
            globals: b.globals,
            changes: difference(
              compile(clean({ ...checkpoint.state, history: [] })),
              b,
            ).map(({ id, change, after }) => ({ id, change, after })),
          },
          null,
          2,
        )
      : ""
    : render(b, format);
  const empty = partial && !b.diagrams[0].nodes.length;
  const ext = changes
    ? "json"
    : format === "Mermaid"
      ? "mmd"
      : format === "Markdown"
        ? "md"
        : "json";
  function parts() {
    const entries: Record<string, Uint8Array> = {};
    const index = b.diagrams.map((d) => {
      const files: string[] = [];
      for (const key of ["nodes", "edges"] as const)
        for (let i = 0; i < d[key].length; i += 50) {
          const file = d.id + "-" + key + "-" + i + ".json";
          files.push(file);
          entries[file] = strToU8(JSON.stringify(d[key].slice(i, i + 50)));
        }
      return { ...d, nodes: undefined, edges: undefined, files };
    });
    entries["index.json"] = strToU8(
      JSON.stringify({ ...b, diagrams: index }, null, 2),
    );
    saveFile(new Blob([new Uint8Array(zipSync(entries))]), "context.zip");
  }
  return (
    <Panel className="wide" title="Preview AI context">
      <button className="menuitem" onClick={() => set({ menu: "Proposal" })}>
        Review AI proposal
      </button>
      <Field
        label="Scope"
        value={scope}
        options={scopes}
        update={(v) => {
          choose(v as Scope);
          filter("");
        }}
      />
      {changes ? (
        p.history.length ? (
          <VersionPicker p={p} value={id} choose={pick} />
        ) : (
          <p>Create a version before comparing.</p>
        )
      ) : (
        <Field
          label="Format"
          value={format}
          options={["JSON", "Markdown", "Mermaid", "Compact", "Dependencies"]}
          update={mode}
        />
      )}
      {partial && (
        <>
          <Field label="Find objective" value={query} update={find} />
          <p>
            {query
              ? "Search replaces selection."
              : "Select nodes on the canvas or search their details."}{" "}
            Explicit prerequisites are included.
          </p>
          {scope !== "Selected nodes" && (
            <>
              <Field
                label="Depth"
                type="number"
                value={depth}
                min={0}
                max={500}
                update={(s) => limit(Number(s))}
              />
              <Field
                label="Follow only"
                value={role}
                options={[
                  "",
                  ...new Set(
                    b.diagrams.length
                      ? p.edges
                          .map((e) => e.data.spec?.role ?? "")
                          .filter(Boolean)
                      : [],
                  ),
                ]}
                update={filter}
              />
            </>
          )}
        </>
      )}
      <p>
        Version {p.modified} · {text.length.toLocaleString()} characters · ~
        {Math.ceil(text.length / 4).toLocaleString()} tokens (estimate)
      </p>
      <p>
        Omitted · {b.omittedDiagrams} diagrams,{" "}
        {b.diagrams.reduce((n, d) => n + d.omittedNodes, 0)} nodes,{" "}
        {b.diagrams.reduce((n, d) => n + d.omittedEdges, 0)} links. Choose
        Complete project to expand. AI exclusions still apply.
      </p>
      {changes && (
        <p>
          Removed or newly excluded items are listed by ID only. Previous field
          values are excluded.
        </p>
      )}
      {empty ? (
        <p>No matching visible nodes.</p>
      ) : (
        text && (
          <>
            <pre tabIndex={0}>{text}</pre>
            <button
              className="primary w-full"
              onClick={() =>
                saveFile(
                  new Blob([text]),
                  scope === "Complete project" && format === "JSON"
                    ? "project.flowspace.json"
                    : "context." + ext,
                )
              }
            >
              {scope === "Complete project" && format === "JSON"
                ? "Save MCP file"
                : "Download context"}
            </button>
            {!changes && format === "JSON" && (
              <button onClick={parts}>Download index + sections</button>
            )}
          </>
        )
      )}
      <button onClick={() => set({ menu: "Agent" })}>
        Current diagram → Claude & other agents
      </button>
    </Panel>
  );
}

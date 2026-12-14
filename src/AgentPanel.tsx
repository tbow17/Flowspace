import { useState } from "react";
import { useReactFlow } from "@xyflow/react";
import { FileArchive, Clipboard, Image, ChevronRight } from "lucide-react";
import { analyse, tasks, type Task } from "./agentGraph";
import { brief } from "./handoff";
import { select, set, useBoard } from "./store";
import { notify } from "./storage";
import { download } from "./export";
import { agentKit } from "./agentKit";
import { makePreview } from "./export";
import { useEffect } from "react";

export function AgentPanel({
  task,
  choose,
}: {
  task: Task;
  choose: (t: Task) => void;
}) {
  const p = useBoard((s) => s.p),
    flow = useReactFlow();
  const { checks } = analyse(p);
  const [preview, show] = useState(""),
    [busy, working] = useState(false);
  useEffect(() => {
    let active = true;
    show("");
    if (p.nodes.length)
      makePreview(p)
        .then((url) => {
          if (active) show(url);
        })
        .catch(() => {
          if (active) show("");
        });
    return () => {
      active = false;
    };
  }, [p]);
  async function save(zip: boolean) {
    working(true);
    try {
      if (zip) await agentKit(p, task);
      else await download(p, "png", false);
    } catch {
      notify("Could not render the diagram. Use the Markdown brief instead.");
    } finally {
      working(false);
    }
  }
  return (
    <>
      <div className="agentTask row">
        {(Object.keys(tasks) as Task[]).map((t) => (
          <button key={t} aria-pressed={task === t} onClick={() => choose(t)}>
            {t}
          </button>
        ))}
      </div>
      {preview && (
        <img className="kitPreview" alt="Diagram for the agent" src={preview} />
      )}
      <p>
        {p.nodes.filter((n) => n.data.kind !== "Point").length} elements ·{" "}
        {p.edges.length} connections
      </p>
      {checks.length > 0 && (
        <details className="checks">
          <summary>
            {checks.length} {checks.length === 1 ? "item" : "items"} to check
          </summary>
          {checks.map((c, i) => (
            <button
              key={i}
              onClick={() => {
                const e = p.edges.find((e) => e.id === c.id);
                select([c.id]);
                set({ menu: "", tool: "Select" });
                flow.fitView({
                  nodes: (e ? [e.source, e.target] : [c.id]).map((id) => ({
                    id,
                  })),
                  maxZoom: 1.2,
                });
              }}
            >
              {c.message}
              <ChevronRight size={15} />
            </button>
          ))}
        </details>
      )}
      <button
        className="primary menuitem"
        disabled={busy || !p.nodes.length}
        onClick={() => save(true)}
      >
        <FileArchive />
        {busy ? "Preparing files…" : "Download brief + diagram"}
      </button>
      <p>
        Unzip and attach both files to your agent. The brief includes your{" "}
        {task.toLowerCase()} request.
      </p>
      <details>
        <summary>Preview brief</summary>
        <pre>{brief(p, task)}</pre>
      </details>
      <div className="row">
        <button
          className="menuitem"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(brief(p, task));
              notify("AI brief copied.");
            } catch {
              notify("Clipboard unavailable. Download the brief instead.");
            }
          }}
        >
          <Clipboard />
          Copy AI brief
        </button>
        <button
          className="menuitem"
          disabled={!p.nodes.length || busy}
          onClick={() => save(false)}
        >
          <Image />
          Save PNG
        </button>
      </div>
    </>
  );
}

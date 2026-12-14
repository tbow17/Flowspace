import { Publish } from "./Publish";
import { AgentPanel } from "./AgentPanel";
import type { Task } from "./agentGraph";
import { useEffect, useState } from "react";
import { Download, Share2, FileText, Users } from "lucide-react";
import { Panel } from "./UI";
import { set, useBoard } from "./store";
import { briefFile, workspaceFile } from "./handoff";
import { makePreview, saveFile } from "./export";
import { notify } from "./storage";

export function Share({ agent = false }: { agent?: boolean }) {
  const p = useBoard((s) => s.p);
  const task = useBoard((s) => s.task),
    chooseTask = (task: Task) => set({ task });
  const [ai, choose] = useState(agent);
  const [prepared, prepare] = useState<{ project: typeof p; file?: File }>();
  useEffect(() => {
    if (ai) return;
    let cancelled = false;
    const build = async () => {
      try {
        const preview = p.nodes.length ? await makePreview(p) : "";
        if (!cancelled)
          prepare({
            project: p,
            file: workspaceFile({ ...p, history: [] }, preview),
          });
      } catch {
        if (!cancelled) prepare({ project: p });
      }
    };
    void build();
    return () => {
      cancelled = true;
    };
  }, [ai, p]);
  const file = ai
    ? briefFile(p, task)
    : prepared?.project === p
      ? prepared.file
      : undefined;
  const canShare = file && navigator.canShare?.({ files: [file] });
  return (
    <Panel className="sharing" title="Share workspace">
      <div className="row shareTabs">
        <button aria-pressed={!ai} onClick={() => choose(false)}>
          <Users />
          People
        </button>
        <button aria-pressed={ai} onClick={() => choose(true)}>
          <FileText />
          AI agents
        </button>
      </div>
      {ai ? (
        <AgentPanel task={task} choose={chooseTask} />
      ) : (
        <>
          <Publish key={p.id} />
          <p>
            Send one file. Anyone can open the diagram in a browser and import a
            separate, editable copy into Flowspace.
          </p>
          <p>
            Changes stay with each person. This file includes all project notes
            and descriptions.
          </p>
        </>
      )}
      {(ai || file || prepared?.project !== p) && (
        <button
          className={ai ? "menuitem" : "primary menuitem"}
          disabled={!file}
          onClick={() => file && saveFile(file, file.name)}
        >
          <Download />
          {ai
            ? "Download AI brief"
            : file
              ? "Download workspace"
              : "Preparing workspace…"}
        </button>
      )}
      {!ai && prepared?.project === p && !file && (
        <p role="alert">
          Preview unavailable. Use Export → JSON for an editable backup.
        </p>
      )}
      {canShare && (
        <button
          className="menuitem"
          onClick={async () => {
            try {
              await navigator.share({
                title: ai ? "Flowspace AI brief" : p.name,
                files: [file],
              });
            } catch (e) {
              if (!(e instanceof DOMException && e.name === "AbortError"))
                notify("Sharing unavailable. Download the file instead.");
            }
          }}
        >
          <Share2 />
          Share via device
        </button>
      )}
      <p>Nothing is uploaded automatically.</p>
    </Panel>
  );
}

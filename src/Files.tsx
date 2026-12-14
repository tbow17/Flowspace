import { ProposalPanel } from "./ProposalPanel";
import { HistoryPanel, AnalysisPanel, ContextPanel } from "./SystemPanels";
import { ProjectFields } from "./Metadata";
import { switchDiagram } from "./workspace";
import { diagrams } from "./versions";
import { useState } from "react";
import { Download } from "lucide-react";
import { Panel } from "./UI";
import { download } from "./export";
import { Share } from "./Share";
import { parseWorkspace } from "./handoff";
import { uid } from "./model";
import { set, useBoard } from "./store";
import { openProject, notify } from "./storage";
export function Files() {
  const { menu, p } = useBoard(),
    [grid, include] = useState(false);
  return (
    <>
      {menu === "Proposal" && <ProposalPanel />}
      {menu === "History" && <HistoryPanel />}
      {menu === "Analysis" && <AnalysisPanel />}
      {menu === "Compiler" && <ContextPanel />}
      {menu === "Diagrams" && (
        <Panel className="wide" title="Project & diagrams">
          {diagrams(p).map((d) => (
            <button
              className="menuitem"
              key={d.diagramId}
              aria-current={d === p ? "page" : undefined}
              onClick={() => switchDiagram(d.diagramId)}
            >
              {d.diagramName || "Untitled diagram"}
            </button>
          ))}
          <button
            className="primary w-full"
            onClick={() => {
              const name = prompt("Diagram name")?.trim();
              if (name) switchDiagram(undefined, name);
            }}
          >
            Add diagram
          </button>
          <ProjectFields />
        </Panel>
      )}
      <input
        type="file"
        hidden
        id="import"
        aria-label="Import JSON"
        accept=".json,.html,application/json,text/html"
        onChange={async (e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (!file) return;
          try {
            const project = parseWorkspace(await file.text());
            await openProject({ ...project, id: uid() });
          } catch {
            notify(
              "Cannot import this file. Choose a Flowspace workspace or JSON backup.",
            );
          }
        }}
      />
      {(menu === "Share" || menu === "Agent") && (
        <Share key={menu} agent={menu === "Agent"} />
      )}
      {menu === "Export" && (
        <Panel title="Export project">
          {Object.entries({
            json: "JSON · Editable backup",
            png: "PNG · Image",
            svg: "SVG · Vector",
            md: "Markdown · Outline",
          }).map(([format, label]) => (
            <button
              className="menuitem"
              key={format}
              disabled={!p.nodes.length && ["svg", "png"].includes(format)}
              onClick={async () => {
                try {
                  await download(p, format, grid);
                  set({ menu: "" });
                } catch {
                  notify(
                    "Export failed. Check the diagram and try JSON or SVG.",
                  );
                }
              }}
            >
              <Download />
              {label}
            </button>
          ))}
          <button className="menuitem" onClick={() => set({ menu: "Agent" })}>
            <Download />
            AI brief · Markdown
          </button>
          <label className="row mt-4">
            <input
              type="checkbox"
              checked={grid}
              onChange={(e) => include(e.target.checked)}
            />
            Include grid in images
          </label>
        </Panel>
      )}
    </>
  );
}

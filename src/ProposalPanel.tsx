import { useState } from "react";
import { proposal, proposed, type Proposal } from "./proposals";
import { get, set, useBoard, change } from "./store";
import { Panel } from "./UI";
import { Preview } from "./Dashboard";
import { notify } from "./storage";
import { compare } from "./compiler";
export function ProposalPanel() {
  const p = useBoard((s) => s.p),
    [q, load] = useState<Proposal>(),
    [accepted, choose] = useState(new Set<number>()),
    [error, fail] = useState("");
  let next,
    warning = "";
  if (q)
    try {
      next = proposed(p, q, accepted);
    } catch {
      warning =
        q.base !== p.modified
          ? "Version conflict. Request a fresh proposal."
          : "Include all required nodes and remove affected connections explicitly.";
    }
  return (
    <Panel className="wide" title="Review proposal">
      <p>
        Import a JSON change set for this diagram. Only checked operations will
        be applied. Undo reverts the batch.
      </p>
      <input
        type="file"
        aria-label="Proposal JSON"
        accept=".json"
        onChange={async (e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (!f) return;
          load(undefined);
          fail("");
          try {
            if (f.size > 1000000) throw Error();
            const data = proposal.parse(JSON.parse(await f.text()));
            if (
              data.base !== get().p.modified ||
              data.project !== p.id ||
              data.diagram !== p.diagramId
            )
              return fail(
                "Version conflict. Request a proposal for this diagram and version.",
              );
            proposed(get().p, data);
            load(data);
            choose(new Set(data.operations.map((_, i) => i)));
          } catch {
            fail("Invalid proposal. Check the schema, IDs and connections.");
          }
        }}
      />
      {error && <p role="alert">{error}</p>}
      {q && (
        <>
          {q.operations.map((op, i) => (
            <label className="row" key={i}>
              <input
                type="checkbox"
                checked={accepted.has(i)}
                onChange={() => {
                  const s = new Set(accepted);
                  if (s.has(i)) s.delete(i);
                  else s.add(i);
                  choose(s);
                }}
              />
              <pre>{JSON.stringify(op, null, 2)}</pre>
            </label>
          ))}
          {next ? (
            <>
              <h3>Proposed diagram</h3>
              <div className="drawing">
                <Preview d={next} />
              </div>
              <pre>
                {JSON.stringify(
                  compare({ ...p, history: [] }, next).semantic,
                  null,
                  2,
                )}
              </pre>
            </>
          ) : (
            <p role="alert">{warning}</p>
          )}
          <div className="row">
            <button onClick={() => load(undefined)}>Reject all</button>
            <button
              onClick={() => choose(new Set(q.operations.map((_, i) => i)))}
            >
              Select all
            </button>
            <button
              disabled={!next || !accepted.size}
              className="primary"
              onClick={() => {
                try {
                  const { nodes, edges } = proposed(get().p, q, accepted);
                  change({ nodes, edges });
                  set({ menu: "" });
                  notify("Proposal applied. Undo to revert.");
                } catch {
                  fail("Project changed. Review again.");
                }
              }}
            >
              Apply selected
            </button>
          </div>
        </>
      )}
    </Panel>
  );
}

import { type Data } from "./model";
import { Field } from "./UI";
import { useBoard, change } from "./store";
import { switchDiagram } from "./workspace";
type Spec = NonNullable<Data["spec"]>;
const types = {
  Node: [
    "Process",
    "Input",
    "Output",
    "Decision",
    "Condition",
    "Requirement",
    "Component",
    "Actor",
    "Database",
    "External service",
    "Event",
    "Constraint",
    "Objective",
  ],
  Relationship: [
    "Leads to",
    "Depends on",
    "Contains",
    "Sends data to",
    "Receives data from",
    "Triggers",
    "Requires",
    "Implements",
    "Validates",
    "References",
    "Conditional branch",
    "Related to",
  ],
  Project: [],
};
const keys = {
  Node: [
    "Purpose",
    "Expected behaviour",
    "Inputs",
    "Outputs",
    "Requirements",
    "Constraints",
    "Acceptance criteria",
    "Implementation notes",
    "Status",
    "Priority",
    "References",
    "Metadata",
  ],
  Relationship: [
    "Condition",
    "Description",
    "Data definition",
    "Execution requirements",
    "Metadata",
  ],
  Project: [
    "Objectives",
    "Requirements",
    "Constraints",
    "Notes",
    "Open questions",
    "Limitations",
  ],
};
export function Metadata({
  kind,
  spec = {},
  update,
}: {
  kind: keyof typeof types;
  spec?: Spec;
  update: (s: Spec) => void;
}) {
  const p = useBoard((s) => s.p),
    omit = spec.omit ?? [];
  return (
    <details className="metadata">
      <summary>
        {kind === "Project" ? "Objectives & requirements" : "System details"}
        {spec.role ? " · " + spec.role : ""}
      </summary>
      {kind !== "Project" && (
        <>
          <label className="field">
            {kind === "Node" ? "Semantic type" : kind}
            <input
              aria-label={kind === "Node" ? "Semantic type" : kind}
              placeholder="Select or type"
              list="roles"
              value={spec.role ?? ""}
              onChange={(e) => update({ ...spec, role: e.target.value })}
            />
          </label>
          <datalist id="roles">
            {types[kind].map((t) => (
              <option key={t}>{t}</option>
            ))}
          </datalist>
          <label>
            <input
              type="checkbox"
              checked={!!spec.hidden}
              onChange={(e) => update({ ...spec, hidden: e.target.checked })}
            />{" "}
            Exclude from AI
          </label>
        </>
      )}
      {kind === "Node" && p.others.length > 0 && (
        <label className="field">
          Related diagram
          <select
            value={spec.related ?? ""}
            onChange={(e) =>
              update({ ...spec, related: e.target.value || undefined })
            }
          >
            <option value="">None</option>
            {p.others.map((d) => (
              <option key={d.diagramId} value={d.diagramId}>
                {d.diagramName}
              </option>
            ))}
          </select>
        </label>
      )}
      {kind === "Node" &&
        p.others.some((d) => d.diagramId === spec.related) && (
          <button onClick={() => switchDiagram(spec.related)}>
            Open linked diagram →
          </button>
        )}
      {keys[kind].map((k) => (
        <Field
          key={k}
          label={k}
          type="textarea"
          value={spec.details?.[k] ?? ""}
          update={(v) =>
            update({ ...spec, details: { ...spec.details, [k]: v } })
          }
        />
      ))}
      <details>
        <summary>Exclude fields from AI</summary>
        {[
          ...(kind === "Relationship" ? ["Label"] : ["Title", "Description"]),
          ...(kind === "Project"
            ? []
            : kind === "Node"
              ? ["Type", "Related diagram"]
              : ["Type"]),
          ...keys[kind],
        ].map((k) => (
          <label key={k} className="row">
            <input
              type="checkbox"
              checked={omit.includes(k)}
              onChange={(e) =>
                update({
                  ...spec,
                  omit: e.target.checked
                    ? [...omit, k]
                    : omit.filter((v) => v !== k),
                })
              }
            />
            Exclude {k}
          </label>
        ))}
      </details>
    </details>
  );
}
export function ProjectFields() {
  const p = useBoard((s) => s.p);
  return (
    <>
      <Field
        label="Diagram title"
        value={p.diagramName}
        update={(diagramName) => change({ diagramName }, false)}
      />
      <Field
        label="System type"
        value={p.system ?? "General"}
        options={["General", "Workflow", "Dependencies"]}
        update={(v) => change({ system: v as typeof p.system }, false)}
      />
      {(["description", "folder", "tags"] as const).map((k) => (
        <Field
          key={k}
          label={k[0].toUpperCase() + k.slice(1)}
          value={p[k] ?? ""}
          update={(v) => change({ [k]: v }, false)}
        />
      ))}
      <Metadata
        kind="Project"
        spec={p.globals}
        update={(globals) => change({ globals }, false)}
      />
      {(["favourite", "pinned"] as const).map((k) => (
        <label key={k} className="row capitalize">
          <input
            type="checkbox"
            checked={!!p[k]}
            onChange={() => change({ [k]: !p[k] }, false)}
          />
          {k}
        </label>
      ))}
    </>
  );
}

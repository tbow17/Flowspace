import { Metadata } from "./Metadata";
import { useViewport } from "@xyflow/react";
import { world } from "./actions";
import {
  Copy,
  Trash2,
  Lock,
  Unlock,
  ArrowUpToLine,
  ArrowDownToLine,
  Group,
  Ungroup,
} from "lucide-react";
import {
  align,
  group,
  ungroup,
  patchEdge,
  patchNode,
  remove,
  paste,
} from "./actions";
import { B, Field, Panel } from "./UI";
import { set, useBoard } from "./store";
import { icons } from "./Art";
import { kinds, type Kind } from "./model";
export function Inspector() {
  const view = useViewport();
  const { p, panel, menu, edit, tool } = useBoard();
  const list = p.nodes.filter((n) => n.selected && n.data.kind !== "Point"),
    n = list[0],
    edge = p.edges.find((e) => e.selected),
    many = list.length > 1;
  if (tool === "Stroke" || !panel || menu || edit || (!n && !edge)) return null;
  const d = n?.data,
    e = edge?.data,
    locked = n?.draggable === false;
  const order = p.nodes.map((n) => n.zIndex ?? 0);
  const left =
    n &&
    innerWidth > 800 &&
    view.x + (world(n, p.nodes).x + n.width * 0.5) * view.zoom >
      innerWidth - 310;
  return (
    <Panel
      className={left ? "inspectorLeft" : ""}
      title={many ? list.length + " elements" : n ? d.kind : "Connection"}
      close={() => set({ panel: false })}
    >
      {n ? (
        <>
          {!many && (
            <>
              <Field
                label="Title"
                value={d.title}
                type="textarea"
                update={(title) => patchNode({ title })}
              />
              <Field
                label="Description"
                type="textarea"
                value={d.description}
                update={(description) => patchNode({ description })}
              />
              <Metadata
                kind="Node"
                spec={d.spec}
                update={(spec) => patchNode({ spec })}
              />
              {d.kind !== "Group" && d.kind !== "Stroke" && (
                <Field
                  label="Shape"
                  value={d.kind}
                  options={kinds.slice(0, 10)}
                  update={(v) =>
                    patchNode(
                      { kind: v as Kind },
                      v === "Circle" ? { height: n.width } : {},
                    )
                  }
                />
              )}
            </>
          )}
          {many && (
            <div className="grid grid-cols-2 gap-1">
              {[
                "Left",
                "Top",
                "Centre X",
                "Centre Y",
                "Right",
                "Bottom",
                "Space X",
                "Space Y",
              ].map((name, i) => (
                <button
                  key={name}
                  disabled={i > 5 && list.length < 3}
                  onClick={() =>
                    align(i % 2 ? "y" : "x", [0, 0.5, 1, -1][Math.floor(i / 2)])
                  }
                >
                  {name}
                </button>
              ))}
            </div>
          )}
          <div className="flex gap-2 my-2">
            {(list.length > 1 || list[0].data.kind !== "Group") && (
              <button onClick={group}>
                <Group />
                Group
              </button>
            )}
            {list.some((a) => a.parentId || a.data.kind === "Group") && (
              <button onClick={ungroup}>
                <Ungroup />
                Ungroup
              </button>
            )}
          </div>
          {list.every((n) => n.data.kind === "Stroke") ? (
            <>
              <Field
                label="Pen colour"
                type="color"
                value={d.ink}
                update={(ink) => patchNode({ ink, border: ink })}
              />
              <Field
                label="Thickness"
                type="number"
                min={1}
                max={20}
                value={d.stroke}
                update={(v) => patchNode({ stroke: +v })}
              />
              <p>
                Describe the sketch above to include its meaning in the AI
                brief.
              </p>
            </>
          ) : list.some((n) => n.data.kind === "Stroke") ? null : (
            <>
              <Field
                label="Icon"
                value={d.icon}
                options={["", ...Object.keys(icons)]}
                update={(icon) => patchNode({ icon })}
              />
              {(["fill", "border", "ink", "accent"] as const).map((k, i) => (
                <Field
                  key={k}
                  label={
                    ["Background", "Border", "Text colour", "Icon colour"][i]
                  }
                  type="color"
                  value={d[k]}
                  update={(v) => patchNode({ [k]: v })}
                />
              ))}
              {(["width", "height"] as const).map((k) => (
                <Field
                  key={k}
                  label={k === "width" ? "Width" : "Height"}
                  type="number"
                  min={k === "width" ? 64 : 44}
                  value={n[k]}
                  update={(v) =>
                    patchNode(
                      {},
                      d.kind === "Circle"
                        ? { width: +v, height: +v }
                        : { [k]: +v },
                    )
                  }
                />
              ))}
              {(["stroke", "radius", "font"] as const).map((k, i) => (
                <Field
                  key={k}
                  label={["Border width", "Radius", "Text size"][i]}
                  type="number"
                  min={i === 2 ? 6 : 0}
                  max={[20, 5000, 200][i]}
                  value={d[k]}
                  update={(v) => patchNode({ [k]: +v })}
                />
              ))}
              <Field
                label="Alignment"
                value={d.align}
                options={["left", "center", "right"]}
                update={(v) => patchNode({ align: v as typeof d.align })}
              />
            </>
          )}{" "}
        </>
      ) : (
        e && (
          <>
            <Field
              label="Label"
              value={e.label}
              update={(label) => patchEdge({ label })}
            />
            {p.edges.filter((e) => e.selected).length === 1 && (
              <Metadata
                kind="Relationship"
                spec={e.spec}
                update={(spec) => patchEdge({ spec })}
              />
            )}
            <p>
              Drag the line to move it or adjust its bend. Drag near an end to
              reconnect.
            </p>
            {e.bend && (
              <button
                className="menuitem"
                onClick={() => patchEdge({ bend: undefined })}
              >
                Reset route
              </button>
            )}
            {(["route", "direction", "pattern"] as const).map((k, i) => (
              <Field
                key={k}
                label={["Path", "Arrows", "Line"][i]}
                value={e[k]}
                options={
                  [
                    ["Corner", "Straight", "Curve"],
                    ["Forward", "Both", "None"],
                    ["Solid", "Dashed", "Dotted"],
                  ][i]
                }
                update={(v) =>
                  patchEdge({
                    [k]: v,
                    ...(k === "route" ? { bend: undefined } : {}),
                  })
                }
              />
            ))}
            <Field
              label="Colour"
              value={e.color}
              type="color"
              update={(color) => patchEdge({ color })}
            />
            <Field
              label="Thickness"
              value={e.width}
              type="number"
              min={0.5}
              max={20}
              update={(v) => patchEdge({ width: +v })}
            />
          </>
        )
      )}
      <div className="row actions">
        {n && (
          <>
            <B title="Duplicate" onClick={() => paste(true)}>
              <Copy />
            </B>
            <B
              title={locked ? "Unlock" : "Lock"}
              onClick={() => patchNode({}, { draggable: locked })}
            >
              {locked ? <Unlock /> : <Lock />}
            </B>
            <B
              title="Bring to front"
              onClick={() => patchNode({}, { zIndex: Math.max(...order) + 1 })}
            >
              <ArrowUpToLine />
            </B>
            <B
              title="Send to back"
              onClick={() => patchNode({}, { zIndex: Math.min(...order) - 1 })}
            >
              <ArrowDownToLine />
            </B>
          </>
        )}
        <B title="Delete" onClick={remove}>
          <Trash2 />
        </B>
      </div>
    </Panel>
  );
}

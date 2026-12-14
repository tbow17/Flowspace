import { Drawing } from "./Drawing";
import { darkPaper } from "./ink";
import { canvasPadding } from "./UI";
import { fitContent } from "./layout";
import { Files } from "./Files";
import { Menus } from "./Menus";
import { useLibrary } from "./storage";
import { useKeys } from "./shortcuts";
import {
  ReactFlow,
  Background,
  BackgroundVariant,
  MiniMap,
  ConnectionMode,
  applyNodeChanges,
  applyEdgeChanges,
  useReactFlow,
  SelectionMode,
  type XYPosition,
} from "@xyflow/react";
import { useState, useRef } from "react";
import { change, useBoard, get, set, checkpoint, select } from "./store";
import { block, type Block, type Link } from "./model";
import { Tools, Header } from "./Tools";
import { Inspector } from "./Inspector";
import { Element, WireView } from "./Elements";
import { connect } from "./connect";
import { remove, copy, paste, group } from "./actions";
const nodeTypes = { block: Element },
  edgeTypes = { wire: WireView };
export function Board() {
  useKeys();
  const status = useLibrary((s) => s.status);
  const { p, tool, mini, dark, menu, message } = useBoard(),
    flow = useReactFlow<Block, Link>();
  const [line, lineTo] = useState<XYPosition[]>(),
    [context, contextAt] = useState<XYPosition>(),
    [guides, guide] = useState<Partial<XYPosition>>({});
  const dragging = useRef(false),
    initialFit = useRef({ id: p.id, fit: !p.view && !!p.nodes.length });
  if (initialFit.current.id !== p.id)
    initialFit.current = { id: p.id, fit: !p.view && !!p.nodes.length };
  const pan = tool === "Pan",
    arrow = tool === "Connect",
    draw = !pan && tool !== "Select" && tool !== "Stroke";
  const screen = (e: { clientX: number; clientY: number }) => ({
    x: e.clientX,
    y: e.clientY,
  });
  const point = (pt: XYPosition) =>
    flow.screenToFlowPosition(pt, { snapToGrid: p.snap });
  function place(pos: XYPosition) {
    if (!draw || tool === "Connect") return;
    const n = block(tool, point(pos));
    n.position.x -= n.width / 2;
    n.position.y -= n.height / 2;
    if (p.snap)
      for (const key of ["x", "y"] as const)
        n.position[key] = Math.round(n.position[key] / p.spacing) * p.spacing;
    n.selected = true;
    const { nodes, edges } = get().p;
    change({
      nodes: [
        ...nodes.map((a) => (a.selected ? { ...a, selected: false } : a)),
        n,
      ],
      edges: edges.map((a) => ({ ...a, selected: false })),
    });
    set({
      tool: "Select",
      panel: true,
      edit: tool === "Text" || tool === "Note" ? n.id : "",
    });
  }
  function open(e: React.MouseEvent | MouseEvent, id?: string) {
    e.preventDefault();
    if (id && ![...p.nodes, ...p.edges].find((n) => n.id === id)?.selected)
      select([id]);
    contextAt({
      x: Math.min(innerWidth - 165, e.clientX),
      y: Math.min(innerHeight - 245, e.clientY),
    });
    set({ menu: "Context" });
  }
  return (
    <main
      className={dark ? "dark" : ""}
      onPointerDownCapture={(e) => {
        if (!(e.target as HTMLElement).closest(".panel,button,header"))
          set({ menu: "" });
      }}
    >
      <Header
        status={status}
        load={() => document.getElementById("import")?.click()}
      />
      <div
        className={"canvas " + (darkPaper(p.paper, dark) ? "nightPaper" : "")}
        style={
          p.paper ? ({ "--canvas": p.paper } as React.CSSProperties) : undefined
        }
      >
        <ReactFlow<Block, Link>
          key={p.id}
          nodes={p.nodes}
          edges={p.edges}
          nodeTypes={nodeTypes}
          edgeTypes={edgeTypes}
          onMoveEnd={(_, view) => set({ p: { ...get().p, view } })}
          defaultViewport={p.view}
          fitView={initialFit.current.fit}
          fitViewOptions={{ padding: canvasPadding(mini), maxZoom: 1 }}
          minZoom={0.05}
          maxZoom={4}
          colorMode={dark ? "dark" : "light"}
          proOptions={{ hideAttribution: true }}
          snapToGrid={p.snap}
          snapGrid={[p.spacing, p.spacing]}
          connectionMode={ConnectionMode.Loose}
          panOnDrag={pan ? true : [1, 2]}
          selectionOnDrag={!pan}
          selectionMode={SelectionMode.Partial}
          multiSelectionKeyCode={["Meta", "Control", "Shift"]}
          deleteKeyCode={null}
          zoomOnDoubleClick={false}
          nodesDraggable={!pan}
          elementsSelectable={!pan}
          onPaneClick={() => {
            set({ menu: "", edit: "" });
            select([]);
          }}
          onPaneContextMenu={(e) => open(e)}
          onNodeContextMenu={(e, n) => open(e, n.id)}
          onSelectionContextMenu={(e) => open(e)}
          onEdgeContextMenu={(e, n) => open(e, n.id)}
          onNodeClick={() => set({ panel: true, menu: "" })}
          onEdgeClick={() => set({ panel: true, menu: "" })}
          onNodeDoubleClick={(_, n) => {
            if (n.data.kind !== "Point" && n.data.kind !== "Stroke")
              set({ edit: n.id });
          }}
          onNodesChange={(changes) => {
            const moving = changes.some(
              (c) =>
                c.type === "position" ||
                (c.type === "dimensions" && c.resizing !== undefined),
            );
            if (moving && !dragging.current) {
              checkpoint();
              dragging.current = true;
            }
            if (
              changes.some(
                (c) =>
                  (c.type === "position" && !c.dragging) ||
                  (c.type === "dimensions" && c.resizing === false),
              )
            )
              dragging.current = false;
            const resized = new Set(
              changes.flatMap((c) =>
                c.type === "dimensions" && c.resizing === false ? [c.id] : [],
              ),
            );
            const next = applyNodeChanges(changes, get().p.nodes);
            change(
              {
                nodes: resized.size
                  ? next.map((n) => (resized.has(n.id) ? fitContent(n) : n))
                  : next,
              },
              false,
              moving,
            );
          }}
          onEdgesChange={(changes) =>
            change(
              { edges: applyEdgeChanges(changes, get().p.edges) },
              false,
              false,
            )
          }
          onNodeDrag={(_, n) => {
            const coords: Partial<XYPosition> = {};
            if (!n.parentId)
              for (const other of p.nodes) {
                if (other.selected || other.parentId || other.id === n.id)
                  continue;
                for (const k of ["x", "y"] as const)
                  if (Math.abs(n.position[k] - other.position[k]) < 4)
                    coords[k] = flow.flowToScreenPosition(other.position)[k];
              }
            guide(coords);
          }}
          onNodeDragStop={() => {
            guide({});
            dragging.current = false;
          }}
          onConnect={(c) => connect({ x: 0, y: 0 }, { x: 0, y: 0 }, c)}
          reconnectRadius={7}
          onReconnect={(e, c) =>
            connect({ x: 0, y: 0 }, { x: 0, y: 0 }, c, e.id)
          }
        >
          {p.grid !== "Plain" && (
            <Background
              gap={p.spacing}
              size={1.4}
              color={darkPaper(p.paper, dark) ? "#404655" : "#cfd5df"}
              variant={
                p.grid === "Dots"
                  ? BackgroundVariant.Dots
                  : BackgroundVariant.Lines
              }
            />
          )}
          {mini && (
            <MiniMap
              pannable
              zoomable
              nodeColor={(n) => String(n.data.border)}
              nodeBorderRadius={5}
              maskColor={dark ? "#25293f99" : "#e2e7ef99"}
              className="surface"
            />
          )}
        </ReactFlow>
        {tool === "Stroke" && <Drawing key={p.id} />}
        {draw && (
          <div
            className="draw"
            onPointerDown={(e) => {
              if (arrow) {
                e.currentTarget.setPointerCapture(e.pointerId);
                lineTo([screen(e), screen(e)]);
              }
            }}
            onPointerMove={(e) => {
              if (line) lineTo([line[0], screen(e)]);
            }}
            onPointerUp={(e) => {
              if (arrow && line) {
                const end = screen(e);
                if (Math.hypot(end.x - line[0].x, end.y - line[0].y) > 6)
                  connect(point(line[0]), point(end));
                lineTo(undefined);
              } else place(screen(e));
            }}
          >
            {line && (
              <svg className="fixed inset-0 size-full">
                <line
                  x1={line[0].x}
                  y1={line[0].y}
                  x2={line[1].x}
                  y2={line[1].y}
                  stroke="#395df6"
                  strokeWidth={2}
                />
              </svg>
            )}
          </div>
        )}
        {guides.x !== undefined && (
          <div className="guide h-full w-px" style={{ left: guides.x }} />
        )}
        {guides.y !== undefined && (
          <div className="guide w-full h-px" style={{ top: guides.y }} />
        )}
        <Tools />
        <Inspector />
        <Menus />
        <Files />
        {menu === "Context" && context && (
          <section
            className="panel context surface"
            style={{ left: context.x, top: context.y }}
          >
            {Object.entries({
              Properties: () => set({ panel: true }),
              Copy: copy,
              Paste: () => paste(),
              Duplicate: () => paste(true),
              Group: group,
              Delete: remove,
            }).map(([name, fn]) => (
              <button
                key={name}
                onClick={() => {
                  fn();
                  set({ menu: "" });
                }}
              >
                {name}
              </button>
            ))}
          </section>
        )}
        {(draw || message) && (
          <div className="surface hint" role="status">
            {message ||
              (arrow
                ? "Drag between nodes or anywhere on the canvas"
                : "Click to place · " + tool)}
          </div>
        )}
      </div>
    </main>
  );
}

import { History, Network, FileJson } from "lucide-react";
import { home } from "./workspace";
import { PanelsTopLeft } from "lucide-react";
import {
  Pencil,
  Share2,
  MousePointer2,
  Hand,
  SquarePlus,
  Shapes,
  MoveUpRight,
  Type,
  StickyNote,
  Group,
  Minus,
  Plus,
  Maximize,
  Map,
  Grid3x3,
  Keyboard,
  ChevronDown,
  Undo2,
  Redo2,
  Search,
  Settings,
  Upload,
  Download,
  CloudCheck,
  FolderOpen,
  Square,
  RectangleHorizontal,
  Circle,
  Diamond,
  Database,
  Cylinder,
  Pill,
  Slash,
} from "lucide-react";
import { useReactFlow, useViewport } from "@xyflow/react";
import { set, useBoard, travel, type Tool, change } from "./store";
import { B, Panel, toggle, Field, canvasPadding } from "./UI";
import { kinds } from "./model";
import { group } from "./actions";
export function Header({ status, load }: { status: string; load: () => void }) {
  const { p, past, future } = useBoard();
  return (
    <header className="row">
      <button
        className="brand row"
        title="Dashboard"
        aria-label="Flowspace dashboard"
        onClick={home}
      >
        <img width="32" height="32" src="./mark.svg" alt="" />
        <span>Flowspace</span>
      </button>
      <span className="slash">
        <Slash />
      </span>
      <div className="row project">
        <B title="Projects" onClick={() => toggle("Projects")}>
          <FolderOpen />
        </B>
        <input
          aria-label="Project name"
          value={p.name}
          style={{ width: Math.max(50, p.name.length * 8.2 + 10) }}
          onChange={(e) => change({ name: e.target.value }, false)}
          onBlur={() => {
            if (!p.name.trim()) change({ name: "Untitled project" }, false);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") e.currentTarget.blur();
          }}
        />
        <B title="Browse projects" onClick={() => toggle("Projects")}>
          <ChevronDown size={15} />
        </B>
      </div>
      <span className="divider" />
      <B
        title="Diagrams"
        aria-label={"Diagrams · " + p.diagramName}
        className="diagramButton"
        onClick={() => toggle("Diagrams")}
      >
        <PanelsTopLeft />
        <span>{p.diagramName}</span>
      </B>
      <B title="Undo" disabled={!past.length} onClick={() => travel()}>
        <Undo2 />
      </B>
      <B title="Redo" disabled={!future.length} onClick={() => travel(true)}>
        <Redo2 />
      </B>
      <div className="save row" role="status">
        {status === "Saved" && <CloudCheck />}
        {status}
      </div>
      <div className="grow" />
      <B title="Version history" onClick={() => toggle("History")}>
        <History />
      </B>
      <B title="System analysis" onClick={() => toggle("Analysis")}>
        <Network />
      </B>
      <B title="AI context" onClick={() => toggle("Compiler")}>
        <FileJson />
      </B>
      <B title="Search nodes" onClick={() => toggle("Search")}>
        <Search />
      </B>
      <B title="Settings" onClick={() => toggle("Settings")}>
        <Settings />
      </B>
      <span className="divider" />
      <B title="Import" onClick={load}>
        <Upload />
        <span>Import</span>
      </B>
      <B title="Share" onClick={() => toggle("Share")}>
        <Share2 />
        <span>Share</span>
      </B>
      <B title="Export" className="primary" onClick={() => toggle("Export")}>
        <Download />
        <span>Export</span>
        <ChevronDown size={14} />
      </B>
    </header>
  );
}
export function Tools() {
  const { tool, p, mini, menu } = useBoard(),
    flow = useReactFlow(),
    { zoom } = useViewport();
  const tools = [
    MousePointer2,
    Hand,
    SquarePlus,
    Shapes,
    MoveUpRight,
    Type,
    StickyNote,
    Group,
    Pencil,
  ];
  const names: Tool[] = [
    "Select",
    "Pan",
    "Rounded",
    "Rectangle",
    "Connect",
    "Text",
    "Note",
    "Group",
    "Stroke",
  ];
  const active =
    menu === "Shapes" ? 3 : names.includes(tool) ? names.indexOf(tool) : 3;
  function act(i: number) {
    if (i === 3) return toggle("Shapes");
    if (i === 7 && p.nodes.some((n) => n.selected && n.data.kind !== "Group")) {
      group();
      return;
    }
    set({ tool: names[i], menu: "" });
  }
  return (
    <>
      <nav className="surface tools" aria-label="Drawing tools">
        {tools.map((Icon, i) => (
          <B
            key={i}
            title={
              [
                "Select (V)",
                "Pan (H)",
                "Add node (N)",
                "Shapes",
                "Connect (A)",
                "Text (T)",
                "Sticky note (S)",
                "Group (G)",
                "Draw (P)",
              ][i]
            }
            aria-pressed={active === i}
            onClick={() => act(i)}
          >
            <Icon fill={i === 0 ? "currentColor" : "none"} />
            {i === 3 && <i />}
          </B>
        ))}
      </nav>
      {menu === "Shapes" && (
        <Panel title="Shapes" className="shapes">
          {kinds.slice(0, 8).map((k, i) => {
            const Icon = [
              Square,
              RectangleHorizontal,
              Circle,
              Circle,
              Diamond,
              Database,
              Cylinder,
              Pill,
            ][i];
            return (
              <button key={k} onClick={() => set({ tool: k, menu: "" })}>
                <Icon />
                {k}
              </button>
            );
          })}
        </Panel>
      )}
      <div className="bottomBar row">
        <div className="surface row">
          <B title="Zoom out" onClick={() => flow.zoomOut()}>
            <Minus />
          </B>
          <B
            title="Reset zoom"
            aria-label={Math.round(zoom * 100) + "% · Reset zoom"}
            className="percent"
            onClick={() => flow.zoomTo(1)}
          >
            {Math.round(zoom * 100)}%
          </B>
          <B title="Zoom in" onClick={() => flow.zoomIn()}>
            <Plus />
          </B>
          <span className="divider" />
          <B
            title="Fit all"
            onClick={() =>
              flow.fitView({ padding: canvasPadding(mini), maxZoom: 1.5 })
            }
          >
            <Maximize />
          </B>
        </div>
        <div className="surface row">
          <B title="Grid settings" onClick={() => toggle("Grid")}>
            <Grid3x3 />
          </B>
          <B
            title="Minimap"
            aria-pressed={mini}
            onClick={() => set({ mini: !mini })}
          >
            <Map />
          </B>
        </div>
      </div>
      <B
        className="surface keys"
        title="Keyboard shortcuts"
        onClick={() => toggle("Keyboard")}
      >
        <Keyboard />
      </B>
      {menu === "Grid" && (
        <Panel title="Canvas background" className="gridpanel">
          <div className="row paperChoices">
            {Object.entries({
              White: "#ffffff",
              Cream: "#fff7e5",
              Mint: "#e8f8ef",
              Blue: "#e6efff",
              Slate: "#1d2536",
            }).map(([name, c]) => (
              <B
                key={c}
                title={name}
                aria-pressed={p.paper === c}
                style={{ background: c }}
                onClick={() => change({ paper: c }, false)}
              />
            ))}
            <input
              title="Canvas colour"
              aria-label="Canvas colour"
              type="color"
              value={p.paper ?? "#fbfcfe"}
              onChange={(e) => change({ paper: e.target.value }, false)}
            />
          </div>
          <button
            className="menuitem"
            onClick={() => change({ paper: undefined }, false)}
          >
            Use theme background
          </button>
          <Field
            label="Background"
            options={["Dots", "Lines", "Plain"]}
            value={p.grid}
            update={(v) => change({ grid: v as typeof p.grid }, false)}
          />
          <Field
            label="Spacing"
            value={p.spacing}
            min={5}
            max={150}
            type="number"
            update={(v) => change({ spacing: +v }, false)}
          />
          <label>
            <input
              type="checkbox"
              checked={p.snap}
              onChange={() => change({ snap: !p.snap }, false)}
            />{" "}
            Snap to grid
          </label>
        </Panel>
      )}
    </>
  );
}

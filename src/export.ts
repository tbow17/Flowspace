import { darkPaper } from "./ink";
import { clean, type Project } from "./model";
import { bounds, world } from "./actions";
import inter from "@fontsource-variable/inter/files/inter-latin-wght-normal.woff2?url";
import caveat from "@fontsource-variable/caveat/files/caveat-latin-wght-normal.woff2?url";
function plain(text: string) {
  return text
    .replace(/[\\`*_{}[\]()<>#+.!|~-]/g, "\\$&")
    .replace(/\r?\n/g, " ");
}
export function markdown(p: Project) {
  const names = new Map(
    p.nodes.map((n, i) => [
      n.id,
      n.data.kind === "Point"
        ? "Free endpoint " + (i + 1)
        : plain(n.data.title) || n.data.kind,
    ]),
  );
  const lines = [
    "# " + plain(p.name),
    "",
    plain(p.description),
    "",
    "## Groups",
    "",
  ];
  for (const n of p.nodes.filter((n) => n.data.kind === "Group"))
    lines.push("- " + names.get(n.id) + " — " + plain(n.data.description));
  lines.push("", "## Nodes", "");
  for (const n of p.nodes.filter(
    (n) => !["Group", "Point"].includes(n.data.kind),
  ))
    lines.push(
      "- **" +
        names.get(n.id) +
        "**" +
        (n.parentId ? " (in " + names.get(n.parentId) + ")" : "") +
        (n.data.description ? " — " + plain(n.data.description) : ""),
    );
  lines.push("", "## Connections", "");
  for (const e of p.edges)
    lines.push(
      "- " +
        names.get(e.source) +
        { Both: " ↔ ", None: " — ", Forward: " → " }[e.data.direction] +
        names.get(e.target) +
        (e.data.label ? " (" + plain(e.data.label) + ")" : ""),
    );
  return lines.join("\n");
}
const ns = "http://www.w3.org/2000/svg";
async function dataURL(blob: Blob) {
  return new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = reject;
    r.readAsDataURL(blob);
  });
}
async function vector(p: Project, grid: boolean) {
  if (!p.nodes.length) throw Error("Empty graph");
  const root = document.createElementNS(ns, "svg");
  const b = bounds(p.nodes),
    margin = 50;
  let left = b.x - margin,
    top = b.y - margin,
    right = b.x + b.width + margin,
    bottom = b.y + b.height + margin;
  const fonts = document.createElementNS(ns, "style");
  for (const [name, url] of [
    ["Inter", inter],
    ["Caveat", caveat],
  ]) {
    const res = await fetch(url);
    if (!res.ok) throw Error("Font missing");
    fonts.textContent +=
      "@font-face{font-family:" +
      name +
      ";src:url(" +
      (await dataURL(await res.blob())) +
      ");font-weight:100 900}";
  }
  root.append(fonts);
  const layers = [...p.nodes].sort((a, b) => (a.zIndex ?? 0) - (b.zIndex ?? 0));
  function add(n: Project["nodes"][number]) {
    const src = document.querySelector<SVGSVGElement>(
      '.react-flow__node[data-id="' + n.id + '"] svg.art',
    );
    if (!src) throw Error("Node unavailable");
    const svg = src.cloneNode(true) as SVGSVGElement,
      { x, y } = world(n, p.nodes);
    if (n.data.kind === "Text" && darkPaper(p.paper))
      svg.querySelector('g[fill="#192338"]')?.setAttribute("fill", "#f2f4fc");
    if (n.data.kind === "Group" && darkPaper(p.paper)) {
      svg.querySelector('g[fill="#192338"]')?.setAttribute("fill", "#ffffff");
      svg.querySelector("rect")?.setAttribute("fill-opacity", "0.17");
    }
    svg.setAttribute("x", String(x));
    svg.setAttribute("y", String(y));
    if (n.data.kind === "Note")
      svg.setAttribute(
        "transform",
        `rotate(-4 ${x + n.width / 2} ${y + n.height / 2})`,
      );
    root.append(svg);
  }
  for (const n of layers) if (n.data.kind === "Group") add(n);
  for (const edge of p.edges) {
    const src = document.querySelector<SVGGElement>(
      '.react-flow__edge[data-id="' + edge.id + '"] .wireArt',
    );
    if (!src) throw Error("Connection unavailable");
    const box = src.getBBox();
    left = Math.min(left, box.x - margin);
    top = Math.min(top, box.y - margin);
    right = Math.max(right, box.x + box.width + margin);
    bottom = Math.max(bottom, box.y + box.height + margin);
    const g = src.cloneNode(true) as SVGGElement;
    g.querySelectorAll(".react-flow__edge-interaction,.wireGrip").forEach(
      (el) => el.remove(),
    );
    g.querySelector<SVGPathElement>(".react-flow__edge-path")!.style.stroke =
      edge.data.color;
    g.querySelectorAll("marker path,text").forEach((el) =>
      el.setAttribute("fill", edge.data.color),
    );
    g.querySelector("rect")?.setAttribute("stroke", edge.data.color);
    root.append(g);
  }
  for (const n of layers) if (!["Group", "Point"].includes(n.data.kind)) add(n);
  const width = Math.ceil(right - left),
    height = Math.ceil(bottom - top);
  root.setAttribute("viewBox", [left, top, width, height].join(" "));
  root.setAttribute("width", String(width));
  root.setAttribute("height", String(height));
  const rect = document.createElementNS(ns, "rect");
  for (const [key, val] of Object.entries({
    x: left,
    y: top,
    width,
    height,
    fill: p.paper ?? "#ffffff",
  }))
    rect.setAttribute(key, String(val));
  root.prepend(rect);
  if (grid && p.grid !== "Plain") {
    const pattern = document.createElementNS(ns, "pattern"),
      s = String(p.spacing);
    pattern.setAttribute("width", s);
    pattern.setAttribute("height", s);
    pattern.setAttribute("id", "paper");
    pattern.setAttribute("patternUnits", "userSpaceOnUse");
    const dot = p.grid === "Dots",
      mark = document.createElementNS(ns, dot ? "circle" : "path");
    for (const [key, val] of Object.entries(
      dot
        ? {
            cx: "1",
            cy: "1",
            r: ".85",
            fill: darkPaper(p.paper) ? "#404655" : "#cad1dc",
          }
        : {
            d: "M0 " + s + "V0H" + s,
            stroke: darkPaper(p.paper) ? "#404655" : "#dfe3eb",
            fill: "none",
          },
    ))
      mark.setAttribute(key, val);
    pattern.append(mark);
    root.prepend(pattern);
    const overlay = rect.cloneNode() as SVGRectElement;
    overlay.setAttribute("fill", "url(#paper)");
    rect.after(overlay);
  }
  const blob = new Blob([new XMLSerializer().serializeToString(root)], {
    type: "image/svg+xml",
  });
  return { blob, width, height };
}
export async function raster(p: Project, grid: boolean) {
  const { blob, width, height } = await vector(p, grid),
    img = new Image();
  img.src = await dataURL(blob);
  await img.decode();
  const canvas = document.createElement("canvas");
  const scale = Math.min(
    2,
    12000 / Math.max(width, height),
    Math.sqrt(42000000 / (width * height)),
  );
  canvas.width = width * scale;
  canvas.height = height * scale;
  canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(Error("Canvas limit")))),
  );
}
export async function download(
  project: Project,
  format: string,
  grid: boolean,
) {
  const p = clean(project);
  const blob =
    format === "json"
      ? new Blob([JSON.stringify(p, null, 2)], { type: "application/json" })
      : format === "md"
        ? new Blob([markdown(p)], { type: "text/markdown" })
        : format === "svg"
          ? (await vector(p, grid)).blob
          : await raster(p, grid);
  saveFile(
    blob,
    (p.name.replace(/[^\p{L}\p{N} -]/gu, "_") || "Flowspace") + "." + format,
  );
}
export async function makePreview(p: Project) {
  return dataURL((await vector(clean(p), true)).blob);
}
export function saveFile(blob: Blob, name: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}

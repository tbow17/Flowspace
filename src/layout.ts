import type { Block, Data } from "./model";
let pen: CanvasRenderingContext2D | null;
function wrap(text: string, width: number, font: string) {
  if (!pen) pen = document.createElement("canvas").getContext("2d");
  if (!pen) return [text];
  pen.font = font;
  const lines: string[] = [];
  for (const row of text.split("\n")) {
    let current = "";
    for (const word of row.split(" ")) {
      const next = current ? current + " " + word : word;
      if (pen.measureText(next).width <= width) {
        current = next;
        continue;
      }
      if (current) lines.push(current);
      current = "";
      for (const char of word) {
        if (pen.measureText(current + char).width > width && current) {
          lines.push(current);
          current = "";
        }
        current += char;
      }
    }
    lines.push(current);
  }
  return lines;
}

export function layout(d: Data, w: number, h: number) {
  const { kind: k, align } = d,
    note = k === "Note",
    diamond = k === "Diamond",
    db = k === "Database";
  const Icon = !!d.icon;
  const family = note ? "Caveat, cursive" : "Inter, Arial, sans-serif",
    pad = diamond
      ? w * 0.2
      : ["Circle", "Ellipse", "Start/end"].includes(k)
        ? w * 0.155
        : k === "Input/output"
          ? 26
          : 16;
  const max = Math.max(1, w - 2 * pad),
    x = align === "left" ? pad : align === "right" ? w - pad : w / 2;
  const fraction = diamond ? 0.5 : k === "Circle" || k === "Ellipse" ? 0.7 : 1,
    extra = db ? 48 : 20,
    limit = h * fraction - extra;
  let size = d.font,
    lines: string[],
    body: string[],
    small: number,
    total: number,
    badge: number;
  do {
    small = Math.max(8, size * 0.81);
    badge = Icon ? Math.min(size * 2.35, 42) : 0;
    lines = wrap(d.title, max, `650 ${size}px ${family}`);
    body = d.description
      ? wrap(d.description, max, `400 ${small}px ${family}`)
      : [];
    total =
      lines.length * size * 1.28 +
      body.length * small * 1.34 +
      (body.length ? 4 : 0) +
      (Icon ? badge + 10 : 0);
    if (total <= limit || size <= 11) break;
    size = Math.max(11, Math.floor(size * 0.9));
  } while (true);

  return {
    size,
    lines,
    body,
    small,
    total,
    badge,
    pad,
    x,
    family,
    required: Math.ceil((total + extra) / fraction),
  };
}
export function fitContent(n: Block): Block {
  if (n.data.kind === "Point" || n.data.kind === "Stroke") return n;
  const required = layout(n.data, n.width, Infinity).required;
  if (required <= n.height) return n;
  if (n.data.kind === "Circle") {
    let low = n.width,
      high = required;
    while (high - low > 1) {
      const mid = Math.ceil((low + high) / 2);
      if (layout(n.data, mid, Infinity).required > mid) low = mid;
      else high = mid;
    }
    return { ...n, height: high, width: high };
  }
  return { ...n, height: required };
}

import { test, expect, type Page, type Locator } from "@playwright/test";
import { readFile } from "node:fs/promises";
import AxeBuilder from "@axe-core/playwright";
import { blank, block, link } from "../src/model";
const button = (p: Page, name: string) =>
  p.getByRole("button", { name, exact: true });
const nodes = (p: Page) => p.locator(".react-flow__node");
const edges = (p: Page) => p.locator(".react-flow__edge");
const box = async (el: Locator) => (await el.boundingBox())!;
async function drag(p: Page, x: number, y: number, a: number, b: number) {
  const m = p.mouse;
  await m.move(x, y);
  await m.down();
  await m.move(a, b, { steps: 14 });
  await m.up();
}
async function fresh(p: Page) {
  await button(p, "Projects").click();
  await button(p, "New project").click();
  await expect(nodes(p)).toHaveCount(0);
}
async function file(p: Page, format: string) {
  await button(p, "Export").click();
  const [d] = await Promise.all([
    p.waitForEvent("download"),
    p.getByText(format + " ·", { exact: false }).click(),
  ]);
  return readFile(await d.path());
}
async function upload(p: Page, buffer: Buffer) {
  await p.locator("#import").setInputFiles({
    name: "board.json",
    mimeType: "application/json",
    buffer,
  });
}
test.beforeEach(async ({ page: p }) => {
  await p.goto("/#editor");
  await expect(nodes(p)).toHaveCount(8);
  await expect(edges(p)).toHaveCount(6);
});
test("first placement, inline editing, styling, resize, movement, attached wire and history", async ({
  page: p,
}) => {
  await fresh(p);
  await button(p, "Add node (N)").click();
  await p.mouse.click(350, 330);
  const first = nodes(p).first();
  await expect(first).toBeVisible();
  expect((await box(first)).x).toBeCloseTo(256, 0);
  await p.mouse.dblclick(350, 330);
  const title = p.getByLabel("Edit title");
  await title.fill("Start here");
  await title.press("Enter");
  await expect(first).toContainText("Start here");
  await p.getByLabel("Background", { exact: true }).fill("#aa88cc");
  await expect(first.locator(".art>rect")).toHaveAttribute("fill", "#aa88cc");
  const corner = await box(
    first.locator(".react-flow__resize-control.bottom.right.handle"),
  );
  await drag(p, corner.x + 3, corner.y + 3, corner.x + 45, corner.y + 28);
  expect((await box(first)).width).toBeGreaterThan(210);
  await p.keyboard.press("r");
  await p.mouse.click(820, 330);
  await expect(nodes(p)).toHaveCount(2);
  const h = await box(first.locator("[data-handleid=right]")),
    j = await box(nodes(p).last().locator("[data-handleid=left]"));
  await drag(p, h.x + 5, h.y + 5, j.x + 5, j.y + 5);
  await expect(edges(p)).toHaveCount(1);
  const path = edges(p).locator(".react-flow__edge-path"),
    old = await path.getAttribute("d");
  await drag(p, 350, 330, 430, 440);
  await expect(path).not.toHaveAttribute("d", old!);
  await expect(edges(p)).toHaveCount(1);
  await p.keyboard.press("Control+a");
  await p.keyboard.press("Control+c");
  await p.keyboard.press("Control+v");
  await expect(nodes(p)).toHaveCount(4);
  await expect(edges(p)).toHaveCount(2);
  await p.keyboard.press("Backspace");
  await expect(edges(p)).toHaveCount(1);
  await p.keyboard.press("Control+z");
  await expect(edges(p)).toHaveCount(2);
  await p.keyboard.press("Control+Shift+z");
  await expect(nodes(p)).toHaveCount(2);
});
test("marquee, multi-move, group, move container, ungroup and project restore", async ({
  page: p,
}) => {
  await fresh(p);
  for (const x of [350, 700]) {
    await p.keyboard.press("n");
    await p.mouse.click(x, 400);
  }
  await drag(p, 150, 200, 900, 560);
  await expect(p.locator(".react-flow__node.selected")).toHaveCount(2);
  await drag(p, 350, 400, 420, 460);
  expect((await box(nodes(p).last())).x).toBeGreaterThan(650);
  await p.keyboard.press("Control+g");
  await expect(nodes(p)).toHaveCount(3);
  const g = await box(nodes(p).first()),
    before = await box(nodes(p).last());
  await drag(p, g.x + 55, g.y + 19, g.x + 96, g.y + 84);
  expect((await box(nodes(p).last())).y).toBeGreaterThan(before.y + 40);
  await p.keyboard.press("Control+Shift+g");
  await expect(nodes(p)).toHaveCount(2);
  await p.getByLabel("Project name").fill("Project A");
  await button(p, "Zoom out").click();
  await p.waitForTimeout(700);
  await p.reload();
  await expect(nodes(p)).toHaveCount(2);
  await expect(p.getByTitle("Reset zoom")).toHaveText("83%");
  await button(p, "Projects").click();
  await p.getByText("Order fulfilment", { exact: false }).first().click();
  await expect(nodes(p)).toHaveCount(8);
  await button(p, "Projects").click();
  await p.getByText("Project A", { exact: false }).first().click();
  await expect(nodes(p)).toHaveCount(2);
});
test("free arrow, line, editable label and malformed backup", async ({
  page: p,
}) => {
  await fresh(p);
  await p.keyboard.press("a");
  await drag(p, 250, 250, 600, 300);
  await expect(edges(p)).toHaveCount(1);
  const path = edges(p).locator(".react-flow__edge-path");
  await expect(path).toHaveAttribute("marker-end", /arrow/);
  await p.getByLabel("Arrows", { exact: true }).selectOption("None");
  await p.getByLabel("Path", { exact: true }).selectOption("Straight");
  await p.getByLabel("Label", { exact: true }).fill("Return");
  await expect(path).not.toHaveAttribute("marker-end", /arrow/);
  await expect(edges(p)).toContainText("Return");
  await upload(p, Buffer.from('{"version":2}'));
  await expect(p.getByText(/Cannot import/)).toBeVisible();
  await expect(edges(p)).toHaveCount(1);
});
test("export and restore editable data, vector, bitmap and outline", async ({
  page: p,
}) => {
  const json = await file(p, "JSON"),
    original = JSON.parse(json.toString());
  await fresh(p);
  await upload(p, json);
  await expect(nodes(p)).toHaveCount(8);
  const restored = JSON.parse((await file(p, "JSON")).toString());
  for (const key of ["nodes", "edges", "name", "grid", "description"])
    expect(restored[key]).toEqual(original[key]);
  await nodes(p).first().dblclick();
  await p.getByLabel("Edit title").fill("Changed");
  await p.keyboard.press("Enter");
  const md = (await file(p, "Markdown")).toString();
  expect(md).toContain("Changed → Process payment");
  expect(md).toContain("→ Pack order (Yes)");
  await button(p, "Export").click();
  await p.getByLabel("Include grid in images").check();
  const [d] = await Promise.all([
    p.waitForEvent("download"),
    p.getByText(/SVG ·/).click(),
  ]);
  const svg = await readFile(await d.path(), "utf8");
  expect(svg).toContain("<pattern");
  expect(svg).toContain("Changed");
  expect(svg).not.toContain("react-flow__handle");
  const png = await file(p, "PNG");
  expect(png.readUInt32BE(16)).toBeGreaterThan(2000);
  expect(png.subarray(1, 4).toString()).toBe("PNG");
});
test("keyboard, find, theme, narrow layout and accessibility", async ({
  page: p,
  browserName,
}) => {
  await p.keyboard.press("Control+f");
  await p.getByLabel("Search by title").fill("Pack order");
  await p.keyboard.press("Enter");
  await expect(p.locator(".react-flow__node.selected")).toContainText(
    "Pack order",
  );
  await p.keyboard.press("Escape");
  await button(p, "Settings").click();
  await button(p, "Use dark mode").click();
  await p.waitForTimeout(550);
  await p.reload();
  await expect(p.locator("main")).toHaveClass("dark");
  if (browserName === "chromium") {
    const audit = await new AxeBuilder({ page: p }).analyze();
    expect(
      audit.violations.map((v) => [v.id, v.nodes[0].html.slice(0, 100)]),
    ).toEqual([]);
  }
  await button(p, "Settings").click();
  await button(p, "Use light mode").click();
  await expect(p.locator("main")).not.toHaveClass("dark");
  await p.setViewportSize({ width: 390, height: 844 });
  expect(
    await p.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
});
test("cached offline editing, reopen and export", async ({
  page: p,
  context,
}) => {
  await p.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await context.setOffline(true);
  await p.reload();
  await expect(nodes(p)).toHaveCount(8);
  await fresh(p);
  await p.keyboard.press("r");
  await p.mouse.click(350, 350);
  await p.waitForTimeout(550);
  await p.reload();
  await expect(nodes(p)).toHaveCount(1);
  expect((await file(p, "SVG")).toString()).toContain("New node");
});
test("300 nodes and 299 links", async ({ page: p, browserName }) => {
  const graph = blank("Performance");
  for (let i = 0; i < 300; i++) {
    const n = block(
      "Rounded",
      { x: (i % 20) * 240, y: Math.floor(i / 20) * 180 },
      { title: "Stage " + i },
    );
    if (i) graph.edges.push(link(graph.nodes[i - 1].id, n.id));
    graph.nodes.push(n);
  }
  const start = Date.now();
  await upload(p, Buffer.from(JSON.stringify(graph)));
  await expect(nodes(p)).toHaveCount(300, { timeout: 10000 });
  await expect(edges(p)).toHaveCount(299, { timeout: 10000 });
  await p.evaluate(
    () =>
      new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))),
  );
  console.log(browserName, "import ms", Date.now() - start);
});
test("another tab cannot overwrite a newer diagram", async ({
  page: p,
  context,
}) => {
  const other = await context.newPage();
  await other.goto("/#editor");
  await expect(nodes(other)).toHaveCount(8);
  await p.getByLabel("Project name").fill("Newer name");
  await p.waitForTimeout(600);
  await other.getByLabel("Project name").fill("Outdated draft");
  await expect(other.getByText("Unsaved", { exact: true })).toBeVisible();
  await other.close();
  await p.reload();
  await expect(p.getByLabel("Project name")).toHaveValue("Newer name");
});
test("long text grows the node and default text stays legible in dark mode", async ({
  page: p,
}) => {
  await fresh(p);
  await p.keyboard.press("t");
  await p.mouse.click(500, 270);
  await p
    .getByLabel("Edit title")
    .fill("A long but fully legible multi-line note. ".repeat(8));
  await p.keyboard.press("Enter");
  const art = p.locator(".art.Text");
  expect((await box(art)).height).toBeGreaterThan(200);
  const text = await box(art.locator("text").last()),
    frame = await box(art);
  expect(text.y + text.height).toBeLessThan(frame.y + frame.height);
  await button(p, "Settings").click();
  await button(p, "Use dark mode").click();
  await expect(art.locator("text").first()).toHaveCSS(
    "fill",
    "rgb(242, 244, 252)",
  );
});
test("reconnect a wire, add self-loop, delete an individual edge", async ({
  page: p,
}) => {
  const updater = await box(
    edges(p).first().locator(".react-flow__edgeupdater-target"),
  );
  const target = await box(nodes(p).nth(2).locator("[data-handleid=top]"));
  await drag(
    p,
    updater.x + updater.width / 2,
    updater.y + updater.height / 2,
    target.x + 5,
    target.y + 5,
  );
  const reconnected = JSON.parse((await file(p, "JSON")).toString());
  expect(reconnected.edges[0].target).toBe(reconnected.nodes[2].id);
  const n = nodes(p).first(),
    r = await box(n.locator("[data-handleid=right]")),
    t = await box(n.locator("[data-handleid=top]"));
  await drag(p, r.x + 5, r.y + 5, t.x + 5, t.y + 5);
  await expect(edges(p)).toHaveCount(7);
  await p.getByLabel("Arrows", { exact: true }).selectOption("Both");
  await expect(
    edges(p).last().locator(".react-flow__edge-path"),
  ).toHaveAttribute("marker-start", /arrow/);
  await button(p, "Delete").click();
  await expect(edges(p)).toHaveCount(6);
  await expect(nodes(p)).toHaveCount(8);
});
test("shape palette, lock, grid, project duplicate and confirmed deletion", async ({
  page: p,
}) => {
  await fresh(p);
  await button(p, "Shapes").click();
  await button(p, "Database").click();
  await p.mouse.click(390, 380);
  await expect(p.locator("svg.Database")).toBeVisible();
  await button(p, "Lock").click();
  const start = await box(nodes(p).first());
  await drag(p, 390, 380, 500, 410);
  expect((await box(nodes(p).first())).x).toBe(start.x);
  await button(p, "Grid settings").click();
  await p.getByLabel("Background", { exact: true }).selectOption("Lines");
  await p.getByLabel("Snap to grid").check();
  await button(p, "Projects").click();
  await button(p, "Duplicate Untitled project").click();
  await expect(p.getByLabel("Project name")).toHaveValue(
    "Untitled project copy",
  );
  const q = JSON.parse((await file(p, "JSON")).toString());
  expect(q.grid).toBe("Lines");
  expect(q.snap).toBe(true);
  expect(q.nodes[0].draggable).toBe(false);
  await button(p, "Projects").click();
  p.once("dialog", (d) => d.dismiss());
  await button(p, "Delete Untitled project copy").click();
  await expect(button(p, "Delete Untitled project copy")).toBeVisible();
  p.once("dialog", (d) => d.accept());
  await button(p, "Delete Untitled project copy").click();
  await expect(p.getByLabel("Project name")).toHaveValue("Untitled project");
  await p.reload();
  await button(p, "Projects").click();
  await expect(button(p, "Delete Untitled project copy")).toHaveCount(0);
});
test("deleting the last project leaves a writable blank board", async ({
  page: p,
}) => {
  await button(p, "Projects").click();
  p.on("dialog", (d) => d.accept());
  await button(p, "Delete Reading list").click();
  await expect(button(p, "Delete Reading list")).toHaveCount(0);
  await button(p, "Delete Order fulfilment").click();
  await expect(nodes(p)).toHaveCount(0);
  await p.keyboard.press("n");
  await p.mouse.click(400, 350);
  await expect(nodes(p)).toHaveCount(1);
  await p.waitForTimeout(600);
  await expect(p.getByText("Saved", { exact: true })).toBeVisible();
  await p.reload();
  await expect(nodes(p)).toHaveCount(1);
});
test("draw, undo, erase and reopen custom paper with a captioned sketch", async ({
  page: p,
}) => {
  await fresh(p);
  await button(p, "Grid settings").click();
  await button(p, "Cream").click();
  await p.keyboard.press("p");
  await button(p, "8 px").click();
  await drag(p, 250, 250, 580, 360);
  const art = p.locator("svg.Stroke");
  await expect(art).toHaveCount(1);
  await p.keyboard.press("Control+z");
  await expect(art).toHaveCount(0);
  await p.keyboard.press("Control+Shift+z");
  await expect(art).toHaveCount(1);
  await button(p, "Erase stroke").click();
  await p.mouse.click(415, 305);
  await expect(art).toHaveCount(0);
  await p.keyboard.press("Control+z");
  await button(p, "Finish drawing").click();
  await p.mouse.click(415, 305);
  await p.getByLabel("Description", { exact: true }).fill("Alternative route");
  await p.waitForTimeout(600);
  await p.reload();
  await expect(p.locator(".react-flow")).toHaveCSS(
    "background-color",
    "rgb(255, 247, 229)",
  );
  await expect(art.locator("path")).toHaveAttribute("stroke-width", "8");
  const svg = (await file(p, "SVG")).toString();
  expect(svg).toContain("art Stroke");
  expect(svg).toContain("#fff7e5");
  await button(p, "Share").click();
  await button(p, "AI agents").click();
  const [d] = await Promise.all([
    p.waitForEvent("download"),
    button(p, "Download AI brief").click(),
  ]);
  const md = await readFile(await d.path(), "utf8");
  expect(md).toContain("Alternative route");
  expect(md).toContain('"kind": "Stroke"');
});
test("one-file workspace opens offline and imports as a separate editable project", async ({
  page: p,
  context,
}) => {
  const original = JSON.parse((await file(p, "JSON")).toString());
  await button(p, "Share").click();
  const [d] = await Promise.all([
    p.waitForEvent("download"),
    button(p, "Download workspace").click(),
  ]);
  const html = await readFile(await d.path());
  const other = await context.newPage();
  await other.route("**/*", (r) => r.abort());
  await other.setContent(html.toString());
  expect(
    await other
      .locator("img")
      .evaluate((i) => (i as HTMLImageElement).naturalWidth),
  ).toBeGreaterThan(100);
  const href = await other.locator("a").getAttribute("href");
  expect(JSON.parse(decodeURIComponent(href!.split(",")[1]))).toEqual(original);
  await other.close();
  await fresh(p);
  await p.locator("#import").setInputFiles({
    name: "shared.flowspace.html",
    mimeType: "text/html",
    buffer: html,
  });
  await expect(nodes(p)).toHaveCount(8);
  const imported = JSON.parse((await file(p, "JSON")).toString());
  expect(imported.id).not.toBe(original.id);
  expect(imported.nodes).toEqual(original.nodes);
  expect(imported.edges).toEqual(original.edges);
});
test("dark canvas keeps group titles legible in exported graphics", async ({
  page: p,
}) => {
  await fresh(p);
  await p.keyboard.press("g");
  await p.mouse.click(520, 380);
  await button(p, "Grid settings").click();
  await button(p, "Slate").click();
  const svg = (await file(p, "SVG")).toString();
  expect(svg).toContain('fill="#1d2536"');
  expect(svg).toContain('fill-opacity="0.17"');
  expect(svg).toMatch(/<g [^>]*fill="#ffffff"[^>]*><text/);
});

test("drag a loose line, bend an attached wire and reset without losing endpoints", async ({
  page: p,
}) => {
  const path = edges(p).first().locator(".react-flow__edge-path");
  const before = await path.getAttribute("d");
  const b = await box(path);
  await drag(p, b.x + b.width / 2, b.y + 5, b.x + b.width / 2, b.y - 65);
  await expect(path).not.toHaveAttribute("d", before!);
  const bent = await path.getAttribute("d");
  const exported = JSON.parse((await file(p, "JSON")).toString());
  expect(exported.edges[0].source).toBe(exported.nodes[0].id);
  expect(exported.edges[0].target).toBe(exported.nodes[1].id);
  expect(exported.edges[0].data.bend.y).toBeCloseTo(-70, 0);
  await p.keyboard.press("Control+z");
  await expect(path).toHaveAttribute("d", before!);
  await p.keyboard.press("Control+Shift+z");
  await expect(path).toHaveAttribute("d", bent!);
  await p.waitForTimeout(500);
  await p.reload();
  await expect(path).toHaveAttribute("d", bent!);
  await edges(p).first().focus();
  await p.keyboard.press("Enter");
  await button(p, "Reset route").click();
  await expect(path).toHaveAttribute("d", before!);
  await fresh(p);
  await p.keyboard.press("a");
  await drag(p, 250, 300, 700, 300);
  const line = await box(path);
  await drag(p, 460, 300, 550, 390);
  const after = await box(path);
  expect(after.x - line.x).toBeCloseTo(90, 0);
  expect(after.y - line.y).toBeCloseTo(90, 0);
  expect(after.width).toBeCloseTo(line.width, 0);
  await p.keyboard.press("Control+z");
  expect((await box(path)).x).toBeCloseTo(line.x, 0);
});
test("agent kit pairs the right graph with a diagram and selected task", async ({
  page: p,
}) => {
  const { unzipSync, strFromU8 } = await import("fflate");
  await button(p, "Share").click();
  await button(p, "AI agents").click();
  await button(p, "Review").click();
  const [d] = await Promise.all([
    p.waitForEvent("download"),
    button(p, "Download brief + diagram").click(),
  ]);
  const files = unzipSync(await readFile(await d.path()));
  expect(strFromU8(files["diagram.png"].slice(1, 4))).toBe("PNG");
  const text = strFromU8(files["brief.md"]);
  expect(text).toContain("## Review");
  expect(text).toContain("N3 Payment");
  expect(text).toContain("N4 Pack order");
  expect(text).toContain('"label": "No"');
});
test("a review remains read-only after following an agent check", async ({
  page: p,
}) => {
  const open = async () => {
    await button(p, "Share").click();
    await button(p, "AI agents").click();
  };
  await open();
  await button(p, "Review").click();
  await p.getByText("1 item to check").click();
  await p.getByRole("button", { name: /is a standalone note/ }).click();
  await expect(p.locator(".react-flow__node.selected")).toHaveCount(1);
  await open();
  await expect(button(p, "Review")).toHaveAttribute("aria-pressed", "true");
  const [d] = await Promise.all([
    p.waitForEvent("download"),
    button(p, "Download AI brief").click(),
  ]);
  expect(await readFile(await d.path(), "utf8")).toContain(
    "Do not modify files.",
  );
});
test("Claude draft matches the current task and full graph", async ({
  page: p,
}) => {
  await button(p, "Share").click();
  await button(p, "AI agents").click();
  await p.getByText("Preview brief", { exact: true }).click();
  for (const [mode, host, task] of [
    ["Chat", "claude.ai", "Build"],
    ["Code", "code", "Plan"],
    ["Cowork", "cowork", "Review"],
  ]) {
    await button(p, task).click();
    await p.getByLabel("Claude destination").selectOption(mode);
    const link = p.getByRole("link", { name: "Open in Claude" });
    const url = new URL((await link.getAttribute("href"))!);
    expect(url.protocol + "//" + url.host + url.pathname).toBe(
      "claude://" + host + "/new",
    );
    const prompt = url.searchParams.get("q");
    expect(prompt).toContain("## " + task);
    expect(prompt).toContain("N3 Payment");
    expect(prompt).toBe(await p.locator(".sharing pre").textContent());
  }
});

import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
const button = (p: Page, name: string) =>
  p.getByRole("button", { name, exact: true });
const open = async (p: Page) => {
  await p.goto("/");
  await p.getByRole("button", { name: /^Open Order fulfilment/ }).click();
  await expect(p.locator(".react-flow__node")).toHaveCount(8);
};
test("dashboard, folders, diagrams, metadata, named version and recovery", async ({
  page: p,
  browserName,
}) => {
  await p.goto("/");
  if (browserName === "chromium") {
    const audit = await new AxeBuilder({ page: p }).analyze();
    expect(
      audit.violations.map((v) => [v.id, v.nodes[0].html.slice(0, 110)]),
    ).toEqual([]);
  }
  await button(p, "List view").click();
  await button(p, "Organise Order fulfilment").click();
  await p.getByLabel("Folder", { exact: true }).fill("Operations");
  await p.getByText("Objectives & requirements").click();
  await p.getByLabel("Requirements", { exact: true }).fill("No duplicates");
  await button(p, "Version history").click();
  await p.getByLabel("Version name").fill("Original");
  await button(p, "Save version").click();
  await p.getByTitle("Diagrams").click();
  p.once("dialog", (d) => d.accept("Payment details"));
  await button(p, "Add diagram").click();
  await expect(p.locator(".react-flow__node")).toHaveCount(0);
  await button(p, "Flowspace dashboard").click();
  await p.locator("aside").getByText("Operations", { exact: true }).click();
  await p.getByRole("button", { name: /^Open Order fulfilment/ }).click();
  await expect(p.getByTitle("Diagrams")).toContainText("Payment details");
  await p.reload();
  await expect(p.getByTitle("Diagrams")).toContainText("Payment details");
  await button(p, "Version history").click();
  await expect(p.locator(".wide pre")).toContainText("Added");
  p.once("dialog", (d) => d.accept());
  await button(p, "Restore version").click();
  await expect(p.locator(".react-flow__node")).toHaveCount(8);
  await button(p, "AI context").click();
  await expect(p.locator(".wide pre")).toContainText("No duplicates");
});
test("semantic dependency, scoped export, proposal selection and undo", async ({
  page: p,
}) => {
  await open(p);
  await p.locator(".react-flow__edge").first().focus();
  await p.keyboard.press("Enter");
  await p.getByText("System details").first().click();
  await p.getByLabel("Relationship", { exact: true }).fill("Requires");
  await button(p, "System analysis").click();
  await expect(p.getByText("1 explicit dependencies")).toBeVisible();
  await button(p, "AI context").click();
  await p.getByLabel("Scope").selectOption("Complete project");
  const [file] = await Promise.all([
    p.waitForEvent("download"),
    button(p, "Save MCP file").click(),
  ]);
  expect(file.suggestedFilename()).toMatch(/flowspace.json$/);
  const b = JSON.parse(await p.locator(".wide pre").innerText());
  expect(
    b.diagrams[0].edges.some((e: { role: string }) => e.role === "Requires"),
  ).toBe(true);
  await button(p, "Review AI proposal").click();
  const proposal = {
    project: b.id,
    base: b.version,
    diagram: b.diagrams[0].id,
    operations: [
      { op: "addNode", id: "a", title: "Archive", x: 1, y: 1 },
      { op: "addNode", title: "Rejected", id: "b" },
    ],
  };
  await p.getByLabel("Proposal JSON").setInputFiles({
    name: "proposal.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(proposal)),
  });
  await p.locator(".wide input[type=checkbox]").last().uncheck();
  await button(p, "Apply selected").click();
  await expect(p.locator(".react-flow__node")).toHaveCount(9);
  await expect(p.locator(".react-flow__node")).toContainText(["Archive"]);
  await button(p, "Undo").click();
  await expect(p.locator(".react-flow__node")).toHaveCount(8);
});
test("real local snapshot, mail draft, read-only diagram, revocation", async ({
  page: p,
  browser,
}) => {
  await open(p);
  await button(p, "Share").click();
  await p.getByText("Share link · read-only snapshot").click();
  p.once("dialog", (d) => d.accept());
  await button(p, "Publish snapshot").click();
  const url = await p.getByLabel("Snapshot link").inputValue();
  expect(
    decodeURIComponent(
      (await p.getByText("Email", { exact: true }).getAttribute("href"))!,
    ),
  ).toContain(url);
  const other = await browser.newPage();
  try {
    await other.goto(url);
    await expect(other.locator(".react-flow__node")).toHaveCount(8);
    await expect(other.locator(".react-flow__edge")).toHaveCount(6);
    await expect(button(other, "Duplicate project")).toHaveCount(0);
    await button(p, "Revoke").click();
    await expect(p.getByLabel("Snapshot link")).toHaveCount(0);
    await other.reload();
    await expect(other.getByText(/unavailable, expired/)).toBeVisible();
  } finally {
    await other.close();
  }
});
test("worker layout can be undone", async ({ page: p }) => {
  await open(p);
  const node = p.locator(".react-flow__node").first(),
    was = await node.evaluate((n) => n.style.transform);
  await button(p, "System analysis").click();
  await button(p, "Top to bottom").click();
  await expect
    .poll(() => node.evaluate((n) => n.style.transform))
    .not.toBe(was);
  await button(p, "Undo").click();
  await expect.poll(() => node.evaluate((n) => n.style.transform)).toBe(was);
});
test("V1 import preserves original storage and creates a V2 copy", async ({
  page: p,
}) => {
  await p.goto("/mark.svg");
  const { example } = await import("../src/model");
  await p.evaluate(
    async (project) => {
      const db = await new Promise<IDBDatabase>((resolve, reject) => {
        const req = indexedDB.open("flowspace-v1", 1);
        req.onupgradeneeded = () => req.result.createObjectStore("boards");
        req.onsuccess = () => resolve(req.result);
        req.onerror = reject;
      });
      const tx = db.transaction("boards", "readwrite");
      tx.objectStore("boards").put(project, project.id);
      await new Promise<void>((resolve) => (tx.oncomplete = () => resolve()));
      db.close();
    },
    { ...example(), name: "V1 fixture", version: 1 },
  );
  await p.goto("/");
  await p.getByRole("button", { name: /^Open V1 fixture/ }).click();
  await expect(p.locator(".react-flow__node")).toHaveCount(8);
  await p.getByLabel("Project name").fill("V2 copy");
  await button(p, "Flowspace dashboard").click();
  await expect(p.getByRole("button", { name: /^Open V2 copy/ })).toBeVisible();
  expect(
    await p.evaluate(
      async () =>
        new Promise<string>((resolve) => {
          const req = indexedDB.open("flowspace-v1");
          req.onsuccess = () => {
            const rows = req.result
              .transaction("boards")
              .objectStore("boards")
              .getAll();
            rows.onsuccess = () => resolve(rows.result[0].name);
          };
        }),
    ),
  ).toBe("V1 fixture");
});
test("excluded nodes stay out of draft, scoped exports and images", async ({
  page: p,
}) => {
  await open(p);
  await p.locator(".react-flow__node").first().click();
  await p.getByText("System details").click();
  await p.getByLabel("Exclude from AI").check();
  await button(p, "AI context").click();
  await expect(p.locator(".wide pre")).not.toContainText("Order placed");
  await expect(p.locator(".wide pre")).toContainText('"omittedNodes": 1');
  await button(p, "Share").click();
  await button(p, "AI agents").click();
  await expect(button(p, "Download brief + diagram")).toBeDisabled();
  const href = await p
    .getByRole("link", { name: "Open in Claude" })
    .getAttribute("href");
  expect(decodeURIComponent(href!)).not.toContain("Order placed");
});

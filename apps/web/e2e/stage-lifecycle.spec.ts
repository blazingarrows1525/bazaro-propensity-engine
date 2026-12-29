import { expect, test, type Page } from "@playwright/test";
import { openLive, play, risen, SOFTWARE_GL, stage } from "./stage";

/**
 * The 3D scene over a visit: no leaked drawing contexts or canvases across client-side navigation, bounded
 * memory, recovery after a context loss, and nothing started for people who want less motion.
 * Heap figures are Chromium's performance.memory after a forced GC (lab data).
 */
test.use({
  viewport: { width: 1440, height: 900 },
  launchOptions: { args: [...SOFTWARE_GL.args, "--js-flags=--expose-gc", "--enable-precise-memory-info"] },
});

/** Counts every WebGL context a page creates and every one it loses or gives back. */
const TRACK_CONTEXTS = () => {
  const w = window as unknown as { __gl: { created: number; lost: number } };
  w.__gl = { created: 0, lost: 0 };
  const orig = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
    const ctx = (orig as (...a: unknown[]) => RenderingContext | null).call(this, type, ...rest);
    const c = this as HTMLCanvasElement & { __tracked?: boolean };
    if (/webgl/.test(type) && ctx && !c.__tracked) {
      c.__tracked = true;
      w.__gl.created++;
      c.addEventListener("webglcontextlost", () => w.__gl.lost++);
    }
    return ctx;
  } as typeof HTMLCanvasElement.prototype.getContext;
};
const gl = (page: Page) => page.evaluate(() => (window as unknown as { __gl: { created: number; lost: number } }).__gl);

/** JS heap in MB after three forced collections. Without gc() or performance.memory the figure means nothing, so the check fails instead of passing on zeros. */
async function heapMB(page: Page) {
  const r = await page.evaluate(async () => {
    const w = window as unknown as { gc?: () => void; performance: Performance & { memory?: { usedJSHeapSize: number } } };
    if (typeof w.gc !== "function" || !w.performance.memory) return 0;
    for (let i = 0; i < 3; i++) {
      w.gc();
      await new Promise((res) => setTimeout(res, 100));
    }
    return w.performance.memory.usedJSHeapSize / 1e6;
  });
  expect(r, "a real heap figure (needs --js-flags=--expose-gc)").toBeGreaterThan(0);
  return r;
}

async function toWorkspace(page: Page) {
  await page.getByRole("link", { name: /Explore the workspace/ }).click();
  await expect(page).toHaveURL(/\/app\/overview$/);
  await page.waitForTimeout(800);
}
async function toLanding(page: Page) {
  await page.getByRole("link", { name: /Bazaro\s*Propensity Engine/ }).first().click();
  await expect(page).toHaveURL(/\/$/);
  await play(page);
}

test("five round trips between landing and workspace leak no drawing context, keep one canvas and keep memory flat", async ({ page }) => {
  test.setTimeout(240_000);
  await page.addInitScript(TRACK_CONTEXTS);
  await openLive(page);
  const heaps: number[] = [];
  for (let cycle = 1; cycle <= 5; cycle++) {
    await expect(page.locator(".stage-canvas")).toHaveCount(1);
    await toWorkspace(page);
    const g = await gl(page);
    // the tracker saw the probes and the scene on every visit (else the check below proves nothing)
    expect(g.created, `cycle ${cycle}: ${JSON.stringify(g)}`).toBeGreaterThanOrEqual(2 * cycle);
    // the scene is gone with its context; the one that is open belongs to the overview's 3D charts
    await expect(page.locator(".stage-canvas")).toHaveCount(0);
    await page.locator("[data-towers]").first().scrollIntoViewIfNeeded(); // it is drawn when it comes near the window
    await expect(page.locator('[data-towers="live"]').first()).toBeAttached({ timeout: 30_000 });
    const open = async () => { const n = await gl(page); return n.created - n.lost; };
    await expect.poll(open, { message: `cycle ${cycle}: the charts' context only` }).toBe(1);
    heaps.push(await heapMB(page));
    await toLanding(page);
    await expect(page.locator("[data-towers]")).toHaveCount(0);
    await expect.poll(open, { message: `cycle ${cycle}: the scene's context only` }).toBe(1);
  }
  console.log(`heap after GC, MB, cycles 1-5: ${heaps.map((h) => h.toFixed(1)).join(", ")}; contexts ${JSON.stringify(await gl(page))}`);
  expect(heaps[4]! - heaps[0]!).toBeLessThan(10);
});

test("the workspace keeps one scene while its pages change under it", async ({ page }) => {
  test.setTimeout(120_000);
  await page.addInitScript(TRACK_CONTEXTS);
  await openLive(page, "/app/overview");
  await page.evaluate(() => (document.querySelector<HTMLElement>(".stage-canvas")!.dataset.mark = "first"));
  for (const [menu, name, h1] of [["Workspace", /Plan a campaign/, /Plan a campaign/], ["Workspace", /How it works/, /What drives a score/], ["How it works", /The method/, /How the evidence is built/], ["How it works", /System/, /System/]] as const) {
    await page.getByRole("navigation", { name: menu }).getByRole("link", { name }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(h1);
    await expect(page.locator('.stage-canvas[data-mark="first"]')).toHaveCount(1);
  }
  // the system page has no charts: the groceries' context is the only one left
  await expect.poll(async () => { const n = await gl(page); return n.created - n.lost; }).toBe(1);
});

test("all 3D charts of a page share one drawing context, and give it back when they turn flat", async ({ page }) => {
  test.setTimeout(180_000);
  await page.setViewportSize({ width: 1000, height: 800 }); // too narrow for the groceries in the header: only the charts draw
  await page.addInitScript(TRACK_CONTEXTS);
  await page.goto("/app/data-exploration");
  const open = async () => { const n = await gl(page); return n.created - n.lost; };
  for (const id of ["week", "years", "shoppers", "value", "baskets", "campaigns", "coupons", "signals"]) await risen(page, `#${id}`);
  expect(await open(), "eight charts, one context").toBe(1);
  for (const id of ["week", "years", "shoppers", "value", "baskets", "campaigns", "coupons", "signals"]) await page.locator(`#${id}`).getByRole("button", { name: "Flat view" }).click();
  await expect(page.locator("[data-towers]")).toHaveCount(0);
  await expect.poll(open).toBe(0);
});

test("for someone who wants less motion no scene starts and no 3D code is loaded, until they ask", async ({ browser }) => {
  const ctx = await browser.newContext({ reducedMotion: "reduce", viewport: { width: 1440, height: 900 } });
  await ctx.addInitScript(TRACK_CONTEXTS);
  const page = await ctx.newPage();
  const code: string[] = [];
  page.on("response", async (r) => {
    if (r.url().endsWith(".js") && (await r.text().catch(() => "")).includes("WebGLRenderer")) code.push(r.url());
  });
  await page.goto(`${process.env.BASE_URL ?? "http://localhost:3000"}/app/overview`);
  await page.waitForLoadState("networkidle");
  expect((await gl(page)).created, "the workspace does not even look for WebGL").toBe(0);
  await page.getByRole("link", { name: /Bazaro\s*Propensity Engine/ }).first().click();
  await expect(page).toHaveURL(/\/$/);
  const ask = page.getByRole("button", { name: "Play 3D scene" });
  await expect(ask).toBeVisible({ timeout: 30_000 });
  await expect(stage(page)).toHaveAttribute("data-stage", "still");
  expect(code).toEqual([]);
  const n = await gl(page);
  expect(n.created - n.lost, "the look for WebGL gave its context back").toBe(0);
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior)).toBe("auto");
  await ask.click();
  await expect(stage(page)).toHaveAttribute("data-stage", "live", { timeout: 45_000 });
  await ctx.close();
});

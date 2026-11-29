import { expect, test, type Page } from "@playwright/test";

/**
 * 3D hero lifecycle (Loop 6): no leaked WebGL contexts or canvases across client-side navigation,
 * bounded memory, recovery after a context loss, and no WebGL at all under reduced motion.
 * Software WebGL (SwiftShader); heap figures are Chromium's performance.memory after a forced GC
 * (lab data).
 */
test.use({
  viewport: { width: 1440, height: 900 },
  launchOptions: { args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--js-flags=--expose-gc", "--enable-precise-memory-info"] },
});

/** Counts every WebGL context a page creates and every one it loses or releases. */
const TRACK_CONTEXTS = () => {
  const w = window as unknown as { __gl: { created: number; lost: number; calls: number } };
  w.__gl = { created: 0, lost: 0, calls: 0 };
  const orig = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
    const ctx = (orig as (...a: unknown[]) => RenderingContext | null).call(this, type, ...rest);
    if (/webgl/.test(type)) {
      w.__gl.calls++;
      const c = this as HTMLCanvasElement & { __tracked?: boolean };
      if (ctx && !c.__tracked) {
        c.__tracked = true;
        w.__gl.created++;
        c.addEventListener("webglcontextlost", () => w.__gl.lost++);
      }
    }
    return ctx;
  } as typeof HTMLCanvasElement.prototype.getContext;
};

const gl = (page: Page) => page.evaluate(() => (window as unknown as { __gl: { created: number; lost: number; calls: number } }).__gl);
const hero = (page: Page) => page.locator("[data-hero-mode]");

/** JS heap in MB after three forced collections. Without gc() or Chromium's performance.memory the figure means nothing, so the check fails instead of passing on zeros. */
async function heapMB(page: Page) {
  const r = await page.evaluate(async () => {
    const w = window as unknown as { gc?: () => void; performance: Performance & { memory?: { usedJSHeapSize: number } } };
    const gc = w.gc;
    if (typeof gc !== "function" || !w.performance.memory) return { gc: typeof gc, memory: Boolean(w.performance.memory), mb: 0 };
    for (let i = 0; i < 3; i++) {
      gc();
      await new Promise((res) => setTimeout(res, 100));
    }
    return { gc: "function", memory: true, mb: w.performance.memory.usedJSHeapSize / 1e6 };
  });
  expect(r.gc, "gc() is exposed (launch with --js-flags=--expose-gc)").toBe("function");
  expect(r.memory, "performance.memory is available (Chromium)").toBe(true);
  expect(r.mb, "a real heap figure").toBeGreaterThan(0);
  return r.mb;
}

async function toWorkspace(page: Page) {
  await page.getByRole("link", { name: /Explore the workspace/ }).click();
  await expect(page).toHaveURL(/\/app\/overview$/);
  await page.waitForTimeout(800);
}

async function toLanding(page: Page) {
  await page.getByRole("link", { name: /Bazaro\s*Propensity Engine/ }).first().click();
  await expect(page).toHaveURL(/\/$/);
  await expect(hero(page)).toHaveAttribute("data-hero-state", /ready|paused/, { timeout: 30_000 });
}

test.describe("3D hero lifecycle (lab)", () => {
  test.setTimeout(240_000);

  test("five landing ↔ workspace round trips leak no WebGL context, keep one canvas, and keep memory flat", async ({ page }) => {
    await page.addInitScript(TRACK_CONTEXTS);
    await page.goto("/");
    await expect(hero(page)).toHaveAttribute("data-hero-state", /ready|paused/, { timeout: 30_000 });
    const heaps: number[] = [];
    for (let cycle = 1; cycle <= 5; cycle++) {
      expect(await page.locator("canvas").count()).toBeLessThanOrEqual(1);
      await toWorkspace(page);
      // every context the landing created (the probe and the scene) is lost or released after leaving it
      const g = await gl(page);
      // the tracker really saw the WebGL probe and the scene on every visit (else the check below proves nothing)
      expect(g.created, `cycle ${cycle}: ${JSON.stringify(g)}`).toBeGreaterThanOrEqual(2 * cycle);
      expect(g.created - g.lost, `cycle ${cycle}: ${JSON.stringify(g)}`).toBe(0);
      expect(await page.locator("canvas").count()).toBe(0);
      heaps.push(await heapMB(page));
      await toLanding(page);
    }
    console.log(`heap after GC, MB, cycles 1-5: ${heaps.map((h) => h.toFixed(1)).join(", ")}; contexts ${JSON.stringify(await gl(page))}`);
    expect(heaps[4]! - heaps[0]!).toBeLessThan(10);
  });

  test("after a context loss the fallback shows, and returning to the landing brings the scene back", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto("/");
    await expect(hero(page)).toHaveAttribute("data-hero-state", /ready|paused/, { timeout: 30_000 });
    await page.evaluate(() => {
      const c = document.querySelector<HTMLCanvasElement>("[data-hero-mode] canvas");
      (c?.getContext("webgl2") ?? c?.getContext("webgl"))?.getExtension("WEBGL_lose_context")?.loseContext();
    });
    await expect(hero(page)).toHaveAttribute("data-hero-reason", "context-lost");
    await toWorkspace(page);
    await toLanding(page);
    await expect(hero(page)).toHaveAttribute("data-hero-mode", "webgl");
    expect(errors).toEqual([]);
  });

  test("under reduced motion, going from the workspace to the landing never asks for WebGL", async ({ browser }) => {
    const ctx = await browser.newContext({ reducedMotion: "reduce", viewport: { width: 1440, height: 900 } });
    await ctx.addInitScript(TRACK_CONTEXTS);
    const page = await ctx.newPage();
    const base = process.env.BASE_URL ?? "http://localhost:3000";
    await page.goto(`${base}/app/overview`);
    await page.getByRole("link", { name: /Bazaro\s*Propensity Engine/ }).first().click();
    await expect(page).toHaveURL(/\/$/);
    await expect(hero(page)).toHaveAttribute("data-hero-reason", "reduced-motion");
    await page.waitForTimeout(1500);
    expect((await gl(page)).calls).toBe(0);
    expect(await page.locator("canvas").count()).toBe(0);
    await ctx.close();
  });
});

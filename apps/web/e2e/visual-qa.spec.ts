import { expect, test, type Page } from "@playwright/test";
import { sceneText } from "./visual/probe";

/**
 * Loop 8 visual QA (docs/frontend/audit/VISUAL_QA_AUDIT.md): one test per finding the fix pass closed,
 * named by its ID (V-nn from the independent reviewer, A-nn from the real-GPU pass).
 * Software WebGL (SwiftShader) so the scene runs in headless Chromium.
 */
test.use({
  viewport: { width: 1440, height: 900 },
  launchOptions: { args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] },
});

const LABELS = ["Observe", "Validate", "Understand", "Estimate", "Decide"] as const;
const hero = (page: Page) => page.locator("[data-hero-mode]");
const stopButton = (page: Page, i: number) =>
  page.getByRole("group", { name: "Signal Observatory tour stops" }).getByRole("button", { name: `Stop ${i + 1} of 5: ${LABELS[i]}` });

async function openReady(page: Page) {
  await page.goto("/");
  await expect(hero(page)).toHaveAttribute("data-hero-state", /ready|paused/, { timeout: 30_000 });
}

test.describe("hero and 3D", () => {
  test("A-01: visiting each stop for the first time compiles no new WebGL program", async ({ page }) => {
    await openReady(page);
    await page.waitForTimeout(2600); // the intro has finished
    await page.evaluate(() => {
      const c = document.querySelector<HTMLCanvasElement>("[data-hero-mode] canvas");
      const gl = c?.getContext("webgl2") ?? c?.getContext("webgl");
      const w = window as unknown as { __compiled: number };
      w.__compiled = 0;
      const g = gl as unknown as Record<string, (...a: unknown[]) => unknown>;
      for (const m of ["linkProgram", "compileShader"]) {
        const f = g[m];
        if (!f) continue;
        g[m] = (...a: unknown[]) => {
          w.__compiled++;
          return f.apply(gl, a);
        };
      }
    });
    for (let i = 1; i < 5; i++) {
      await stopButton(page, i).click();
      await page.waitForTimeout(2200);
    }
    expect(await page.evaluate(() => (window as unknown as { __compiled: number }).__compiled)).toBe(0);
  });

  for (const [width, height] of [[1440, 900], [1024, 768]] as const) {
    test(`V-08: the "Illustrative geometry" note stays readable at every stop at ${width}`, async ({ browser }) => {
      test.setTimeout(180_000);
      const context = await browser.newContext({ viewport: { width, height } });
      const page = await context.newPage();
      const scratch = await (await browser.newContext()).newPage();
      await openReady(page);
      await page.getByRole("button", { name: "Pause" }).click(); // a still scene: the measurement repeats exactly
      const low: string[] = [];
      for (let i = 0; i < 5; i++) {
        await stopButton(page, i).click();
        await page.waitForTimeout(2400);
        const note = (await sceneText(page, scratch, "[data-hero-mode]", `v08-${width}-${i + 1}`)).find((t) => t.name.includes("Illustrative geometry"));
        if (!note) low.push(`stop ${i + 1}: the note was not measured`);
        else if (note.contrastMin < 4.5) low.push(`stop ${i + 1}: ${note.contrastMin}:1`);
      }
      expect(low).toEqual([]);
      await context.close();
    });
  }

  for (const [width, height] of [[1366, 768], [1280, 720], [1440, 900]] as const) {
    test(`V-03: at ${width}×${height} Pause and Reset stay clear of the header while chapter 5 is read`, async ({ browser }) => {
      const context = await browser.newContext({ viewport: { width, height } });
      const page = await context.newPage();
      await openReady(page);
      await stopButton(page, 4).click();
      await page.waitForTimeout(1800);
      const slider = page.locator("#decide").getByRole("slider", { name: "Move the cut-off" });
      const problems: string[] = [];
      for (let step = 0; step < 40; step++) {
        const s = await slider.boundingBox();
        if (!s || s.y < 0 || s.y + s.height > height) break; // the slider has left the screen: chapter 5 is behind the visitor
        const state = await page.evaluate(() => {
          const header = document.querySelector("header")?.getBoundingClientRect().bottom ?? 0;
          const pause = [...document.querySelectorAll("[data-hero-mode] button")].find((b) => /^(Pause|Play)$/.test(b.textContent?.trim() ?? ""));
          if (!pause) return { header, top: -1, covered: true };
          const r = pause.getBoundingClientRect();
          const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
          return { header, top: r.top, covered: !(hit === pause || (hit !== null && pause.contains(hit))) };
        });
        if (state.top < state.header || state.covered) {
          problems.push(`after ${step * 40} px: Pause top ${Math.round(state.top)}, header bottom ${Math.round(state.header)}${state.covered ? ", covered" : ""}`);
        }
        await page.evaluate(() => window.scrollBy({ top: 40, behavior: "instant" }));
        await page.waitForTimeout(150);
      }
      expect(problems).toEqual([]);
      await context.close();
    });
  }

  test("V-15: under reduced motion the picture is not pinned beside the chapters", async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
    const page = await context.newPage();
    await page.goto("/");
    await expect(hero(page)).toHaveAttribute("data-hero-mode", "fallback");
    await page.evaluate(() => {
      const el = document.querySelector("#understand");
      if (el) window.scrollTo({ top: window.scrollY + el.getBoundingClientRect().top - 120, behavior: "instant" });
    });
    await page.waitForTimeout(300);
    const box = await hero(page).boundingBox();
    expect(box && box.y + box.height).toBeLessThanOrEqual(0); // it scrolled away with the hero
    await expect(page.locator("#understand [data-vignette]")).toBeVisible(); // the chapter introduces itself instead
    await context.close();
  });

  test("V-07: a 390×844 phone shows the calls to action on the first screen, and the stop list after them", async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    const page = await context.newPage();
    await page.goto("/");
    const cta = await page.getByRole("link", { name: /Explore the workspace/ }).boundingBox();
    const picture = await hero(page).boundingBox();
    const list = await page.getByRole("list", { name: "Signal Observatory stops" }).filter({ visible: true }).boundingBox();
    expect(cta && cta.y + cta.height).toBeLessThanOrEqual(844);
    expect(picture && cta && picture.y < cta.y).toBe(true); // G-16 holds: the picture stays above the supporting text
    expect(list && cta && list.y > cta.y).toBe(true);
    await context.close();
  });
});

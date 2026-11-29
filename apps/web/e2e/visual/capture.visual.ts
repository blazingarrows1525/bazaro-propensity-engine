import { writeFileSync } from "node:fs";
import { expect, test, type Browser, type Locator, type Page } from "@playwright/test";
import { measurePage, sceneText, walkFocus, type SceneText } from "./probe";
import { clipOf, crop, open, OUT, PAGES, scrollThrough, writePart, type Box, type Build, type OpenOptions } from "./shared";

/**
 * Loop 8 visual QA capture (scripts/frontend/visual_capture.sh):
 * - every page at desktop, tablet and phone, in both builds;
 * - the landing at the baseline's other widths;
 * - narrow (320 px) and enlarged-text (200%) layouts;
 * - the 3D hero;
 * - the interaction states.
 * File names follow the Loop 0 baseline (screenshots/baseline), so the two sets pair up by name.
 * Read-only towards the app, apart from one real score request on the local scoring page.
 */
test.describe.configure({ mode: "parallel" });

const hero = (page: Page) => page.locator("[data-hero-mode]");
const stops = (page: Page) => page.getByRole("group", { name: "Signal Observatory tour stops" });
const LABELS = ["Observe", "Validate", "Understand", "Estimate", "Decide"] as const;
const CHAPTERS = ["objectives", "validate", "understand", "estimate", "decide"] as const;
const stopButton = (page: Page, i: number) => stops(page).getByRole("button", { name: `Stop ${i + 1} of 5: ${LABELS[i]}` });
const BUILD_NAMES = ["local", "public"] as const;
type Entry = Record<string, unknown>;

/** A viewport PNG and a full-page JPEG of one page (quality 78, as in the baseline), and its probe entry. */
async function shoot(browser: Browser, build: Build, slug: string, path: string, width: number, opts: OpenOptions = {}, variant = ""): Promise<Entry> {
  const { context, page, log } = await open(browser, build, path, width, opts);
  try {
    const name = `${slug}-${build}-${width}${variant ? `-${variant}` : ""}`;
    await page.screenshot({ path: `${OUT}/${name}.png` });
    await scrollThrough(page);
    await page.screenshot({ path: `${OUT}/${name}-full.jpg`, fullPage: true, type: "jpeg", quality: 78 });
    await page.waitForTimeout(1000); // let reveal transitions finish before counting animations
    return { name: slug, build, width, variant: variant || null, ...(await measurePage(page)), console: log.console, failedRequests: log.failedRequests };
  } finally {
    await context.close();
  }
}

const union = (a: Box, b: Box): Box => {
  const x = Math.min(a.x, b.x);
  const y = Math.min(a.y, b.y);
  return { x, y, width: Math.max(a.x + a.width, b.x + b.width) - x, height: Math.max(a.y + a.height, b.y + b.height) - y };
};

/**
 * Default, hover, pressed and keyboard-focus crops of one control (state-<name>-<state>.png). A press
 * is released off the control, so nothing navigates; a slider is released in place, so it keeps its value.
 * `frame` is what the crops show when the control is part of something larger (a full-card link).
 */
async function states(page: Page, target: Locator, name: string, opts: { releaseInPlace?: boolean; pad?: number; frame?: Locator } = {}) {
  const pad = opts.pad ?? 14;
  const frame = opts.frame ?? target;
  await target.scrollIntoViewIfNeeded();
  await page.mouse.move(1, 1);
  await page.waitForTimeout(300);
  await crop(page, frame, `state-${name}-default.png`, pad);
  const b = await target.boundingBox();
  if (!b) throw new Error(`state-${name}: the control has no box`);
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await page.waitForTimeout(400);
  await crop(page, frame, `state-${name}-hover.png`, pad);
  await page.mouse.down();
  await page.waitForTimeout(200);
  await crop(page, frame, `state-${name}-active.png`, pad);
  if (!opts.releaseInPlace) await page.mouse.move(1, 1);
  await page.mouse.up();
  await page.mouse.move(1, 1);
  await page.waitForTimeout(300);
  // keyboard focus: step back and forward with the keyboard so :focus-visible applies
  await target.focus();
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Tab");
  await page.waitForTimeout(300);
  await crop(page, frame, `state-${name}-focus-visible.png`, pad);
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
}

/** Put a chapter's top just above the focus line (40% of the viewport), without smooth scrolling. */
async function toChapter(page: Page, id: string) {
  await page.evaluate((sel) => {
    const el = document.querySelector(sel);
    if (el) window.scrollTo({ top: window.scrollY + el.getBoundingClientRect().top - window.innerHeight * 0.4, behavior: "instant" });
  }, `#${id}`);
}

for (const build of BUILD_NAMES) {
  for (const width of [1440, 768, 390]) {
    test(`pages ${build} ${width}`, async ({ browser }) => {
      test.setTimeout(900_000);
      const pages: Entry[] = [];
      for (const p of PAGES) pages.push(await shoot(browser, build, p.slug, p.path, width));
      // /app only redirects to the overview: a probe entry, no screenshot
      const { context, page } = await open(browser, build, "/app", width);
      const index = { name: "app-index", build, width, variant: null, ...(await measurePage(page)), console: [], failedRequests: [] };
      await context.close();
      pages.push(index);
      writePart(`pages-${build}-${width}`, { pages });
      expect(index.finalUrl).toMatch(/\/app\/overview$/);
    });
  }
}

test("landing at the baseline's other widths", async ({ browser }) => {
  test.setTimeout(600_000);
  const pages: Entry[] = [];
  for (const width of [1920, 1280, 1024, 430, 375, 360]) {
    const { context, page, log } = await open(browser, "local", "/", width, { touch: width < 768 });
    await page.screenshot({ path: `${OUT}/landing-local-${width}.png` });
    await scrollThrough(page);
    pages.push({ name: "landing", build: "local", width, variant: null, ...(await measurePage(page)), console: log.console, failedRequests: log.failedRequests });
    await context.close();
  }
  writePart("landing-widths", { pages });
});

test("every page at 320", async ({ browser }) => {
  test.setTimeout(900_000);
  const pages: Entry[] = [];
  for (const p of PAGES) pages.push(await shoot(browser, "local", p.slug, p.path, 320));
  writePart("narrow-320", { pages });
});

test("every page at 1280 with 200% text", async ({ browser }) => {
  test.setTimeout(900_000);
  const pages: Entry[] = [];
  for (const p of PAGES) pages.push(await shoot(browser, "local", p.slug, p.path, 1280, { textScale: 200, touch: false }, "text200"));
  writePart("text-200", { pages });
});

for (const build of BUILD_NAMES) {
  for (const width of [1440, 390]) {
    test(`focus walk ${build} ${width}`, async ({ browser }) => {
      test.setTimeout(900_000);
      const focus: Entry[] = [];
      for (const p of PAGES) {
        const { context, page } = await open(browser, build, p.path, width);
        focus.push({ name: p.slug, build, width, focusWalk: await walkFocus(page, `${p.slug}-${build}-${width}`) });
        await context.close();
      }
      writePart(`focus-${build}-${width}`, { focus });
    });
  }
}

test("architecture diagram at the baseline's widths", async ({ browser }) => {
  for (const width of [1920, 1440, 1280, 1024, 768, 390]) {
    // as in the baseline: reduced motion and a 900 px high window at every width
    const { context, page } = await open(browser, "local", "/", width, { height: 900, reduced: true, touch: false });
    const region = page.getByRole("region", { name: "Architecture diagram" });
    const section = page.locator("section", { has: page.locator("#arch-heading") }).last();
    const target = (await region.isVisible()) ? region : section;
    await target.scrollIntoViewIfNeeded();
    await target.screenshot({ path: `${OUT}/architecture-diagram-${width}.png` });
    await context.close();
  }
});

test("hero: the baseline's moments", async ({ browser }) => {
  {
    const { context, page } = await open(browser, "local", "/", 1440, { touch: false });
    await hero(page).screenshot({ path: `${OUT}/hero-webgl-t0.png` });
    await page.waitForTimeout(3000);
    await hero(page).screenshot({ path: `${OUT}/hero-webgl-t3s.png` });
    const b = await hero(page).boundingBox();
    if (!b) throw new Error("the hero has no box");
    await page.mouse.move(b.x + b.width * 0.9, b.y + b.height * 0.1, { steps: 8 });
    await page.waitForTimeout(800);
    await hero(page).screenshot({ path: `${OUT}/hero-webgl-pointer-topright.png` });
    await context.close();
  }
  for (const [file, width, reduced] of [["hero-reduced-motion-fallback.png", 1440, true], ["hero-390-fallback.png", 390, false]] as const) {
    const { context, page } = await open(browser, "local", "/", width, { reduced, touch: width < 768 });
    await hero(page).screenshot({ path: `${OUT}/${file}` });
    await context.close();
  }
});

for (const width of [1440, 1024]) {
  test(`hero: the five stops at ${width}`, async ({ browser }) => {
    test.setTimeout(900_000);
    const { context, page } = await open(browser, "local", "/", width, { touch: false });
    const scratchContext = await browser.newContext();
    const scratch = await scratchContext.newPage();
    const entries: { width: number; stop: string; sceneText: SceneText[] }[] = [];
    entries.push({ width, stop: "top", sceneText: await sceneText(page, scratch, ":hero", `top-${width}`) });
    for (let i = 0; i < 5; i++) {
      await stopButton(page, i).click();
      await page.waitForTimeout(2400);
      await page.screenshot({ path: `${OUT}/hero-stop-${i + 1}-${width}.png` });
      entries.push({
        width,
        stop: `stop-${i + 1}`,
        sceneText: [
          ...(await sceneText(page, scratch, "[data-hero-mode]", `stop-${i + 1}-${width}-scene`)),
          ...(await sceneText(page, scratch, `#${CHAPTERS[i]}`, `stop-${i + 1}-${width}-chapter`)),
        ],
      });
    }
    if (width === 1440) {
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
      await page.waitForTimeout(1500);
      await page.getByRole("button", { name: "Pause" }).click();
      await page.waitForTimeout(1000);
      await page.screenshot({ path: `${OUT}/hero-paused-1440.png` });
      await page.getByRole("button", { name: "Play" }).click();
      await stopButton(page, 3).click();
      await page.waitForTimeout(2400);
      await page.getByRole("button", { name: "Reset" }).click();
      await page.waitForTimeout(2400);
      await page.screenshot({ path: `${OUT}/hero-reset-1440.png` }); // wherever Reset leaves the visitor
      const canvas = hero(page).locator("canvas");
      await canvas.scrollIntoViewIfNeeded();
      const b = await canvas.boundingBox();
      if (!b) throw new Error("the canvas has no box");
      await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
      await page.mouse.down();
      await page.mouse.move(b.x + b.width / 2 - 200, b.y + b.height / 2, { steps: 12 });
      await page.mouse.up();
      await page.waitForTimeout(900);
      await page.screenshot({ path: `${OUT}/hero-drag-1440.png` });
    }
    writePart(`hero-stops-${width}`, { hero: entries });
    await scratchContext.close();
    await context.close();
  });
}

test("hero: a touch tap at 768", async ({ browser }) => {
  const { context, page } = await open(browser, "local", "/", 768, { touch: true });
  const mode = await hero(page).getAttribute("data-hero-mode");
  const target = mode === "webgl" ? stopButton(page, 2) : page.getByRole("list", { name: "Signal Observatory stops" }).locator("a, button").nth(2);
  let tapped = `${mode}: nothing to tap`;
  if (await target.count()) {
    await target.tap();
    tapped = `${mode}: tapped stop 3`;
    await page.waitForTimeout(2400);
  }
  await page.screenshot({ path: `${OUT}/hero-touch-768.png` });
  writePart("hero-touch", { hero: [{ width: 768, stop: tapped, sceneText: [] }] });
  await context.close();
});

test("hero: frames while moving from stop 1 to stop 5", async ({ browser }) => {
  const { context, page } = await open(browser, "local", "/", 1440, { touch: false });
  await stopButton(page, 0).click();
  await page.waitForTimeout(2400);
  // Chromium's screencast streams frames as the compositor draws them (a screenshot per frame would
  // take seconds each under software WebGL); 12 frames are kept, spread over the move
  const cdp = await context.newCDPSession(page);
  const frames: { ms: number; data: string }[] = [];
  const t0 = Date.now();
  cdp.on("Page.screencastFrame", (f) => {
    frames.push({ ms: Date.now() - t0, data: f.data });
    void cdp.send("Page.screencastFrameAck", { sessionId: f.sessionId }).catch(() => undefined);
  });
  await cdp.send("Page.startScreencast", { format: "jpeg", quality: 80, everyNthFrame: 1 });
  await stopButton(page, 4).click();
  await page.waitForTimeout(3500);
  await cdp.send("Page.stopScreencast");
  const kept = frames.length <= 12 ? frames : Array.from({ length: 12 }, (_, i) => frames[Math.round((i * (frames.length - 1)) / 11)]).filter((f) => f !== undefined);
  kept.forEach((f, i) => writeFileSync(`${OUT}/hero-transition-${String(i + 1).padStart(2, "0")}-1440.jpg`, Buffer.from(f.data, "base64")));
  writePart("hero-transition", { transitions: [{ width: 1440, from: 1, to: 5, framesDrawn: frames.length, keptMs: kept.map((f) => f.ms) }] });
  await context.close();
});

test("hero: the five chapters by scrolling at 1440", async ({ browser }) => {
  test.setTimeout(900_000);
  const { context, page } = await open(browser, "local", "/", 1440, { touch: false });
  const scratchContext = await browser.newContext();
  const scratch = await scratchContext.newPage();
  const entries: { width: number; stop: string; sceneText: SceneText[] }[] = [];
  for (const [i, id] of CHAPTERS.entries()) {
    await toChapter(page, id);
    await page.waitForTimeout(2400);
    await page.screenshot({ path: `${OUT}/hero-chapter-${i + 1}-1440.png` });
    entries.push({
      width: 1440,
      stop: `chapter-${i + 1}`,
      sceneText: [...(await sceneText(page, scratch, `#${id}`, `chapter-${i + 1}-1440`)), ...(await sceneText(page, scratch, "[data-hero-mode]", `chapter-${i + 1}-1440-scene`))],
    });
  }
  writePart("hero-chapters", { hero: entries });
  await scratchContext.close();
  await context.close();
});

test("hero: context lost", async ({ browser }) => {
  const { context, page } = await open(browser, "local", "/", 1440, { touch: false });
  await page.evaluate(() => {
    const c = document.querySelector<HTMLCanvasElement>("[data-hero-mode] canvas");
    const gl = c?.getContext("webgl2") ?? c?.getContext("webgl");
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
  });
  await expect(hero(page)).toHaveAttribute("data-hero-mode", "fallback");
  await page.waitForTimeout(800);
  await hero(page).screenshot({ path: `${OUT}/hero-context-lost-1440.png` });
  await context.close();
});

test("states: landing controls", async ({ browser }) => {
  test.setTimeout(600_000);
  {
    const { context, page } = await open(browser, "local", "/", 1440, { touch: false });
    await states(page, page.getByRole("link", { name: "Explore the workspace" }).first(), "primary-cta");
    await states(page, page.getByRole("link", { name: "Read the methodology" }).first(), "secondary-cta");
    const cardLink = page.getByRole("link", { name: /^Target A — premium trade-up/ }).first();
    await states(page, cardLink, "card", { frame: page.locator("article", { has: cardLink }) });
    await states(page, page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Methodology" }), "header-link");
    await states(page, page.locator("footer").first().getByRole("link", { name: "Methodology" }), "footer-link");
    await context.close();
  }
  {
    const { context, page } = await open(browser, "local", "/", 390);
    await page.getByRole("button", { name: "Open menu" }).tap();
    await page.waitForTimeout(600);
    await page.screenshot({ path: `${OUT}/landing-local-390-menu-open.png` });
    await context.close();
  }
});

test("states: workspace controls", async ({ browser }) => {
  test.setTimeout(600_000);
  {
    const { context, page } = await open(browser, "local", "/app/overview", 1440, { touch: false });
    await states(page, page.getByRole("navigation", { name: "Workspace" }).getByRole("link", { name: /Campaign planner/ }), "sidebar-link");
    const definition = page.getByRole("button", { name: /^Definition of / }).first();
    await states(page, definition, "definition-button");
    await definition.click();
    const pop = page.getByRole("dialog").first();
    await pop.waitFor();
    await page.waitForTimeout(400);
    const a = await definition.boundingBox();
    const p = await pop.boundingBox();
    if (!a || !p) throw new Error("the definition popover has no box");
    await page.screenshot({ path: `${OUT}/state-definition-popover-open.png`, clip: clipOf(page, union(a, p), 14) });
    await page.keyboard.press("Escape");
    await context.close();
  }
  {
    const { context, page } = await open(browser, "local", "/app/campaign-planner", 1440, { touch: false });
    await states(page, page.getByRole("slider", { name: "Share of offers to target, in percent" }), "planner-slider", { releaseInPlace: true, pad: 20 });
    const field = page.getByLabel("Share of test offers to target (top-scored first)");
    await field.fill("250");
    await page.waitForTimeout(400);
    await crop(page, field.locator("xpath=ancestor::div[contains(@class,'grid')][1]"), "state-planner-input-invalid.png");
    await context.close();
  }
  {
    const { context, page } = await open(browser, "local", "/app/target-a", 1440, { touch: false });
    await scrollThrough(page);
    const chart = page.locator(".recharts-wrapper").first();
    await chart.scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);
    const figure = page.locator("figure", { has: chart }).first();
    const c = await chart.boundingBox();
    if (!c) throw new Error("the chart has no box");
    await page.mouse.move(c.x + c.width * 0.3, c.y + c.height * 0.5);
    await page.waitForTimeout(500);
    await crop(page, figure, "state-chart-tooltip-pointer.png");
    await page.mouse.move(1, 1);
    // the keyboard path to the values: the chart's "View data table" disclosure
    const summary = figure.locator("summary");
    await summary.focus();
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Enter");
    await page.waitForTimeout(400);
    await figure.screenshot({ path: `${OUT}/state-chart-table-keyboard.png` });
    await context.close();
  }
  {
    const { context, page } = await open(browser, "local", "/app/target-a", 390);
    await scrollThrough(page);
    const chart = page.locator(".recharts-wrapper").first();
    await chart.scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);
    const c = await chart.boundingBox();
    if (!c) throw new Error("the chart has no box");
    await page.touchscreen.tap(c.x + c.width * 0.3, c.y + c.height * 0.5);
    await page.waitForTimeout(500);
    await crop(page, page.locator("figure", { has: chart }).first(), "state-chart-tooltip-tap-390.png");
    await context.close();
  }
  {
    const { context, page } = await open(browser, "local", "/app/overview", 390);
    await page.getByRole("button", { name: "Open navigation menu" }).tap();
    await page.waitForTimeout(600);
    await page.screenshot({ path: `${OUT}/overview-local-390-drawer-open.png` });
    await context.close();
  }
  {
    const { context, page } = await open(browser, "local", "/app/scoring", 1440, { touch: false });
    const score = page.getByRole("button", { name: /^Score with/ });
    await states(page, score, "score-button");
    // "busy": the real request is held back in the browser for 3 s, then sent; nothing is faked
    await page.route("**/api/score/**", async (route) => {
      await new Promise((r) => setTimeout(r, 3000));
      await route.continue();
    });
    await score.click();
    await page.waitForTimeout(500);
    await crop(page, page.getByRole("button", { name: /Scoring/ }), "state-score-button-busy.png");
    const result = page.getByRole("region", { name: "Score result" });
    await result.waitFor({ timeout: 30_000 });
    await result.screenshot({ path: `${OUT}/state-score-result.png` });
    await context.close();
  }
});

for (const build of BUILD_NAMES) {
  test(`disabled controls ${build}`, async ({ browser }) => {
    test.setTimeout(900_000);
    const disabled: { page: string; build: Build; name: string; file: string }[] = [];
    for (const p of PAGES) {
      const { context, page } = await open(browser, build, p.path, 1440, { touch: false });
      await scrollThrough(page);
      const found = page.locator('button:disabled, input:disabled, select:disabled, textarea:disabled, [aria-disabled="true"]');
      const n = await found.count();
      for (let i = 0; i < n; i++) {
        const el = found.nth(i);
        if (!(await el.isVisible())) continue;
        const file = `state-disabled-${p.slug}-${build}-${i + 1}.png`;
        await crop(page, el, file);
        const name = (await el.getAttribute("aria-label")) ?? (await el.innerText()).trim();
        disabled.push({ page: p.slug, build, name: name.replace(/\s+/g, " ").slice(0, 60), file });
      }
      await context.close();
    }
    writePart(`disabled-${build}`, { disabled });
  });
}

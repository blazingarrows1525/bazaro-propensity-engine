import { mkdirSync, writeFileSync } from "node:fs";
import type { Browser, Locator, Page } from "@playwright/test";
import { ROUTES } from "../routes";

/**
 * Shared pieces of the Loop 8 visual capture (scripts/frontend/visual_capture.sh). A set is written to
 * VISUAL_OUT; the wrapper mounts docs/frontend/visual-upgrade/screenshots at /e2e/visual-shots.
 */
export const OUT = process.env.VISUAL_OUT ?? "/e2e/visual-shots/scratch";

export const BUILDS = {
  local: process.env.BASE_URL ?? "http://web:3000",
  public: process.env.PUBLIC_URL ?? "http://web-public:3000",
} as const;
export type Build = keyof typeof BUILDS;

/** The Loop 0 baseline's viewport height for each width (screenshots/baseline). */
export const HEIGHT: Record<number, number> = {
  1920: 1080, 1440: 900, 1280: 800, 1024: 768, 768: 1024, 430: 932, 390: 844, 375: 812, 360: 780, 320: 640,
};

/** The 10 routes and the 404 page. Slugs are the baseline's file-name prefixes. */
export const PAGES: { path: string; slug: string }[] = [
  ...ROUTES.map((r) => ({ path: r.path as string, slug: r.name as string })),
  { path: "/this-page-does-not-exist", slug: "not-found" },
];

export type PageLog = { console: string[]; failedRequests: string[] };
export type OpenOptions = { height?: number; reduced?: boolean; touch?: boolean; textScale?: number };

/** A fresh context and page at one width. Touch (and mobile emulation) defaults to tablet and phone widths. */
export async function open(browser: Browser, build: Build, path: string, width: number, opts: OpenOptions = {}) {
  const touch = opts.touch ?? width <= 768;
  const context = await browser.newContext({
    viewport: { width, height: opts.height ?? HEIGHT[width] ?? 900 },
    deviceScaleFactor: 1,
    reducedMotion: opts.reduced ? "reduce" : "no-preference",
    hasTouch: touch,
    isMobile: touch,
  });
  const page = await context.newPage();
  const log: PageLog = { console: [], failedRequests: [] };
  page.on("console", (m) => {
    if (m.type() === "error" || m.type() === "warning") log.console.push(`${m.type()}: ${m.text().slice(0, 240)}`);
  });
  page.on("pageerror", (e) => log.console.push(`pageerror: ${e.message.slice(0, 240)}`));
  page.on("requestfailed", (r) => log.failedRequests.push(`${r.failure()?.errorText ?? "failed"} ${r.url()}`));
  page.on("response", (r) => {
    if (r.status() >= 400) log.failedRequests.push(`${r.status()} ${r.url()}`);
  });
  await page.goto(BUILDS[build] + path, { waitUntil: "networkidle", timeout: 60_000 });
  if (opts.textScale) {
    // browser text zoom: the root font size, not the viewport (as in Loop 6)
    await page.evaluate((s) => {
      document.documentElement.style.fontSize = `${s}%`;
    }, opts.textScale);
  }
  await settle(page);
  return { context, page, log };
}

/** Fonts are in, and the 3D scene, where the page offers one, is running and at rest. */
export async function settle(page: Page) {
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  const ask = page.getByRole("button", { name: "Play 3D scene" });
  await ask.waitFor({ timeout: 2500 }).then(() => ask.click()).catch(() => undefined);
  await page.waitForFunction(() => !document.querySelector(".stage-canvas") || document.querySelector('[data-stage="live"]'), null, { timeout: 45_000 });
  await page.waitForTimeout(2500);
}

/** Scroll down in viewport steps so reveals and deferred charts render, then back to the top. */
export async function scrollThrough(page: Page) {
  await page.evaluate(async () => {
    const step = Math.max(200, Math.floor(window.innerHeight * 0.8));
    for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
      window.scrollTo({ top: y, behavior: "instant" });
      await new Promise((r) => setTimeout(r, 140));
    }
    window.scrollTo({ top: 0, behavior: "instant" });
  });
  await page.waitForTimeout(600);
}

export type Box = { x: number; y: number; width: number; height: number };

/** A screenshot clip around a box, kept inside the viewport. */
export function clipOf(page: Page, b: Box, pad: number): Box {
  const vp = page.viewportSize() ?? { width: 1440, height: 900 };
  const x = Math.max(0, Math.floor(b.x - pad));
  const y = Math.max(0, Math.floor(b.y - pad));
  return {
    x,
    y,
    width: Math.max(1, Math.min(vp.width - x, Math.ceil(b.width + pad * 2))),
    height: Math.max(1, Math.min(vp.height - y, Math.ceil(b.height + pad * 2))),
  };
}

/** A crop of one element, scrolled into view first. Fails when the element has no box. */
export async function crop(page: Page, target: Locator, file: string, pad = 14) {
  await target.scrollIntoViewIfNeeded();
  const box = await target.boundingBox();
  if (!box) throw new Error(`${file}: the element has no box`);
  await page.screenshot({ path: `${OUT}/${file}`, clip: clipOf(page, box, pad) });
}

/** One worker's share of probe.json; probe-merge.ts joins them when the run ends. */
export function writePart(name: string, data: unknown) {
  mkdirSync(`${OUT}/probe-parts`, { recursive: true });
  writeFileSync(`${OUT}/probe-parts/${name}.json`, JSON.stringify(data));
}

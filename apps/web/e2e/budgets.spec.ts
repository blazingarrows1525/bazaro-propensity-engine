import { expect, test, type Browser, type Page } from "@playwright/test";
import { CHART_MARK, PUBLIC_URL } from "./routes";

/**
 * Route JavaScript budgets (Loop 6). A fresh 390 × 900 context per route; the page is read the way
 * a phone visitor reads it, a screen at a time down to the bottom, so code that loads only when
 * something scrolls into view (deferred charts, Next.js prefetch of links that come into view) is
 * counted. Sum of encoded .js response bodies, in KiB. Lab data.
 *
 * Until the Loop 6 review this spec copied the 2026-11-26 audit's single 4,000 px wheel. That jump
 * skipped whatever sat between the top and 4,900 px and never reached the bottom of the taller
 * pages (the phone landing is now ~9,600 px), so its figures are not comparable with these.
 */
const LOCAL = process.env.BASE_URL ?? "http://localhost:3000";

/**
 * 2026-12-22 baseline (redesign V3, second round), 390 px, scrolled to the bottom, KiB. A route may grow by at most 10 %
 * without a stated reason. Stated reason for this round: the owner asked for 3D charts inside the pages, so every page
 * that has one now downloads the 3D code (146 KiB, once, when its first chart comes near); before, only the landing page
 * and the EDA did. The landing page and the overview also fetch ahead the charts of the pages they link to.
 */
const BASELINE_390: Record<"local" | "public", Record<string, number>> = {
  local: { "/": 307, "/methodology": 237, "/app/overview": 432, "/app/target-a": 360, "/app/campaign-planner": 355, "/app/data-exploration": 353, "/app/scoring": 198, "/app/data-quality": 355 },
  public: { "/": 224, "/methodology": 224, "/app/overview": 206, "/app/target-a": 202, "/app/campaign-planner": 202, "/app/data-exploration": 202, "/app/scoring": 206, "/app/data-quality": 205 },
};

/** Waits until no request has been in flight for `calmMs` (Playwright's networkidle fires only once per navigation). */
async function quiet(page: Page, inflight: () => number, calmMs = 500, maxMs = 15_000) {
  for (let calm = 0, waited = 0; calm < calmMs; waited += 100) {
    if (waited > maxMs) throw new Error(`network never went quiet (${inflight()} requests in flight)`);
    await page.waitForTimeout(100);
    calm = inflight() === 0 ? calm + 100 : 0;
  }
}

/** Scrolls down a little over half a screen at a time until the bottom stays the bottom. */
async function readToBottom(page: Page, inflight: () => number) {
  for (let step = 0; step < 200; step++) {
    const at = await page.evaluate(() => ({ end: scrollY + innerHeight, height: document.documentElement.scrollHeight }));
    if (at.end >= at.height - 2) {
      await quiet(page, inflight);
      if ((await page.evaluate(() => document.documentElement.scrollHeight)) === at.height) return;
      continue; // something below grew the page: keep reading
    }
    await page.mouse.wheel(0, 500);
    await page.waitForTimeout(120);
  }
}

async function measure(browser: Browser, base: string, path: string, width: number) {
  const ctx = await browser.newContext({ viewport: { width, height: 900 } });
  const page = await ctx.newPage();
  const js: { url: string; enc: number; raw: number }[] = [];
  const reads: Promise<void>[] = [];
  let inflight = 0;
  page.on("request", () => void inflight++);
  page.on("requestfailed", () => void inflight--);
  page.on("requestfinished", (req) => {
    inflight--;
    if (!req.url().endsWith(".js")) return;
    reads.push(
      (async () => {
        const sizes = await req.sizes();
        const res = await req.response();
        const raw = res ? (await res.body().catch(() => Buffer.alloc(0))).length : 0;
        js.push({ url: req.url(), enc: sizes.responseBodySize, raw });
      })(),
    );
  });
  await page.goto(`${base}${path}`);
  await page.waitForLoadState("networkidle");
  await readToBottom(page, () => inflight);
  const end = await page.evaluate(() => ({ seen: Math.round(scrollY + innerHeight), height: document.documentElement.scrollHeight }));
  await Promise.all(reads); // every size read finishes before the context closes
  await ctx.close();
  return {
    files: js.length,
    kib: js.reduce((a, b) => a + b.enc, 0) / 1024,
    huge: js.filter((j) => j.raw > 600_000).length,
    ...end,
  };
}

test.describe("route JavaScript budgets (lab)", () => {
  test.setTimeout(240_000);
  for (const [build, base] of [
    ["local", LOCAL],
    ["public", PUBLIC_URL],
  ] as const) {
    test(`${build} build at 390 px, read to the bottom: each route within 110 % of its 2026-12-22 size, and no single script over 600 KB unpacked`, async ({ browser }, info) => {
      const rows: string[] = ["build\twidth\troute\tfiles\tKiB\tbaselineKiB\tchange\tpageHeight"];
      const over: string[] = [];
      const cutShort: string[] = [];
      for (const [path, baseline] of Object.entries(BASELINE_390[build])) {
        const m = await measure(browser, base, path, 390);
        // a measurement that stops before the bottom misses the code that loads further down
        if (m.seen < m.height - 2) cutShort.push(`${path}: measured down to ${m.seen} of ${m.height} px`);
        const change = (m.kib / baseline - 1) * 100;
        rows.push([build, 390, path, m.files, m.kib.toFixed(0), baseline, `${change >= 0 ? "+" : ""}${change.toFixed(1)}%`, m.height].join("\t"));
        if (m.kib > baseline * 1.1) over.push(`${path}: ${m.kib.toFixed(0)} KiB (baseline ${baseline}, ${change.toFixed(1)}%)`);
        expect(m.huge, `${path}: a script that keeps a phone busy for long`).toBe(0);
      }
      console.log(rows.join("\n"));
      await info.attach(`route-js-${build}-390.tsv`, { body: rows.join("\n"), contentType: "text/tab-separated-values" });
      expect(cutShort, "every page is measured down to its bottom").toEqual([]);
      expect(over).toEqual([]);
    });
  }
});

// F-11 control for public.spec.ts, which looks for CHART_MARK to prove that withheld pages skip the chart kit. If
// the kit's own wording changed, that test would pass vacuously; this one, on the build that draws charts, would fail first.
test("F-11 control: the local build's Target A loads a script carrying the chart kit's mark", async ({ page }) => {
  const marked: string[] = [];
  page.on("response", async (res) => {
    if (!/\.js(\?|$)/.test(res.url())) return;
    if ((await res.text().catch(() => "")).includes(CHART_MARK)) marked.push(new URL(res.url()).pathname);
  });
  await page.goto(`${LOCAL}/app/target-a`);
  await expect.poll(() => marked.length).toBeGreaterThan(0);
});

import { expect, test, type Browser } from "@playwright/test";
import { PUBLIC_URL } from "./routes";

/**
 * Route JavaScript budgets (Loop 6). Same method as the 2026-11-26 audit
 * (docs/frontend/audit/PERFORMANCE_AUDIT.md, "Route-level JavaScript"): a fresh context per route,
 * sum of encoded .js response bodies after load and a scroll, in KiB. At 390 px the workspace links
 * sit in the closed drawer, so the figure is the route's own cost. Lab data.
 */
const LOCAL = process.env.BASE_URL ?? "http://localhost:3000";

/** 2026-11-26 baseline, 390 px, KiB. A route may grow by at most 10 % without a stated reason. */
const BASELINE_390: Record<"local" | "public", Record<string, number>> = {
  local: { "/": 376, "/methodology": 230, "/app/overview": 187, "/app/target-a": 310, "/app/scoring": 195, "/app/data-quality": 184 },
  public: { "/": 376, "/methodology": 230, "/app/overview": 195, "/app/target-a": 318, "/app/scoring": 195, "/app/data-quality": 192 },
};

async function measure(browser: Browser, base: string, path: string, width: number) {
  const ctx = await browser.newContext({ viewport: { width, height: 900 } });
  const page = await ctx.newPage();
  const js: { url: string; enc: number; raw: number }[] = [];
  page.on("requestfinished", async (req) => {
    if (!req.url().endsWith(".js")) return;
    const sizes = await req.sizes();
    const res = await req.response();
    const raw = res ? (await res.body().catch(() => Buffer.alloc(0))).length : 0;
    js.push({ url: req.url(), enc: sizes.responseBodySize, raw });
  });
  await page.goto(`${base}${path}`);
  await page.waitForLoadState("networkidle");
  await page.mouse.wheel(0, 4000);
  await page.waitForTimeout(800);
  await ctx.close();
  return {
    files: js.length,
    kib: js.reduce((a, b) => a + b.enc, 0) / 1024,
    threeD: js.filter((j) => j.raw > 600_000).length,
  };
}

test.describe("route JavaScript budgets (lab)", () => {
  test.setTimeout(180_000);
  for (const [build, base] of [
    ["local", LOCAL],
    ["public", PUBLIC_URL],
  ] as const) {
    test(`${build} build at 390 px: each route within 110 % of its 2026-11-26 size, and no 3D download`, async ({ browser }, info) => {
      const rows: string[] = ["build\twidth\troute\tfiles\tKiB\tbaselineKiB\tchange"];
      const over: string[] = [];
      for (const [path, baseline] of Object.entries(BASELINE_390[build])) {
        const m = await measure(browser, base, path, 390);
        const change = (m.kib / baseline - 1) * 100;
        rows.push([build, 390, path, m.files, m.kib.toFixed(0), baseline, `${change >= 0 ? "+" : ""}${change.toFixed(1)}%`].join("\t"));
        if (m.kib > baseline * 1.1) over.push(`${path}: ${m.kib.toFixed(0)} KiB (baseline ${baseline}, ${change.toFixed(1)}%)`);
        expect(m.threeD, `${path} must not download the 3D chunk on a phone`).toBe(0);
      }
      console.log(rows.join("\n"));
      await info.attach(`route-js-${build}-390.tsv`, { body: rows.join("\n"), contentType: "text/tab-separated-values" });
      expect(over).toEqual([]);
    });
  }
});

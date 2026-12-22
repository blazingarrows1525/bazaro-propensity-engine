/**
 * The public build (Vercel, Docker `web-public`): dataset-derived results withheld, live scoring
 * disabled, no API. Needs no private data, model bundle or API, so CI runs this file on every
 * pull request (.github/workflows/ci.yml).
 */
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { CHART_MARK, PUBLIC_URL, ROUTES } from "./routes";

test.describe("public build: results withheld, live scoring disabled", () => {
  test.use({ baseURL: PUBLIC_URL });

  test("every route renders, says results are withheld and makes no API request", async ({ page }) => {
    const apiCalls: string[] = [];
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    page.on("request", (r) => {
      if (new URL(r.url()).pathname.startsWith("/api/")) apiCalls.push(r.url());
    });
    for (const r of ROUTES) {
      const res = await page.goto(r.path);
      expect(res?.status(), r.path).toBe(200);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(r.h1);
    }
    for (const path of ["/", "/methodology", "/app/overview", "/app/target-a", "/app/target-b", "/app/campaign-planner", "/app/explainability", "/app/data-exploration", "/app/data-quality"]) {
      await page.goto(path);
      await expect(page.getByRole("note", { name: "Results withheld" }).first(), path).toBeVisible();
    }
    expect(apiCalls).toEqual([]);
    expect(errors).toEqual([]);
  });

  test("no dataset-derived headline value appears anywhere", async ({ page }) => {
    for (const r of ROUTES) {
      await page.goto(r.path);
      const text = await page.locator("body").innerText();
      for (const v of ["64.3%", "8.40×", "6.43×", "146,326", "408,404"]) expect(text, `${r.path} shows ${v}`).not.toContain(v);
    }
  });

  // Every page is prerendered, so its HTML is the build output scan-public-build.mjs reads at build time;
  // this reads what the server actually sends (HTML source, <meta> tags, attributes) and the API routes,
  // which are server-rendered on demand and so never in that build output (Loop 9 final audit).
  test("no served page source or API response carries a headline value", async ({ request }) => {
    const hits: string[] = [];
    const look = (where: string, body: string) => {
      for (const v of ["64.3%", "8.40×", "6.43×", "146,326", "408,404", "1.78×", "2.21×"]) if (body.includes(v)) hits.push(`${where}: ${v}`);
    };
    for (const path of [...ROUTES.map((r) => r.path), "/app", "/no-such-page"]) look(path, await (await request.get(path)).text());
    for (const path of ["/api/health", "/api/healthz", "/api/models"]) look(`GET ${path}`, await (await request.get(path)).text());
    for (const path of ["/api/score/target_a", "/api/score/target_b"]) {
      look(`POST ${path}`, await (await request.post(path, { data: { records: [{}] } })).text());
    }
    expect(hits).toEqual([]);
  });

  // next.config.ts leaves the optimizer's 16 MB native library out of this build: every picture here is already
  // made to size, and inside a compiled library any six digits can look like one of our figures to the build scan.
  test("there is no image optimizer, and every picture still loads", async ({ page, request }) => {
    expect((await request.get("/_next/image?url=%2Fstage%2Fhaul.webp&w=640&q=75")).status()).toBe(404);
    await page.emulateMedia({ reducedMotion: "reduce" }); // the still pictures, not the live scene
    for (const path of ["/", "/graphify", "/app/overview"]) {
      await page.goto(path);
      const pictures = page.locator("main img");
      expect(await pictures.count(), path).toBeGreaterThan(0);
      for (const img of await pictures.all()) {
        if (!(await img.isVisible())) continue;
        await img.scrollIntoViewIfNeeded();
        await expect.poll(() => img.evaluate((e: HTMLImageElement) => e.complete && e.naturalWidth > 0), { message: `${path}: ${await img.getAttribute("src")}` }).toBe(true);
      }
    }
  });

  test("the landing chapters render and the evidence strip stays withheld", async ({ page }) => {
    await page.goto("/");
    for (const title of [
      "Blanket promotions treat every basket the same.",
      "Built so the numbers can be trusted, and their limits seen.",
      "From basket to calibrated, explained score.",
      "Two targets, two scores, kept apart.",
      "Rank first, then decide how far down to go.",
    ]) {
      await expect(page.getByRole("heading", { level: 2, name: title })).toBeVisible();
    }
    await expect(page.locator("#evidence").getByRole("note", { name: "Results withheld" })).toBeVisible();
    await expect(page.locator("#decide").getByRole("note")).toContainText(/propensity is not uplift/i);
  });

  // F-11 (PERFORMANCE_AUDIT.md, brief §12.2): a withheld page renders no chart, so it must not download
  // the chart kit. CHART_MARK is a sentence in the kit's own code (components/charts/plot.tsx); budgets.spec.ts
  // checks that the local build's Target A carries it, so an empty list here is not a vacuous pass.
  // This file also runs alone against the public build in CI, so it never opens the local build.
  test("F-11: withheld pages do not download the chart kit", async ({ page }) => {
    let path = "";
    const loads: string[] = [];
    const scanned: Record<string, number> = {};
    page.on("response", async (res) => {
      if (!/\.js(\?|$)/.test(res.url())) return;
      const at = path;
      const body = await res.text().catch(() => "");
      scanned[at] = (scanned[at] ?? 0) + 1;
      if (body.includes(CHART_MARK)) loads.push(`${at}: ${new URL(res.url()).pathname}`);
    });
    const pages = ["/app/overview", "/app/target-a", "/app/target-b", "/app/campaign-planner", "/app/explainability", "/app/data-exploration", "/app/data-quality", "/methodology"];
    for (const p of pages) {
      path = p;
      await page.goto(p);
      await page.waitForLoadState("networkidle");
    }
    for (const p of pages) expect(scanned[p] ?? 0, `${p}: scripts read`).toBeGreaterThan(0);
    expect(loads).toEqual([]);
  });

  test("Target B keeps its SYNTHETIC label", async ({ page }) => {
    await page.goto("/app/target-b");
    await expect(page.getByText("SYNTHETIC").first()).toBeVisible();
  });

  test("scoring is disabled and never shows a prediction", async ({ page, request }) => {
    await page.goto("/app/scoring");
    await expect(page.getByText("Live scoring is available in the local Docker build")).toBeVisible();
    await expect(page.getByText(/no prediction is shown here/)).toBeVisible();
    await expect(page.getByRole("button", { name: /Score with/ })).toHaveCount(0);
    const r = await request.post("/api/score/target_a", { data: { records: [{ cust_spend_90: 1 }] } });
    expect(r.status()).toBe(503);
    expect(await r.json()).toMatchObject({ ok: false, code: "not_configured" });
  });

  test("the header and system page say public demo, live scoring disabled", async ({ page }) => {
    await page.goto("/app/system");
    await expect(page.getByText("Public demo · live scoring disabled")).toBeVisible();
    await expect(page.getByText("Public analytics-only deployment — live model scoring is disabled.")).toBeVisible();
  });
});

test.describe("public build: accessibility and API contract", () => {
  test.use({ baseURL: PUBLIC_URL });

  for (const r of ROUTES) {
    test(`${r.path} has no serious or critical axe violations`, async ({ page }) => {
      await page.goto(r.path);
      await page.waitForLoadState("networkidle");
      const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
      const bad = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
      expect(bad.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`)).toEqual([]);
    });
  }

  // BUG-05: the read endpoints use the same status codes as /api/score
  test("read endpoints answer 503 not_configured, never 200, and are not cached", async ({ request }) => {
    for (const path of ["/api/health", "/api/models"]) {
      const r = await request.get(path);
      expect(r.status(), path).toBe(503);
      expect(await r.json()).toMatchObject({ ok: false, code: "not_configured" });
      expect(r.headers()["cache-control"]).toBe("no-store");
    }
    expect((await request.get("/api/healthz")).status()).toBe(200);
  });
});

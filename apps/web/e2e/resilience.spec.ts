/**
 * Fault-injection checks for the local Docker build (docs/frontend/audit/RESILIENCE_TEST_REPORT.md).
 *
 * The host sets up each scenario and passes SCENARIO; tests for other scenarios skip:
 *   healthy           normal stack (default)
 *   api-down          `docker compose stop api`
 *   model-missing     api restarted with BAZARO_MODEL_DIR pointing at an empty folder
 *   checksum-mismatch api restarted with a MANIFEST.json whose SHA-256 values do not match
 * scripts: docs/frontend/audit/RESILIENCE_TEST_REPORT.md ("How to re-run").
 */
import { expect, test, type Page } from "@playwright/test";

const SCENARIO = process.env.SCENARIO ?? "healthy";
const only = (s: string) => test.skip(SCENARIO !== s, `scenario ${s} only`);

function noUncaught(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  return errors;
}

async function analyticsStillWork(page: Page) {
  for (const [path, h1] of [["/app/overview", "Overview"], ["/app/target-a", "Own-brand model"], ["/app/campaign-planner", "Plan a campaign"]] as const) {
    const res = await page.goto(path);
    expect(res?.status(), path).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(h1);
  }
}

test.describe("scenario: healthy", () => {
  test.beforeEach(() => only("healthy"));

  test("resizing from desktop to phone width and back leaves one page that works", async ({ page }) => {
    const errors = noUncaught(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    for (const [width, height] of [[390, 844], [1440, 900]] as const) {
      await page.setViewportSize({ width, height });
      await page.waitForTimeout(600);
      expect(await page.locator(".stage-canvas").count()).toBeLessThanOrEqual(1);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
      await expect(page.getByRole("link", { name: /Explore the workspace/ })).toBeVisible();
    }
    expect(errors).toEqual([]);
  });

  test("rapid repeated scoring and refresh clicks leave one consistent result and no spinner", async ({ page }) => {
    const errors = noUncaught(page);
    await page.goto("/app/scoring");
    const submit = page.getByRole("button", { name: /Score with the own-brand model|Scoring…/ });
    for (let i = 0; i < 5; i++) await submit.click({ force: true });
    await expect(page.getByRole("region", { name: "Score result" })).toHaveCount(1);
    await expect(page.getByRole("button", { name: /Score with the own-brand model/ })).toBeEnabled();
    const refresh = page.getByRole("button", { name: "Refresh API status" });
    for (let i = 0; i < 5; i++) await refresh.click({ force: true });
    await expect(refresh).toBeEnabled();
    expect(errors).toEqual([]);
  });

  test("navigating away during a pending score request causes no error", async ({ page }) => {
    const errors = noUncaught(page);
    await page.route("**/api/score/target_a", async (route) => {
      await new Promise((r) => setTimeout(r, 2000));
      await route.continue().catch(() => undefined);
    });
    await page.goto("/app/scoring");
    await page.getByRole("button", { name: /Score with the own-brand model/ }).click();
    await page.getByRole("navigation", { name: "Workspace" }).getByRole("link", { name: "Overview" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Overview");
    await page.waitForTimeout(3000);
    expect(errors).toEqual([]);
  });

  test("malformed and oversized scoring input is refused with a safe message", async ({ request }) => {
    const bad = await request.post("/api/score/target_a", { data: "{not json", headers: { "Content-Type": "application/json" } });
    expect(bad.status()).toBe(400);
    const big = await request.post("/api/score/target_a", { data: { records: [{ a: "x".repeat(70_000) }] } });
    expect(big.status()).toBe(413);
    const body = JSON.stringify(await big.json());
    expect(body).not.toMatch(/[A-Za-z]:\\|\/app\/|Traceback|at Object/);
  });
});

test.describe("scenario: api-down", () => {
  test.beforeEach(() => only("api-down"));

  test("analytics work, status says unreachable, scoring shows no score", async ({ page, request }) => {
    const errors = noUncaught(page);
    // A stopped container is "unreachable" (connection refused, 502) or, when Docker's DNS lookup for
    // the stopped service hangs until the 3 s timeout, "waking" (504). Both are honest; neither is healthy.
    const h = await request.get("/api/health?fresh=1");
    expect([502, 504]).toContain(h.status());
    expect((await h.json()).code).toMatch(/^(unreachable|waking)$/);
    await analyticsStillWork(page);
    await page.goto("/app/system");
    // the status chip also holds a short wording for narrow screens, hidden here
    await expect(page.getByText(/API unreachable|API not answering/).filter({ visible: true }).first()).toBeVisible();
    await expect(page.locator("body")).not.toContainText("API healthy");
    await page.goto("/app/scoring");
    await expect(page.getByText("Model metadata is not available")).toBeVisible();
    await expect(page.getByRole("button", { name: "Try again" })).toBeVisible();
    await expect(page.getByRole("region", { name: "Score result" })).toHaveCount(0);
    const s = await request.post("/api/score/target_a", { data: { records: [{ cust_tenure_days: 1 }] } });
    expect([502, 504]).toContain(s.status());
    expect(JSON.stringify(await s.json())).not.toContain("probability");
    expect(errors).toEqual([]);
  });
});

test.describe("scenario: model-missing", () => {
  test.beforeEach(() => only("model-missing"));

  test("health is degraded (never healthy), no model can score, analytics work", async ({ page, request }) => {
    const errors = noUncaught(page);
    const h = await request.get("/api/health?fresh=1");
    expect(h.status()).toBe(200);
    expect(await h.json()).toMatchObject({ ok: true, data: { state: "degraded" } });
    await page.goto("/app/system");
    await expect(page.getByText(/degraded \(at least one model not loaded\)/)).toBeVisible();
    await expect(page.locator("body")).not.toContainText("API healthy");
    await expect(page.locator("body")).not.toContainText("/app/artifacts");
    await page.goto("/app/scoring");
    await expect(page.getByText(/is not loaded in the API/)).toBeVisible();
    await expect(page.getByRole("button", { name: /Score with/ })).toHaveCount(0);
    const s = await request.post("/api/score/target_a", { data: { records: [{ cust_tenure_days: 1 }] } });
    expect(s.status()).toBe(503);
    expect(await s.json()).toMatchObject({ ok: false, code: "model_unavailable" });
    await analyticsStillWork(page);
    expect(errors).toEqual([]);
  });
});

test.describe("scenario: checksum-mismatch", () => {
  test.beforeEach(() => only("checksum-mismatch"));

  test("no version is claimed as verified and the UI says so", async ({ page, request }) => {
    const h = await (await request.get("/api/health?fresh=1")).json();
    expect(h.ok).toBe(true);
    for (const m of Object.values(h.data.models) as { version: string | null; version_status: string }[]) {
      expect(m.version_status).not.toBe("verified");
    }
    await page.goto("/app/system");
    await expect(page.getByText(/degraded \(at least one model not loaded\)/)).toBeVisible();
    await expect(page.locator("body")).not.toContainText("verified against the artifact manifest");
    await expect(page.locator("body")).not.toContainText("API healthy");
    await expect(page.locator("body")).not.toContainText("/app/artifacts");
    const s = await request.post("/api/score/target_a", { data: { records: [{ cust_tenure_days: 1 }] } });
    expect(s.status()).toBe(503); // the mismatching bundle is never unpickled, so nothing can score
  });
});

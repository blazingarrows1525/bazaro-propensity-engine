import { expect, test } from "@playwright/test";
import { PUBLIC_URL } from "./routes";

test.describe("local Docker build: live API", () => {
  test("system health separates 'responded' from 'models loaded' and shows verified versions", async ({ page }) => {
    await page.goto("/app/system");
    await expect(page.getByText("API health endpoint responded")).toBeVisible();
    await expect(page.getByText(/model v2\.0 \(verified against the artifact manifest\)/).first()).toBeVisible();
    await expect(page.locator("body")).not.toContainText("/app/artifacts");
  });

  test("Target A scoring returns a calibrated probability with provenance and reasons", async ({ page }) => {
    await page.goto("/app/scoring");
    await expect(page.getByText("Demo feature vector — aggregate medians, not a real household")).toBeVisible();
    await page.getByRole("button", { name: /Score with Target A/ }).click();
    const result = page.getByRole("region", { name: "Score result" });
    await expect(result).toContainText("Calibrated propensity");
    await expect(result).toContainText("provenance: real");
    await expect(result).toContainText("Propensity, not uplift");
    await expect(result.getByRole("listitem").first()).toBeVisible();
  });

  test("Target B scoring keeps SYNTHETIC inside the result", async ({ page }) => {
    await page.goto("/app/scoring");
    await page.locator("label", { hasText: "Target B — membership" }).click();
    await expect(page.getByRole("radio", { name: /Target B — membership/ })).toBeChecked();
    await page.getByRole("button", { name: /Score with Target B/ }).click();
    const result = page.getByRole("region", { name: "Score result" });
    await expect(result.getByRole("note", { name: "Synthetic data notice" })).toBeVisible();
    await expect(result).toContainText("provenance: SYNTHETIC");
  });

  test("invalid input is explained, and no score is shown", async ({ page }) => {
    await page.goto("/app/scoring");
    const field = page.locator('input[id$="-cust_tenure_days"]');
    await field.evaluate((el: HTMLInputElement) => {
      el.type = "text";
    });
    await field.fill("lots");
    await page.getByRole("button", { name: /Score with Target A/ }).click();
    // (Next.js's route announcer also has role="alert"; target the form's own error summary)
    await expect(page.getByRole("alert").filter({ hasText: "before scoring" })).toContainText("cust_tenure_days");
    await expect(page.getByRole("region", { name: "Score result" })).toHaveCount(0);
  });

  test("the BFF enforces its allowlist, caps and no-store", async ({ request }) => {
    expect((await request.post("/api/score/target_c", { data: { records: [{}] } })).status()).toBe(404);
    expect((await request.post("/api/score/target_a", { data: { records: Array(6).fill({ a: 1 }) } })).status()).toBe(400);
    const big = await request.post("/api/score/target_a", { data: { records: [{ a: "x".repeat(70_000) }] } });
    expect(big.status()).toBe(413);
    const unknown = await request.post("/api/score/target_a", { data: { records: [{ not_a_feature: 1 }] } });
    expect(unknown.status()).toBe(422);
    expect(await unknown.json()).toMatchObject({ ok: false, code: "invalid_input" });
    expect(unknown.headers()["cache-control"]).toBe("no-store");
  });

  test("security headers are set and the API origin never reaches the browser", async ({ page, request }) => {
    const res = await request.get("/");
    const h = res.headers();
    expect(h["content-security-policy"]).toContain("frame-ancestors 'none'");
    expect(h["content-security-policy"]).not.toContain("unsafe-eval");
    expect(h["x-content-type-options"]).toBe("nosniff");
    expect(h["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    expect(h["x-powered-by"]).toBeUndefined();
    expect((await request.get("/app/overview")).headers()["x-robots-tag"]).toContain("noindex");

    const scripts: string[] = [];
    page.on("response", async (r) => {
      if (r.url().endsWith(".js")) scripts.push(await r.text());
    });
    await page.goto("/app/scoring");
    await page.waitForLoadState("networkidle");
    const all = (await page.content()) + scripts.join("\n");
    expect(all).not.toContain("api:8000");
    expect(all).not.toContain("BAZARO_API_ORIGIN");
  });
});

test.describe("public analytics-only build (no API)", () => {
  test.use({ baseURL: PUBLIC_URL });

  test("analytics pages work without the API", async ({ page }) => {
    for (const path of ["/", "/app/overview", "/app/target-a", "/app/target-b", "/app/campaign-planner"]) {
      const res = await page.goto(path);
      expect(res?.status()).toBe(200);
    }
    await expect(page.getByText("64.3%").first()).toBeVisible();
  });

  test("scoring says it is unavailable and never shows a prediction", async ({ page, request }) => {
    await page.goto("/app/scoring");
    await expect(page.getByText("Live scoring is available in the local Docker build")).toBeVisible();
    await expect(page.getByRole("button", { name: /Score with/ })).toHaveCount(0);
    const r = await request.post("/api/score/target_a", { data: { records: [{ cust_spend_90: 1 }] } });
    expect(r.status()).toBe(503);
    expect(await r.json()).toMatchObject({ ok: false, code: "not_configured" });
  });

  test("the header and system page say analytics-only", async ({ page }) => {
    await page.goto("/app/system");
    await expect(page.getByRole("status").filter({ hasText: "Analytics-only build · no API" })).toBeAttached();
    await expect(page.getByText("Live scoring is available in the local Docker build")).toBeVisible();
  });
});

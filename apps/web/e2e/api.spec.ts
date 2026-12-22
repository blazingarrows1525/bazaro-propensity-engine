import { expect, test } from "@playwright/test";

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
    await page.getByRole("button", { name: /Score with the own-brand model/ }).click();
    const result = page.getByRole("region", { name: "Score result" });
    await expect(result).toContainText("Calibrated propensity");
    await expect(result).toContainText("provenance: real");
    await expect(result).toContainText("Propensity, not uplift");
    await expect(result.getByRole("listitem").first()).toBeVisible();
  });

  test("Target B scoring keeps SYNTHETIC inside the result", async ({ page }) => {
    await page.goto("/app/scoring");
    await page.locator("label", { hasText: "Membership model" }).click();
    await expect(page.getByRole("radio", { name: /Membership model/ })).toBeChecked();
    await page.getByRole("button", { name: /Score with the membership model/ }).click();
    const result = page.getByRole("region", { name: "Score result" });
    await expect(result.getByRole("note", { name: "Synthetic data notice" })).toBeVisible();
    await expect(result).toContainText("provenance: SYNTHETIC");
  });

  for (const [width, height, touch] of [[1440, 900, false], [1280, 720, false], [390, 844, true]] as const) {
    test(`a new score is on screen without scrolling for it (${width}×${height})`, async ({ browser }) => {
      const context = await browser.newContext({ viewport: { width, height }, hasTouch: touch, isMobile: touch });
      const page = await context.newPage();
      await page.goto("/app/scoring");
      const button = page.getByRole("button", { name: /^Score with the own-brand model/ });
      await button.click();
      await expect(page.getByRole("region", { name: "Score result" }).getByText(/^\d+(\.\d+)?%$/).first()).toBeInViewport({ ratio: 1 });
      // beside the form the button stays with the answer, so it can be pressed again
      if (width >= 1280) await expect(button).toBeInViewport({ ratio: 1 });
      // a double press is two scores, never a cleared answer
      await button.dblclick();
      await expect(page.getByRole("region", { name: "Score result" })).toBeVisible();
      await expect(button).toBeEnabled();
      await expect(page.getByRole("region", { name: "Score result" })).toHaveCount(1);
      await context.close();
    });
  }

  test("invalid input is explained, and no score is shown", async ({ page }) => {
    await page.goto("/app/scoring");
    const field = page.locator('input[id$="-cust_tenure_days"]');
    await field.evaluate((el: HTMLInputElement) => {
      el.type = "text";
    });
    await field.fill("lots");
    await page.getByRole("button", { name: /Score with the own-brand model/ }).click();
    // (Next.js's route announcer also has role="alert"; target the form's own error summary)
    await expect(page.getByRole("alert").filter({ hasText: "before scoring" })).toContainText("Days since the first purchase");
    await expect(page.getByRole("region", { name: "Score result" })).toHaveCount(0);
  });

  test("text a number field cannot read is an error, never sent as missing, and its button empties it", async ({ page }) => {
    await page.goto("/app/scoring");
    const field = page.locator('input[id$="-cust_tenure_days"]');
    await field.click();
    await page.keyboard.press("Control+A");
    await page.keyboard.type("--5");
    await page.getByRole("button", { name: /Score with the own-brand model/ }).click();
    const problems = page.getByRole("alert").filter({ hasText: "before scoring" });
    await expect(problems).toContainText("Days since the first purchase: enter a number");
    await expect(problems).toBeFocused();
    await expect(page.getByRole("region", { name: "Score result" })).toHaveCount(0);
    await page.getByRole("button", { name: "Clear Days since the first purchase (send as missing)" }).click();
    await page.getByRole("button", { name: /Score with the own-brand model/ }).click();
    const result = page.getByRole("region", { name: "Score result" });
    await result.getByText(/features were missing/).click();
    await expect(result).toContainText("Days since the first purchase");
  });

  test("the exact definition and the code name of an input are one key away", async ({ page }) => {
    await page.goto("/app/scoring");
    const field = page.getByLabel("Days since the first purchase", { exact: true });
    await expect(field).toBeVisible();
    await expect(page.locator("form")).not.toContainText("cust_tenure_days");
    await page.getByRole("button", { name: "Exact definitions" }).click();
    await expect(page.locator("form")).toContainText("cust_tenure_days: cutoff − first purchase day");
    await expect(field).toHaveAccessibleDescription(/cust_tenure_days/);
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

test.describe("local Docker build: audit regressions (2026-11-26)", () => {
  // BUG-02: one shared health store per page, not one timer per widget
  test("the system page sends one /api/health request on load", async ({ page }) => {
    const calls: string[] = [];
    page.on("request", (r) => {
      if (new URL(r.url()).pathname === "/api/health") calls.push(r.url());
    });
    await page.goto("/app/system");
    await expect(page.getByText("API health endpoint responded")).toBeVisible();
    await page.waitForTimeout(1000);
    expect(calls).toHaveLength(1);
  });

  // BUG-03: a late answer for the previous model is discarded
  test("switching model while a score is pending shows no stale result", async ({ page }) => {
    await page.route("**/api/score/target_a", async (route) => {
      await new Promise((r) => setTimeout(r, 2000));
      await route.continue().catch(() => undefined); // the page aborted the request
    });
    await page.goto("/app/scoring");
    await page.getByRole("button", { name: /Score with the own-brand model/ }).click();
    await page.locator("label", { hasText: "Membership model" }).click();
    await page.waitForTimeout(3000);
    await expect(page.getByRole("region", { name: "Score result" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: /Score with the membership model/ })).toBeEnabled();
  });

  // BUG-04: an offline browser is not reported as an unreachable API
  test("offline is reported as offline, then recovers when the network returns", async ({ page, context }) => {
    await page.goto("/app/overview");
    const status = page.getByRole("banner").getByRole("status");
    await expect(status).toContainText(/healthy|degraded/);
    await context.setOffline(true);
    await page.getByRole("button", { name: "Refresh API status" }).click();
    await expect(status).toContainText(/offline/i);
    await expect(status).not.toContainText(/unreachable/i);
    await context.setOffline(false);
    await expect(status).toContainText(/healthy|degraded/);
  });
});

/**
 * Fault-injection checks for the local Docker build (docs/frontend/audit/RESILIENCE_TEST_REPORT.md).
 *
 * scripts/docker/resilience.sh sets up each scenario and passes SCENARIO; tests for other scenarios skip:
 *   healthy           normal stack (default)
 *   api-down          `docker compose stop api`
 *   model-missing     api restarted with BAZARO_MODEL_DIR pointing at an empty folder
 *   checksum-mismatch api restarted with a MANIFEST.json whose SHA-256 values do not match
 */
import { expect, test, type Page } from "@playwright/test";
import { ROUTES } from "./routes";

const SCENARIO = process.env.SCENARIO ?? "healthy";
const only = (s: string) => test.skip(SCENARIO !== s, `scenario ${s} only`);
const shopper = (page: Page, name: RegExp) => page.locator("#try").getByRole("button", { name });

test("healthy: malformed and oversized scoring input is refused with a safe message", async ({ request }) => {
  only("healthy");
  const bad = await request.post("/api/score/target_a", { data: "{not json", headers: { "Content-Type": "application/json" } });
  expect(bad.status()).toBe(400);
  const big = await request.post("/api/score/target_a", { data: { records: [{ cust_spend_90: 1 }], pad: "x".repeat(70_000) } });
  expect(big.status()).toBe(413);
  for (const r of [bad, big]) expect(await r.text()).not.toMatch(/Traceback|api:8000|node_modules/);
});

test("healthy: quick presses leave one answer, the one for the last shopper", async ({ page }) => {
  only("healthy");
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto("/app/target-a");
  for (const name of [/The fan/, /The new one/, /The sometimes/, /The fan/, /The new one/]) await shopper(page, name).click();
  await expect(page.locator("[data-score]")).toHaveCount(1);
  await expect(shopper(page, /The new one/)).toHaveAttribute("aria-pressed", "true");
  await page.waitForTimeout(800);
  expect(parseFloat(await page.locator("[data-score]").innerText())).toBeLessThan(10);
  expect(errors).toEqual([]);
});

for (const scenario of ["api-down", "model-missing"] as const) {
  test(`${scenario}: every page works, and the try-out says that the model does not answer`, async ({ page }) => {
    only(scenario);
    for (const r of ROUTES) {
      expect((await page.goto(r.path))?.status(), r.path).toBe(200);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(r.h1);
    }
    await page.goto("/app/target-a");
    await shopper(page, /The fan/).click();
    await expect(page.locator("#try [role=status]")).toContainText("does not answer right now", { timeout: 20_000 });
    await expect(page.locator("[data-score]")).toHaveCount(0);
  });
}

test("checksum-mismatch: no model version is claimed as verified", async ({ request }) => {
  only("checksum-mismatch");
  const res = await request.get("/api/health");
  expect(res.status(), "the API answers").toBe(200);
  const { data } = (await res.json()) as { data: { models: Record<string, { version_status: string }> } };
  expect(Object.keys(data.models).length, "it lists its models").toBeGreaterThan(0);
  for (const m of Object.values(data.models)) expect(m.version_status).not.toBe("verified");
});

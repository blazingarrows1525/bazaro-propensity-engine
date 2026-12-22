import { expect, test } from "@playwright/test";

// A browser with WebGL switched off entirely: every page must stay complete and error-free.
test.use({ launchOptions: { args: ["--disable-3d-apis", "--disable-webgl"] } });

test("the landing page keeps its pictures, and offers no scene that cannot run", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(2200); // past the moment the scene would have started
  await expect(page.locator("[data-stage]")).toHaveAttribute("data-stage", "still");
  await expect(page.locator("canvas")).toHaveCount(0);
  await expect(page.getByRole("button", { name: /3D scene|motion/ })).toHaveCount(0);
  for (const picture of await page.locator("[data-stage-slot] img").all()) {
    await picture.scrollIntoViewIfNeeded();
    await expect.poll(() => picture.evaluate((e: HTMLImageElement) => e.complete && e.naturalWidth > 0)).toBe(true);
  }
  await expect(page.getByRole("link", { name: /Explore the workspace/ })).toBeVisible();
  expect(errors).toEqual([]);
});

for (const path of ["/app/data-exploration", "/app/overview", "/app/target-a", "/app/target-b", "/app/campaign-planner"]) {
  test(`${path}: every 3D chart shows its flat view instead, with its values to read`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    await page.goto(path);
    // each 3D chart gives way to its flat view when it comes near the window; none waits for a drawing that never comes
    const solid = page.locator("main [data-towers]");
    const all = await solid.count();
    expect(all).toBeGreaterThan(0);
    for (let left = all; left > 0; left = await solid.count()) {
      await page.evaluate(() => document.querySelector("main [data-towers]")?.scrollIntoView({ block: "center", behavior: "instant" }));
      await expect.poll(() => solid.count(), { timeout: 20_000 }).toBeLessThan(left);
    }
    const charts = page.locator("main [aria-roledescription=chart]");
    for (const chart of await charts.all()) {
      await chart.focus();
      await page.keyboard.press("Home");
      const spoken = chart.locator("xpath=ancestor-or-self::*[descendant::p[@role='status']][1]").locator("p[role=status]").first();
      await expect(spoken, "it reads out its first value").not.toBeEmpty();
    }
    await expect(page.getByRole("button", { name: "See it in 3D" })).toHaveCount(0);
    expect(errors).toEqual([]);
  });
}

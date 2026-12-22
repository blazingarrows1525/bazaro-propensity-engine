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

test("the EDA page shows the week as a flat heatmap instead of the 3D city", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto("/app/data-exploration");
  await page.getByRole("heading", { name: /When they shop/ }).scrollIntoViewIfNeeded();
  await expect(page.getByRole("radio", { name: "Flat heatmap" })).toBeChecked({ timeout: 20_000 });
  await expect(page.getByRole("group", { name: /by weekday and hour/ })).toBeVisible();
  expect(errors).toEqual([]);
});

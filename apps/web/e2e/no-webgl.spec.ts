import { expect, test } from "@playwright/test";

// A browser with WebGL switched off entirely: the landing page must stay complete and error-free.
test.use({ launchOptions: { args: ["--disable-3d-apis", "--disable-webgl"] } });

test("landing page works with WebGL disabled", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto("/");
  const hero = page.locator("[data-hero-mode]");
  await expect(hero).toHaveAttribute("data-hero-reason", "no-webgl");
  await expect(hero).toHaveAttribute("data-hero-mode", "fallback");
  await expect(page.locator("canvas")).toHaveCount(0);
  await expect(page.getByRole("link", { name: /Explore the workspace/ })).toBeVisible();
  expect(errors).toEqual([]);
});


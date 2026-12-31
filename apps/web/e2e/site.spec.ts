/** The site as it is presented: open a page from the menu, read a chart, ask the model. */
import { expect, test } from "@playwright/test";
import { MOVED } from "../src/lib/moved";
import { risen } from "./stage";
import { ROUTES } from "./routes";

test("every page opens from the menu, marks its entry, and works with Back", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await page.goto("/");
  await page.getByRole("main").getByRole("link", { name: "See the results" }).click();
  const menu = page.getByRole("navigation", { name: "Pages" });
  for (const r of ROUTES.slice(1)) {
    await menu.locator(`a[href="${r.path}"]`).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(r.h1);
    await expect(menu.locator('[aria-current="page"]')).toHaveAttribute("href", r.path);
  }
  await page.goBack();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Membership test");
  expect(errors).toEqual([]);
});

test("addresses of earlier versions lead to the page that has their content now", async ({ page }) => {
  for (const { from, to } of MOVED) {
    await page.goto(from);
    await expect(page, from).toHaveURL(new RegExp(`${to}$`));
  }
  expect((await page.goto("/no-such-page"))?.status()).toBe(404);
});

test("nothing on any page is a slider or a form field", async ({ page }) => {
  for (const r of ROUTES) {
    await page.goto(r.path);
    await expect(page.locator("input, select, textarea, [role=slider], details"), r.path).toHaveCount(0);
  }
});

test("a 3D chart stands up, turns under the hand, and can be shown flat", async ({ page }) => {
  await page.goto("/app/target-a");
  await risen(page, "#ranking");
  const box = (await page.locator("#ranking canvas").boundingBox())!;
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  const before = await page.locator("#ranking canvas").screenshot();
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 160, y, { steps: 8 });
  await page.mouse.up();
  await page.waitForTimeout(600);
  expect(Buffer.compare(before, await page.locator("#ranking canvas").screenshot())).not.toBe(0);
  await page.locator("#ranking").getByRole("button", { name: "Flat view" }).click();
  await expect(page.locator("#ranking canvas")).toHaveCount(0);
  await expect(page.locator("#ranking [data-column]")).toHaveCount(10);
  await page.locator("#ranking").getByRole("button", { name: "See it in 3D" }).click();
  await risen(page, "#ranking");
});

test("the live model puts the three example shoppers in the expected order", async ({ page }) => {
  await page.goto("/app/target-a");
  const chances: number[] = [];
  for (const name of [/The fan/, /The sometimes/, /The new one/]) {
    const answer = page.waitForResponse("**/api/score/target_a");
    await page.locator("#try").getByRole("button", { name }).click();
    await answer;
    await expect(page.locator("#try [role=status]")).toContainText("chance to buy. The average is 7%.");
    chances.push(parseFloat(await page.locator("[data-score]").innerText()));
  }
  expect(chances[0]).toBeGreaterThan(50);
  expect(chances[1]).toBeLessThan(chances[0]!);
  expect(chances[2]).toBeLessThan(7);
});

for (const [width, height] of [[320, 658], [390, 664], [430, 740]] as const) {
  test(`a phone shows the main button on the first screen (${width}×${height})`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    const cta = (await page.getByRole("main").getByRole("link", { name: "See the results" }).boundingBox())!;
    expect(cta.y + cta.height).toBeLessThanOrEqual(height);
  });
}

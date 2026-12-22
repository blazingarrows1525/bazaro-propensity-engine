import { expect, test, type Locator, type Page } from "@playwright/test";

/**
 * Loop 4: every real control responds to hover and press; nothing that looks clickable is inert.
 * Mouse-down is held with page.mouse so :active applies while the style is read.
 */
const bg = (l: Locator) => l.evaluate((el) => getComputedStyle(el).backgroundColor);
const transformOf = (l: Locator) => l.evaluate((el) => getComputedStyle(el).transform);

async function pressAndRead(page: Page, target: Locator, read: (l: Locator) => Promise<string>) {
  const box = (await target.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.waitForTimeout(250);
  const hovered = await read(target);
  await page.mouse.down();
  await page.waitForTimeout(250);
  const pressed = await read(target);
  await page.mouse.up();
  return { hovered, pressed };
}

test.describe("interaction states", () => {
  test("the primary CTA and a sidebar link look different when pressed", async ({ page }) => {
    await page.goto("/");
    const cta = page.getByRole("link", { name: /Explore the workspace/ });
    // a raised key: under the mouse it lifts, pressed it goes down onto its edge
    const c = await pressAndRead(page, cta, transformOf);
    expect(c.pressed).not.toBe(c.hovered);
    const down = (m: string) => Number(m.match(/[-\d.]+(?=\)$)/)?.[0] ?? 0);
    expect(down(c.pressed)).toBeGreaterThan(down(c.hovered));

    await page.goto("/app/overview");
    const link = page.getByRole("navigation", { name: "Workspace" }).getByRole("link", { name: /Campaign planner/ });
    // hold the press without navigating: mouse.up happens off the link
    const box = (await link.boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.waitForTimeout(250);
    const hovered = await bg(link);
    await page.mouse.down();
    await page.waitForTimeout(250);
    const pressed = await bg(link);
    await page.mouse.move(5, 5);
    await page.mouse.up();
    expect(pressed).not.toBe(hovered);
  });

  test("the CTA arrow nudges on hover, and not under reduced motion", async ({ browser }) => {
    for (const reducedMotion of ["no-preference", "reduce"] as const) {
      const ctx = await browser.newContext({ reducedMotion, viewport: { width: 1440, height: 900 } });
      const page = await ctx.newPage();
      await page.goto(process.env.BASE_URL ? `${process.env.BASE_URL}/` : "/");
      const cta = page.getByRole("link", { name: /Explore the workspace/ });
      await cta.hover();
      await page.waitForTimeout(300);
      const t = await transformOf(cta.locator("svg.nudge"));
      if (reducedMotion === "reduce") expect(t).toBe("none");
      else expect(t).not.toBe("none");
      await ctx.close();
    }
  });

  test("a tap leaves no stuck hover on touch screens", async ({ browser }) => {
    const ctx = await browser.newContext({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });
    const page = await ctx.newPage();
    await page.goto(process.env.BASE_URL ? `${process.env.BASE_URL}/` : "/");
    const secondary = page.getByRole("link", { name: /Read the methodology/ });
    const resting = await bg(secondary);
    await secondary.evaluate((el) => el.addEventListener("click", (e) => e.preventDefault(), { once: true }));
    await secondary.tap();
    await page.waitForTimeout(400);
    expect(await bg(secondary)).toBe(resting);
    await ctx.close();
  });

  for (const path of ["/", "/app/overview"]) {
    test(`no fake controls on ${path}: every pointer cursor belongs to a real control`, async ({ page }) => {
      await page.goto(path);
      await page.waitForLoadState("networkidle");
      const fakes = await page.evaluate(() => {
        const real = 'a[href], button, summary, label, input, select, textarea, [role="button"], [role="slider"], [tabindex]:not([tabindex="-1"])';
        return [...document.querySelectorAll<HTMLElement>("body *")]
          .filter((el) => getComputedStyle(el).cursor === "pointer" && !el.closest(real))
          .map((el) => `${el.tagName.toLowerCase()}.${String(el.className).slice(0, 60)}`);
      });
      expect(fakes).toEqual([]);
    });
  }

  test("a busy button gives keyboard focus back when its request settles", async ({ page }) => {
    await page.goto("/app/system");
    await page.waitForLoadState("networkidle");
    await page.route("**/api/health?fresh=1", async (route) => {
      await new Promise((r) => setTimeout(r, 800));
      await route.continue();
    });
    const again = page.getByRole("button", { name: "Check again" }).first();
    await again.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("button", { name: "Checking…" }).first()).toHaveAttribute("aria-busy", "true");
    await expect(page.getByRole("button", { name: "Check again" }).first()).toBeFocused({ timeout: 10_000 });
  });
});


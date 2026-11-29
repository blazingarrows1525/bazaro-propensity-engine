import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

/**
 * The Signal Observatory in WebGL mode (Loop 2). Software WebGL (SwiftShader) so the scene runs
 * in headless Chromium. Pairs with the fallback tests in a11y-responsive, no-webgl and resilience.
 */
test.use({
  viewport: { width: 1440, height: 900 },
  launchOptions: { args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] },
});

const hero = (page: Page) => page.locator("[data-hero-mode]");
const stops = (page: Page) => page.getByRole("group", { name: "Signal Observatory tour stops" });

async function openReady(page: Page) {
  await page.goto("/");
  await expect(hero(page)).toHaveAttribute("data-hero-state", /ready|paused/, { timeout: 30_000 });
}

test.describe("3D hero: Signal Observatory", () => {
  test("five named stops, Pause and Reset are present", async ({ page }) => {
    await openReady(page);
    await expect(stops(page).getByRole("button")).toHaveCount(5);
    for (const name of ["Observe", "Validate", "Understand", "Estimate", "Decide"]) {
      await expect(stops(page).getByRole("button", { name: new RegExp(`of 5: ${name}$`) })).toBeVisible();
    }
    await expect(page.getByRole("button", { name: "Pause" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Reset" })).toBeVisible();
    await expect(hero(page).locator("canvas")).toHaveAttribute("aria-hidden", "true");
  });

  test("choosing a stop updates pressed state, note and progress; Reset returns to stop 1", async ({ page }) => {
    await openReady(page);
    const understand = stops(page).getByRole("button", { name: "Stop 3 of 5: Understand" });
    await understand.click();
    await expect(understand).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByText("Every path can be explained.", { exact: true })).toBeVisible();
    await expect(page.getByText("2 of 5 explored")).toBeVisible();
    await page.getByRole("button", { name: "Reset" }).click();
    await expect(stops(page).getByRole("button", { name: "Stop 1 of 5: Observe" })).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByText("1 of 5 explored")).toBeVisible();
  });

  test("keyboard: arrows and Enter choose a stop", async ({ page }) => {
    await openReady(page);
    await stops(page).getByRole("button", { name: "Stop 1 of 5: Observe" }).focus();
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Enter");
    await expect(stops(page).getByRole("button", { name: "Stop 3 of 5: Understand" })).toHaveAttribute("aria-pressed", "true");
  });

  test("rapid stop changes end on the last one", async ({ page }) => {
    await openReady(page);
    await stops(page).getByRole("button", { name: "Stop 2 of 5: Validate" }).click();
    await stops(page).getByRole("button", { name: "Stop 5 of 5: Decide" }).click({ delay: 0 });
    await page.waitForTimeout(2000);
    await expect(stops(page).getByRole("button", { name: "Stop 5 of 5: Decide" })).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByText("Rank first, then choose how far down to go.", { exact: true })).toBeVisible();
  });

  test("pause is remembered and a stop still moves the camera while paused", async ({ page }) => {
    await openReady(page);
    await page.getByRole("button", { name: "Pause" }).click();
    await page.reload();
    await expect(hero(page)).toHaveAttribute("data-hero-state", "paused", { timeout: 30_000 });
    // the button now names the action it would take; it carries no pressed state (Loop 9 review)
    await expect(page.getByRole("button", { name: "Play" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Play" })).not.toHaveAttribute("aria-pressed");
    await page.waitForTimeout(2600); // let the (instant, paused) first view settle
    // the stop markers become visible in paused mode too, not only after a later frame
    await expect(stops(page).getByRole("button", { name: "Stop 1 of 5: Observe" }).locator("..")).toHaveCSS("opacity", "1");
    // compare the scene only: hide every HTML overlay so a changed button cannot pass for a moved camera
    const sceneOnly = { style: "[data-hero-mode] > *:not(:has(canvas)) { visibility: hidden !important; }" };
    const canvas = hero(page).locator("canvas");
    const before = await canvas.screenshot(sceneOnly);
    await stops(page).getByRole("button", { name: "Stop 4 of 5: Estimate" }).click();
    await page.waitForTimeout(2000);
    const after = await canvas.screenshot(sceneOnly);
    expect(Buffer.compare(before, after)).not.toBe(0);
  });

  test("scrolling the hero away and back keeps the 3D view", async ({ page }) => {
    await openReady(page);
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(1200);
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(hero(page)).toHaveAttribute("data-hero-reason", "ok");
    await expect(hero(page)).toHaveAttribute("data-hero-state", /ready|paused/, { timeout: 30_000 });
  });

  test("the cut-off slider speaks in words and the caveat is shown", async ({ page }) => {
    await openReady(page);
    await stops(page).getByRole("button", { name: "Stop 5 of 5: Decide" }).click();
    const decide = page.locator("#decide");
    const slider = decide.getByRole("slider", { name: "Move the cut-off" });
    await slider.focus();
    await page.keyboard.press("End");
    await expect(slider).toHaveAttribute("aria-valuetext", "Deep into each ranking");
    await expect(decide.getByRole("note")).toContainText(/propensity is not uplift/i);
  });

  test("a stop button opens its chapter and moves focus to the chapter heading", async ({ page }) => {
    await openReady(page);
    await stops(page).getByRole("button", { name: "Stop 3 of 5: Understand" }).click();
    await expect(page.locator("#understand-title")).toBeFocused();
    await expect(page.locator("#understand")).toBeInViewport();
  });

  test("context loss falls back without dropping focus", async ({ page }) => {
    await openReady(page);
    await page.getByRole("button", { name: "Pause" }).focus();
    await page.evaluate(() => {
      const c = document.querySelector<HTMLCanvasElement>("[data-hero-mode] canvas");
      const gl = c?.getContext("webgl2") ?? c?.getContext("webgl");
      gl?.getExtension("WEBGL_lose_context")?.loseContext();
    });
    await expect(hero(page)).toHaveAttribute("data-hero-reason", "context-lost");
    await expect(hero(page)).toHaveAttribute("data-hero-mode", "fallback");
    await expect(page.getByRole("list", { name: "Signal Observatory stops" })).toBeVisible();
    expect(await page.evaluate(() => document.activeElement === document.body)).toBe(false);
  });

  test("no console errors while the scene runs", async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    page.on("pageerror", (e) => errors.push(e.message));
    await openReady(page);
    await stops(page).getByRole("button", { name: "Stop 4 of 5: Estimate" }).click();
    await page.waitForTimeout(2000);
    expect(errors).toEqual([]);
  });

  test("axe finds no serious violations in the hero in WebGL mode", async ({ page }) => {
    await openReady(page);
    const results = await new AxeBuilder({ page }).include("main").withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
    const bad = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
    expect(bad.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`)).toEqual([]);
  });

  for (const [width, height] of [
    [1024, 768],
    [1280, 720],
    [1440, 900],
    [1920, 1080],
  ] as const) {
    test(`the evidence band starts below the scene at first paint (${width}×${height})`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await openReady(page);
      const scene = await hero(page).boundingBox();
      const evidence = await page.locator("#evidence").boundingBox();
      expect(scene && evidence).toBeTruthy();
      expect(evidence!.y).toBeGreaterThanOrEqual(scene!.y + scene!.height);
      const order = await page.locator("[data-chapter]").evaluateAll((els) => els.map((e) => e.getAttribute("data-chapter")));
      expect(order).toEqual(["0", "1", "2", "3", "4"]);
    });
  }

  test("the 3D chunk stays within budget", async ({ page }, info) => {
    const sceneUrls: string[] = [];
    page.on("response", async (r) => {
      if (r.url().endsWith(".js") && (await r.text().catch(() => "")).includes("WebGLRenderer")) sceneUrls.push(r.url());
    });
    await openReady(page);
    expect(sceneUrls.length).toBeGreaterThan(0);
    const sizes = await page.evaluate(
      (urls) =>
        (performance.getEntriesByType("resource") as PerformanceResourceTiming[])
          .filter((e) => urls.includes(e.name))
          .map((e) => e.encodedBodySize),
      sceneUrls,
    );
    const largest = Math.max(...sizes);
    info.annotations.push({ type: "3d-chunk-encoded-bytes", description: String(largest) });
    expect(largest).toBeGreaterThan(0);
    expect(largest).toBeLessThanOrEqual(262_000);
  });
});

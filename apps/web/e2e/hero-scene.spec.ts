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
    await expect(page.getByRole("button", { name: "Open the instrument" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Pause" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Reset" })).toBeVisible();
    await expect(hero(page).locator("canvas")).toHaveAttribute("aria-hidden", "true");
  });

  test("choosing a stop updates pressed state, note and visited ticks; Reset returns to stop 1", async ({ page }) => {
    await openReady(page);
    const understand = stops(page).getByRole("button", { name: "Stop 3 of 5: Understand" });
    await understand.click();
    await expect(understand).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByText(/^Each signal path keeps its history marks/)).toBeVisible();
    await expect(stops(page).locator("[data-visited-tick]")).toHaveCount(1); // stop 1
    await page.getByRole("button", { name: "Reset" }).click();
    await expect(stops(page).getByRole("button", { name: "Stop 1 of 5: Observe" })).toHaveAttribute("aria-pressed", "true");
    await expect(stops(page).locator("[data-visited-tick]")).toHaveCount(0);
  });

  test("the instrument opens into five named parts and closes again, or when a stop is chosen", async ({ page }) => {
    await openReady(page);
    const shown = page.locator('[data-part-tag][data-shown="true"]');
    await expect(shown).toHaveCount(0);
    await page.getByRole("button", { name: "Open the instrument" }).click();
    await expect(hero(page)).toHaveAttribute("data-hero-open", "true");
    await expect(shown).toHaveCount(5);
    await page.waitForTimeout(2600);
    for (const tag of await shown.all()) await expect(tag).toHaveCSS("opacity", "1"); // every part is in frame
    await expect(page.locator("[data-hero-mode] [role=status]")).toContainText("The instrument is open.");
    await page.getByRole("button", { name: "Close the instrument" }).click();
    await expect(shown).toHaveCount(0);
    await page.getByRole("button", { name: "Open the instrument" }).click();
    await stops(page).getByRole("button", { name: "Stop 2 of 5: Validate" }).click();
    await expect(hero(page)).toHaveAttribute("data-hero-open", "false");
    await expect(shown).toHaveCount(1);
  });

  test("a frame costs at most 40 draw calls, whole or open", async ({ page }) => {
    await openReady(page);
    await page.waitForTimeout(2600);
    await page.evaluate(() => {
      const c = document.querySelector<HTMLCanvasElement>("[data-hero-mode] canvas")!;
      const gl = (c.getContext("webgl2") ?? c.getContext("webgl")) as unknown as Record<string, (...a: unknown[]) => unknown>;
      const w = window as unknown as { __draws: number; __frames: number };
      w.__draws = w.__frames = 0;
      for (const m of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced"]) {
        const f = gl[m]!;
        gl[m] = (...a) => (w.__draws++, f.apply(gl, a));
      }
      const clear = gl.clear!;
      gl.clear = (...a) => (w.__frames++, clear.apply(gl, a)); // three clears once per frame
    });
    const perFrame = async () => {
      await page.evaluate(() => Object.assign(window, { __draws: 0, __frames: 0 }));
      await page.waitForTimeout(1500);
      return page.evaluate(() => {
        const w = window as unknown as { __draws: number; __frames: number };
        return { frames: w.__frames, draws: w.__draws / Math.max(1, w.__frames) };
      });
    };
    const whole = await perFrame();
    expect(whole.frames).toBeGreaterThan(3);
    expect(whole.draws).toBeGreaterThan(10);
    expect(whole.draws).toBeLessThanOrEqual(40);
    await page.getByRole("button", { name: "Open the instrument" }).click();
    await page.waitForTimeout(1500);
    expect((await perFrame()).draws).toBeLessThanOrEqual(40);
    await page.getByRole("button", { name: "Pause" }).click();
    // software rendering takes a while to settle the last move
    await expect.poll(async () => (await perFrame()).frames, { message: "a paused, settled scene draws nothing", timeout: 20_000 }).toBe(0);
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
    await expect(page.getByText(/^The gold plane is a cut-off you choose/)).toBeVisible();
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
    // compare the scene only: hide every HTML overlay so a changed button cannot pass for a moved camera
    const sceneOnly = { style: "[data-hero-mode] > *:not(:has(canvas)) { visibility: hidden !important; }" };
    const canvas = hero(page).locator("canvas");
    const before = await canvas.screenshot(sceneOnly);
    await stops(page).getByRole("button", { name: "Stop 4 of 5: Estimate" }).click();
    await page.waitForTimeout(2000);
    const after = await canvas.screenshot(sceneOnly);
    // the part's name is placed in paused mode too, not only after a later frame
    await expect(page.locator('[data-part-tag="estimate"]')).toHaveCSS("opacity", "1");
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

  test("the cut-off slider reads the planner's curve, speaks in words and shows the caveat", async ({ page }) => {
    await openReady(page);
    await stops(page).getByRole("button", { name: "Stop 5 of 5: Decide" }).click();
    const decide = page.locator("#decide");
    const slider = decide.getByRole("slider", { name: /Contact the top \d+% of test offers/ });
    await slider.focus();
    const shown: Record<number, string> = {};
    for (const share of [10, 20, 50]) {
      while ((await slider.inputValue()) !== String(share)) await page.keyboard.press("ArrowRight");
      shown[share] = await decide.locator("[data-reached]").innerText();
      await expect(slider).toHaveAttribute("aria-valuetext", `Top ${share}% of test offers: ${shown[share]} of purchases reached`);
    }
    await page.keyboard.press("End");
    await expect(slider).toHaveAttribute("aria-valuetext", "Top 100% of test offers: 100.0% of purchases reached");
    await expect(decide.getByRole("note").last()).toContainText(/propensity is not uplift/i);
    // the campaign planner shows the same figures for the same shares
    await page.goto("/app/campaign-planner");
    const field = page.getByRole("spinbutton", { name: /Share of test offers to target/ });
    const reached = page.getByText("Share of all purchases reached").locator("xpath=ancestor::div[.//*[@data-metric-value]][1]").locator("[data-metric-value]");
    for (const [share, value] of Object.entries(shown)) {
      await field.fill(share);
      await expect(reached).toHaveText(value);
    }
  });

  test("Reset undoes a drag made on the first view", async ({ page }) => {
    await openReady(page);
    await page.getByRole("button", { name: "Open the instrument" }).click(); // the part names show where the camera is
    await page.waitForTimeout(2500);
    await page.getByRole("button", { name: "Pause" }).click();
    const tag = page.locator('[data-part-tag="observe"]');
    const x = async () => Math.round((await tag.boundingBox())!.x);
    // software rendering under load can go longer than one sample without a frame: ask for a full second of stillness
    const settled = async () => {
      let last = NaN;
      let same = 0;
      await expect.poll(async () => {
        const now = await x();
        same = now === last ? same + 1 : 0;
        last = now;
        return same;
      }, { intervals: [350], timeout: 30_000 }).toBeGreaterThanOrEqual(5);
      return last;
    };
    const before = await settled();
    const box = (await page.locator("[data-hero-mode] canvas").boundingBox())!;
    await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.8);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.8, box.y + box.height * 0.8, { steps: 6 });
    await page.mouse.up();
    const moved = Math.abs((await settled()) - before);
    expect(moved).toBeGreaterThan(20);
    await page.getByRole("button", { name: "Reset" }).click();
    await page.getByRole("button", { name: "Open the instrument" }).click();
    expect(Math.abs((await settled()) - before)).toBeLessThan(moved / 4); // back where it was, give or take the idle sway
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
    test(`the evidence never overlaps the scene (${width}×${height})`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await openReady(page);
      const scene = await hero(page).boundingBox();
      const evidence = await page.locator("#evidence").boundingBox();
      expect(scene && evidence).toBeTruthy();
      expect(evidence!.x + evidence!.width).toBeLessThanOrEqual(scene!.x + scene!.width * 0.2); // beside it: only the faded edge reaches under the text
      const rail = await stops(page).boundingBox();
      expect(rail!.y + rail!.height, "the stop rail is on the first screen").toBeLessThanOrEqual(height);
      expect(rail!.x, "the rail starts right of the text column").toBeGreaterThanOrEqual(evidence!.x + evidence!.width);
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

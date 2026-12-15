import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

/**
 * The landing scroll story (docs/frontend/visual-upgrade/SCROLL_STORYBOARD.md, Loop 3): five chapters
 * drive the Signal Observatory on wide screens; stop buttons open chapters everywhere.
 * Software WebGL (SwiftShader) so the scene runs in headless Chromium.
 */
test.use({
  viewport: { width: 1440, height: 900 },
  launchOptions: { args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] },
});

const CHAPTERS = ["objectives", "validate", "understand", "estimate", "decide"] as const;
const LABELS = ["Observe", "Validate", "Understand", "Estimate", "Decide"] as const;

const hero = (page: Page) => page.locator("[data-hero-mode]");
const stops = (page: Page) => page.getByRole("group", { name: "Signal Observatory tour stops" });
const stopButton = (page: Page, i: number) => stops(page).getByRole("button", { name: `Stop ${i + 1} of 5: ${LABELS[i]}` });
const headerLink = (page: Page, name: string) => page.getByRole("navigation", { name: "Main" }).getByRole("link", { name });

async function openReady(page: Page, path = "/") {
  await page.goto(path);
  await expect(hero(page)).toHaveAttribute("data-hero-state", /ready|paused/, { timeout: 30_000 });
}

/** Put an element's top just above the focus line (45% of the viewport), without smooth scrolling. */
async function bringToLine(page: Page, selector: string, offset = 0) {
  await page.evaluate(
    ([sel, off]) => {
      const el = document.querySelector(sel as string)!;
      const top = window.scrollY + el.getBoundingClientRect().top - window.innerHeight * 0.4 + (off as number);
      window.scrollTo({ top, behavior: "instant" });
    },
    [selector, offset] as const,
  );
}

test.describe("landing scroll story", () => {
  test("scrolling through the chapters sets each stop in order and marks the header link", async ({ page }) => {
    await openReady(page);
    await expect(headerLink(page, "Product")).not.toHaveAttribute("aria-current", "true");
    await bringToLine(page, "#evidence");
    await expect(headerLink(page, "Model evidence")).toHaveAttribute("aria-current", "true");
    for (const [i, id] of CHAPTERS.entries()) {
      await bringToLine(page, `#${id}`);
      await expect(stopButton(page, i)).toHaveAttribute("aria-pressed", "true");
      await expect(headerLink(page, "Product")).toHaveAttribute("aria-current", "true");
    }
  });

  test("a stop button's smooth scroll does not flick the camera through the chapters it passes", async ({ page }) => {
    await openReady(page);
    await page.evaluate(() => {
      const seen: string[] = [];
      (window as unknown as { __pressed: string[] }).__pressed = seen;
      const group = document.querySelector('[aria-label="Signal Observatory tour stops"]')!;
      new MutationObserver((records) => {
        for (const r of records) {
          const el = r.target as HTMLElement;
          if (r.attributeName === "aria-pressed" && el.getAttribute("aria-pressed") === "true") seen.push(el.getAttribute("aria-label") ?? "");
        }
      }).observe(group, { subtree: true, attributes: true, attributeFilter: ["aria-pressed"] });
    });
    await stopButton(page, 4).click();
    await expect(page.locator("#decide")).toBeInViewport();
    await page.waitForTimeout(2500);
    const pressed = await page.evaluate(() => (window as unknown as { __pressed: string[] }).__pressed);
    expect(pressed).toEqual(["Stop 5 of 5: Decide"]);
    await expect(stopButton(page, 4)).toHaveAttribute("aria-pressed", "true");
  });

  test("a chapter taller than the viewport still becomes active", async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 768 });
    await openReady(page);
    const height = await page.locator("#understand").evaluate((el) => el.getBoundingClientRect().height);
    expect(height).toBeGreaterThan(768);
    // the chapter's top is well above the viewport and its bottom well below: no ratio could reach 55%
    await bringToLine(page, "#understand", 500);
    await expect(stopButton(page, 2)).toHaveAttribute("aria-pressed", "true");
  });

  test("the scene stays in view and in step from 768 px up, with one canvas across sizes", async ({ page }) => {
    await openReady(page);
    await expect(page.locator("canvas")).toHaveCount(1);
    await page.setViewportSize({ width: 820, height: 1180 });
    await stopButton(page, 3).click();
    await expect(stopButton(page, 3)).toHaveAttribute("aria-pressed", "true");
    // E-04, M-1: the scene is still on screen above the chapter, and the chapter's heading is not under it
    // (wait for the smooth scroll itself: software rendering can take several seconds over it)
    await expect.poll(async () => (await page.locator("#estimate-title").boundingBox())!.y, { timeout: 15_000 }).toBeLessThan(1100);
    await page.waitForTimeout(500);
    const scene = (await hero(page).boundingBox())!;
    const rail = (await stops(page).boundingBox())!;
    const heading = (await page.locator("#estimate-title").boundingBox())!;
    expect(scene.y).toBeGreaterThanOrEqual(0);
    expect(heading.y).toBeGreaterThanOrEqual(rail.y + rail.height);
    expect(heading.y + heading.height).toBeLessThanOrEqual(1180);
    await expect(stopButton(page, 3)).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("canvas")).toHaveCount(1);
    await page.setViewportSize({ width: 1440, height: 900 });
    await bringToLine(page, "#validate");
    await expect(stopButton(page, 1)).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("canvas")).toHaveCount(1);
  });

  test("a deep link to a chapter shows its stop once the scene is ready", async ({ page }) => {
    await openReady(page, "/#understand");
    await expect(stopButton(page, 2)).toHaveAttribute("aria-pressed", "true");
  });

  test("axe finds no serious violations on the phone layout", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    await expect(page.locator("[data-vignette]").first()).toBeVisible();
    const results = await new AxeBuilder({ page }).include("main").withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
    const bad = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
    expect(bad.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`)).toEqual([]);
  });

  test("taking over a stop button's scroll leaves the stop on the chapter actually being read", async ({ page }) => {
    await page.setViewportSize({ width: 1366, height: 657 });
    await openReady(page);
    await stopButton(page, 4).click();
    await page.waitForTimeout(250);
    // the visitor takes over mid-animation with the mouse wheel, as a real visitor would
    await page.mouse.move(300, 400);
    await page.mouse.wheel(0, -1200);
    // Headless Chromium sometimes lets the smooth scroll carry on past the jump, so assert the real
    // invariant: once scrolling settles, the pressed stop is the chapter on the focus line.
    await expect
      .poll(
        () =>
          page.evaluate(() => {
            const line = window.innerHeight * 0.45;
            const chapters = [...document.querySelectorAll<HTMLElement>("[data-chapter]")];
            const onLine = chapters.find((el) => {
              const r = el.getBoundingClientRect();
              return r.top <= line && r.bottom >= line;
            });
            // in the gap between two chapters the last stop is kept, so either neighbour is right
            const valid = onLine
              ? [onLine]
              : [chapters.filter((el) => el.getBoundingClientRect().bottom < line).pop(), chapters.find((el) => el.getBoundingClientRect().top > line)];
            const pressed = document.querySelector('[aria-label^="Stop "][aria-pressed="true"]')?.getAttribute("aria-label") ?? "";
            const ok = valid.some((el) => el && pressed.startsWith(`Stop ${Number(el.dataset.chapter) + 1} of 5`));
            return ok ? true : `pressed "${pressed}", on the line ${valid.map((el) => el?.dataset.chapter ?? "-").join("/")}, scrollY ${Math.round(window.scrollY)}`;
          }),
        { timeout: 8000 },
      )
      .toBe(true);
  });

  test("on a laptop window the pinned scene and its caption fit on screen", async ({ page }) => {
    await page.setViewportSize({ width: 1366, height: 650 });
    await openReady(page);
    await bringToLine(page, "#understand");
    await expect(stopButton(page, 2)).toHaveAttribute("aria-pressed", "true");
    const caption = page.locator("[data-stop-note]");
    const box = await caption.boundingBox();
    expect(box!.y + box!.height).toBeLessThanOrEqual(650);
  });

  test("section reveals: nothing stays hidden after scrolling, and axe is clean after a full scroll", async ({ page }) => {
    await openReady(page);
    // until the first scroll nothing is faded, so an unscrolled full-page screenshot shows every section
    expect(await page.locator('[data-reveal="pending"]').count()).toBe(0);
    await page.evaluate(() => window.scrollTo({ top: 40, behavior: "instant" }));
    await expect.poll(() => page.locator('[data-reveal="pending"]').count()).toBeGreaterThan(0); // blocks below the fold now wait
    const height = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y <= height; y += 400) {
      await page.evaluate((top) => window.scrollTo({ top, behavior: "instant" }), y);
      await page.waitForTimeout(60);
    }
    await expect(page.locator('[data-reveal="pending"]')).toHaveCount(0);
    // axe measures contrast with opacity: wait until every fade has finished
    await expect
      .poll(() => page.evaluate(() => [...document.querySelectorAll("[data-reveal]")].every((el) => getComputedStyle(el).opacity === "1")))
      .toBe(true);
    const results = await new AxeBuilder({ page }).include("main").withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
    const bad = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
    expect(bad.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`)).toEqual([]);
  });
});

test("section reveals never fade anything under reduced motion", async ({ browser }) => {
  const ctx = await browser.newContext({ reducedMotion: "reduce", viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  await page.goto(process.env.BASE_URL ? `${process.env.BASE_URL}/` : "/");
  await page.waitForLoadState("networkidle");
  await expect(page.locator("[data-reveal]").first()).toBeAttached();
  expect(await page.locator('[data-reveal="pending"]').count()).toBe(0);
  await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }));
  expect(await page.locator('[data-reveal="pending"]').count()).toBe(0);
  await ctx.close();
});


test("under reduced motion each chapter's drawing stands beside its text on a wide screen", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
  const page = await context.newPage();
  await page.goto("/");
  for (const chapter of await page.locator("[data-chapter]").all()) {
    const picture = await chapter.locator("[data-vignette]").boundingBox();
    const heading = await chapter.locator("[data-chapter-heading]").boundingBox();
    if (!picture || !heading) throw new Error("a chapter has no drawing or heading");
    expect(picture.x).toBeGreaterThan(heading.x + heading.width - 1);
    expect(picture.height).toBeGreaterThan(300);
  }
  await context.close();
});

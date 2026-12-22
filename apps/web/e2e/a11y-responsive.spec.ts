import AxeBuilder from "@axe-core/playwright";
import { mkdirSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { ROUTES, WIDTHS } from "./routes";
import { openFolds } from "./stage";

const SHOT_DIR = "screenshots";
const SHOT_WIDTHS = new Set([1440, 390]);

test.describe("accessibility (axe, WCAG 2.2 A/AA rules)", () => {
  for (const r of ROUTES) {
    test(`${r.path} has no serious or critical violations, with its folds closed or open`, async ({ page }) => {
      await page.goto(r.path);
      await page.waitForLoadState("networkidle");
      for (const state of ["closed", "open"]) {
        if (state === "open") await openFolds(page);
        const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
        const bad = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
        expect(bad.map((v) => `folds ${state}: ${v.id}: ${v.help} (${v.nodes.length}) ${v.nodes[0]?.target}`)).toEqual([]);
      }
    });
  }
});

test.describe("responsive: no page-level horizontal overflow", () => {
  mkdirSync(SHOT_DIR, { recursive: true });
  for (const w of WIDTHS) {
    test(`all routes at ${w}px`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: w <= 430 ? 844 : 900 });
      for (const r of ROUTES) {
        await page.goto(r.path);
        await page.waitForLoadState("networkidle");
        if (SHOT_WIDTHS.has(w)) await page.screenshot({ path: `${SHOT_DIR}/${r.name}-${w}.png` });
        await openFolds(page);
        const { scroll, client, culprits } = await page.evaluate(() => {
          const W = document.documentElement.clientWidth;
          const clipped = (el: Element) => {
            for (let p = el.parentElement; p; p = p.parentElement) {
              if (["auto", "hidden", "scroll"].includes(getComputedStyle(p).overflowX)) return true;
            }
            return false;
          };
          const culprits = [...document.querySelectorAll("body *")]
            .filter((el) => el.getBoundingClientRect().right > W + 1 && !clipped(el))
            .slice(0, 5)
            .map((el) => `${el.tagName.toLowerCase()} "${(el.textContent ?? "").trim().slice(0, 40)}"`);
          return { scroll: document.documentElement.scrollWidth, client: W, culprits };
        });
        expect(scroll, `${r.path} overflows at ${w}px: ${culprits.join("; ")}`).toBeLessThanOrEqual(client + 1);
      }
    });
  }
});

// WCAG 1.4.4 Resize Text: text at 200 % stays readable with no sideways scrolling (desktop width).
test.describe("text resized to 200 %", () => {
  for (const r of ROUTES) {
    test(`${r.path} has no horizontal overflow and keeps its heading`, async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 900 });
      await page.goto(r.path);
      await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
      await page.waitForTimeout(200);
      const { scroll, client } = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, client: document.documentElement.clientWidth }));
      expect(scroll, r.path).toBeLessThanOrEqual(client + 1);
      // a clipped container hides what runs past it without any scroll, so check the controls themselves
      const offScreen = await page.evaluate(() =>
        [...document.querySelectorAll<HTMLElement>("main a, main button, main input, main select, main summary")]
          .filter((el) => el.checkVisibility() && !el.closest("[role=region], .sr-only"))
          .map((el) => ({ name: (el.getAttribute("aria-label") ?? el.innerText).trim().slice(0, 40), r: el.getBoundingClientRect() }))
          .filter(({ r }) => r.width > 2 && (r.left < -1 || r.right > document.documentElement.clientWidth + 1))
          .map(({ name, r }) => `${name}: ${Math.round(r.left)} to ${Math.round(r.right)}`),
      );
      expect(offScreen, `${r.path}: controls off the side of the page`).toEqual([]);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    });
  }
});

test.describe("mobile navigation", () => {
  test("drawer opens, traps focus, closes on Escape and returns focus", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/app/overview");
    const trigger = page.getByRole("button", { name: "Open navigation menu" });
    await trigger.click();
    const dialog = page.getByRole("dialog", { name: "Bazaro workspace" });
    await expect(dialog).toBeVisible();
    for (let i = 0; i < 15; i++) await page.keyboard.press("Tab");
    expect(await dialog.evaluate((d) => d.contains(document.activeElement))).toBe(true);
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
  });

  test("navigating from the drawer closes it", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/app/overview");
    await page.getByRole("button", { name: "Open navigation menu" }).click();
    await page.getByRole("dialog").getByRole("link", { name: /Plan a campaign/ }).click();
    await expect(page).toHaveURL(/campaign-planner/);
    await expect(page.getByRole("dialog")).toBeHidden();
  });
});

test.describe("drawer and popover motion (Loop 4)", () => {
  test("under reduced motion the drawer does not animate", async ({ browser }) => {
    const ctx = await browser.newContext({ reducedMotion: "reduce", viewport: { width: 390, height: 844 } });
    const page = await ctx.newPage();
    await page.goto(process.env.BASE_URL ? `${process.env.BASE_URL}/app/overview` : "/app/overview");
    await page.getByRole("button", { name: "Open navigation menu" }).click();
    const dialog = page.getByRole("dialog", { name: "Bazaro workspace" });
    await expect(dialog).toBeVisible();
    const duration = await dialog.evaluate((d) => getComputedStyle(d).animationDuration);
    expect(["0s", "1e-05s", "0.01ms"]).toContain(duration);
    await ctx.close();
  });

  test("the drawer slides in when motion is allowed, and still closes on Escape", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/app/overview");
    const trigger = page.getByRole("button", { name: "Open navigation menu" });
    await trigger.click();
    const dialog = page.getByRole("dialog", { name: "Bazaro workspace" });
    expect(await dialog.evaluate((d) => getComputedStyle(d).animationName)).toMatch(/sheet-in/);
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
  });

  test("a definition popover opens with motion, closes on Escape and returns focus to its button", async ({ page }) => {
    await page.goto("/app/overview");
    const trigger = page.getByRole("button", { name: /^Definition of / }).first();
    await trigger.click();
    await expect(trigger).toHaveAttribute("data-state", "open");
    const pop = page.getByRole("dialog").first();
    await expect(pop).toBeVisible();
    expect(await pop.evaluate((d) => getComputedStyle(d).animationName)).toMatch(/pop-in/);
    await page.keyboard.press("Escape");
    await expect(pop).toBeHidden();
    await expect(trigger).toBeFocused();
  });
});

test.describe("phones", () => {
  test("the picture comes before the supporting text, with no sideways scroll (G-16)", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    const picture = (await page.locator('[data-stage-slot="haul"]').boundingBox())!;
    const copy = (await page.getByText(/Which households will pick/).boundingBox())!;
    expect(picture.y).toBeLessThan(copy.y);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  });

  test("on a phone the workspace opens with a still picture, and 3D code comes only when a chart comes near", async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    const loaded: string[] = [];
    page.on("response", async (r) => {
      if (r.url().endsWith(".js") && (await r.text().catch(() => "")).includes("WebGLRenderer")) loaded.push(r.url());
    });
    await page.goto(`${process.env.BASE_URL ?? "http://localhost:3000"}/app/target-a`);
    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(2200);
    expect(loaded).toEqual([]);
    await expect(page.locator(".stage-canvas")).toHaveCount(0);
    const picture = page.locator('[data-stage-slot="trio"] img');
    await expect(picture).toBeVisible();
    expect(await picture.evaluate((e: HTMLImageElement) => e.naturalWidth)).toBeGreaterThan(0);
    await page.locator("#ranking [aria-roledescription=chart]").scrollIntoViewIfNeeded();
    await expect.poll(() => loaded.length, { message: "the chart asks for it" }).toBeGreaterThan(0);
    await expect(page.locator(".stage-canvas"), "the groceries in the header stay a picture").toHaveCount(0);
    await ctx.close();
  });
});

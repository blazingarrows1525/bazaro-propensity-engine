import AxeBuilder from "@axe-core/playwright";
import { mkdirSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { ROUTES, WIDTHS } from "./routes";

const SHOT_DIR = "screenshots";
const SHOT_WIDTHS = new Set([1440, 390]);

test.describe("accessibility (axe, WCAG 2.2 A/AA rules)", () => {
  for (const r of ROUTES) {
    test(`${r.path} has no serious or critical violations`, async ({ page }) => {
      await page.goto(r.path);
      await page.waitForLoadState("networkidle");
      const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
      const bad = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
      expect(bad.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`)).toEqual([]);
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
        if (SHOT_WIDTHS.has(w)) await page.screenshot({ path: `${SHOT_DIR}/${r.name}-${w}.png` });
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
    await page.getByRole("dialog").getByRole("link", { name: /Campaign planner/ }).click();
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

test.describe("3D hero fallbacks", () => {
  test("reduced motion keeps the static fallback and mounts no canvas", async ({ browser }) => {
    const ctx = await browser.newContext({ reducedMotion: "reduce", viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    await page.goto(process.env.BASE_URL ? `${process.env.BASE_URL}/` : "/");
    const hero = page.locator("[data-hero-mode]");
    await expect(hero).toHaveAttribute("data-hero-reason", "reduced-motion");
    await expect(hero).toHaveAttribute("data-hero-mode", "fallback");
    await expect(page.locator("canvas")).toHaveCount(0);
    // no smooth scrolling and a small picture at the start of each chapter instead of the live scene
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior)).toBe("auto");
    await expect(page.locator("[data-vignette]")).toHaveCount(5);
    for (const v of await page.locator("[data-vignette]").all()) await expect(v).toBeVisible();
    await ctx.close();
  });

  test("phones see the picture before the supporting text, with no sideways scroll (G-16)", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    const picture = await page.locator("[data-hero-mode]").boundingBox();
    const copy = await page.locator("[data-hero-copy]").boundingBox();
    expect(picture!.y).toBeLessThan(copy!.y);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  });

  test("small screens use the static fallback", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    await expect(page.locator("[data-hero-mode]")).toHaveAttribute("data-hero-reason", "small-screen");
    await expect(page.locator("canvas")).toHaveCount(0);
  });

  test("the 3D chunk loads only on the landing page", async ({ page }) => {
    const chunks: string[] = [];
    page.on("response", async (r) => {
      if (r.url().endsWith(".js")) chunks.push(await r.text().catch(() => ""));
    });
    await page.goto("/app/target-a");
    await page.waitForLoadState("networkidle");
    expect(chunks.some((c) => c.includes("WebGLRenderer"))).toBe(false);
  });
});

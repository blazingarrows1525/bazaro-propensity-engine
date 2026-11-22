import { expect, test, type Page } from "@playwright/test";
import { ROUTES } from "./routes";

function trackErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  return errors;
}

test.describe("every route renders real content", () => {
  for (const r of ROUTES) {
    test(`${r.path}`, async ({ page }) => {
      const errors = trackErrors(page);
      const res = await page.goto(r.path);
      expect(res?.status()).toBe(200);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(r.h1);
      // values (table cells, metric values, chart text) must never show NaN, undefined or [object Object]
      const values = await page.locator("td, dd, p.tabular, .tabular, svg text").allTextContents();
      expect(values.filter((v) => /NaN|undefined|\[object Object\]/.test(v))).toEqual([]);
      expect(errors, errors.join("\n")).toEqual([]);
    });
  }

  test("unknown routes get the 404 page", async ({ page }) => {
    const res = await page.goto("/app/nope");
    expect(res?.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("This page does not exist");
  });
});

test.describe("landing page", () => {
  test("CTAs lead to the workspace and the methodology", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: /Explore the workspace/ }).click();
    await expect(page).toHaveURL(/\/app\/overview$/);
    await page.goto("/");
    await page.getByRole("link", { name: /Read the methodology/ }).click();
    await expect(page).toHaveURL(/\/methodology$/);
  });

  test("evidence numbers come from the export and are labelled REAL", async ({ page }) => {
    await page.goto("/");
    const evidence = page.locator("#evidence");
    await expect(evidence).toContainText("8.40×");
    await expect(evidence).toContainText("6.43×");
    await expect(evidence).toContainText("REAL");
    await expect(page.locator("body")).not.toContainText(/12 million|600 stores/);
  });

  test("the hero visual never hides the text and has a fallback", async ({ page }) => {
    await page.goto("/");
    const hero = page.locator("[data-hero-mode]");
    await expect(hero).toBeVisible();
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByRole("link", { name: /Explore the workspace/ })).toBeVisible();
  });
});

test.describe("workspace navigation", () => {
  test("sidebar links navigate and mark the current page", async ({ page }) => {
    await page.goto("/app/overview");
    const nav = page.getByRole("navigation", { name: "Workspace" });
    await nav.getByRole("link", { name: /Target A — Trade-up/ }).click();
    await expect(page).toHaveURL(/\/app\/target-a$/);
    await expect(nav.locator('[aria-current="page"]')).toContainText("Target A");
    await nav.getByRole("link", { name: /Target B — Membership/ }).click();
    await expect(nav.locator('[aria-current="page"]')).toContainText("SYNTHETIC");
  });

  test("skip link moves focus to the main content", async ({ page }) => {
    await page.goto("/app/overview");
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "Skip to content" })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.locator("main#main")).toBeFocused();
  });
});

test.describe("provenance", () => {
  test("Target B shows SYNTHETIC above the first metric and in its KPIs", async ({ page }) => {
    await page.goto("/app/target-b");
    const banner = page.getByRole("note", { name: "Synthetic data notice" }).first();
    await expect(banner).toBeVisible();
    const bannerBox = await banner.boundingBox();
    const metricBox = await page.getByText("PR-AUC ÷ base rate").first().boundingBox();
    expect(bannerBox!.y).toBeLessThan(metricBox!.y);
    await expect(page.locator("main")).toContainText("SYNTHETIC · 95% CI");
  });

  test("overview keeps the targets in separate, labelled panels", async ({ page }) => {
    await page.goto("/app/overview");
    await expect(page.getByRole("heading", { name: "Target A — premium trade-up" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Target B — Bazaro Plus membership" })).toBeVisible();
    await expect(page.locator("main")).toContainText("propensity is not uplift");
  });

  test("data lineage keeps X5 separate", async ({ page }) => {
    await page.goto("/app/data-quality");
    await expect(page.getByText("X5 RetailHero → a separate external uplift study; never joined to dunnhumby.")).toBeVisible();
  });

  test("Target A labels the premium definition as undecided and the sensitivity as validation-only", async ({ page }) => {
    await page.goto("/app/target-a");
    await expect(page.getByText(/the premium definition is not decided/)).toBeVisible();
    await expect(page.getByRole("heading", { name: /Premium-definition sensitivity \(validation fold\)/ })).toBeVisible();
  });

  test("charts have data tables", async ({ page }) => {
    await page.goto("/app/target-a");
    const first = page.locator("figure details").first();
    await first.locator("summary").click();
    await expect(first.getByRole("table")).toBeVisible();
  });
});

test.describe("campaign planner", () => {
  test("the slider and number field change the estimate; the caveat stays", async ({ page }) => {
    await page.goto("/app/campaign-planner");
    await expect(page.getByText(/not a causal estimate of coupon impact/).first()).toBeVisible();
    const reached = page.getByText("Share of all purchases reached").locator("..").locator("..");
    await expect(reached).toContainText("64.3%");
    const field = page.getByLabel("Share of test offers to target (top-scored first)");
    await field.fill("30");
    await expect(reached).not.toContainText("64.3%");
    const slider = page.getByRole("slider", { name: /Share of offers to target/ });
    await slider.focus();
    await page.keyboard.press("ArrowRight");
    await expect(field).toHaveValue("31");
    await page.getByRole("button", { name: "Reset to 10%" }).click();
    await expect(reached).toContainText("64.3%");
  });
});

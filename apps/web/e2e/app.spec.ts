import { expect, test, type Page } from "@playwright/test";
import { ROUTES } from "./routes";
import { openFolds } from "./stage";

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
      await openFolds(page); // what is behind a click counts too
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
  // §17.4 "Initial page text/CTA is visible before WebGL loads" (Loop 9 final audit): the server HTML,
  // before any script runs, already holds the headline and both calls to action, and no canvas.
  test("the headline and both calls to action arrive in the server HTML, before any script or WebGL", async ({ request }) => {
    const html = await (await request.get("/")).text();
    expect(html).toContain("Turn retail signals into sharper campaign decisions.");
    expect(html).toContain('href="/app/overview"');
    expect(html).toContain("Explore the workspace");
    expect(html).toContain('href="/methodology"');
    expect(html).toContain("Read the methodology");
    expect(html).not.toContain("<canvas");
  });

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

  test("the Target A and Target B cards open their workspace pages (G-07)", async ({ page }) => {
    for (const [name, url] of [
      ["Target A — premium trade-up", /\/app\/target-a$/],
      ["Target B — membership signup", /\/app\/target-b$/],
    ] as const) {
      await page.goto("/");
      const card = page.locator("#objectives article").filter({ has: page.getByRole("link", { name }) });
      await expect(card).toHaveCount(1);
      // the whole card is the hit area: click near its bottom edge, away from the title
      await card.scrollIntoViewIfNeeded();
      const box = (await card.boundingBox())!;
      await page.mouse.click(box.x + box.width / 2, box.y + box.height - 12);
      await expect(page).toHaveURL(url);
    }
    await page.goto("/");
    await expect(page.locator("#objectives").getByText("SYNTHETIC").first()).toBeVisible();
  });

  test("the opening scene never hides the text", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator('[data-stage-slot="haul"]')).toBeVisible();
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByRole("link", { name: /Explore the workspace/ })).toBeVisible();
  });
});

test.describe("workspace refinement (Loop 5)", () => {
  test("each overview panel shows its chart and its three measures side by side where there is room, and nothing spills", async ({ page }) => {
    for (const viewport of [{ width: 1440, height: 900 }, { width: 720, height: 900 }]) {
      await page.setViewportSize(viewport);
      await page.goto("/app/overview");
      const panels = await page.evaluate(() =>
        [...document.querySelectorAll("main .panel")]
          .filter((p) => p.querySelector("[data-goal]"))
          .map((p) => {
            const [chart, goals] = [p.querySelector("[aria-roledescription=chart]")!.getBoundingClientRect(), [...p.querySelectorAll("[data-goal]")].map((g) => g.getBoundingClientRect())];
            return { goals: goals.length, beside: goals[0]!.left >= chart.right, spills: [...p.querySelectorAll("[data-goal]")].filter((g) => g.scrollWidth > g.clientWidth + 1).length };
          }),
      );
      expect(panels, `${viewport.width}px`).toEqual(Array(2).fill({ goals: 3, beside: viewport.width === 1440, spills: 0 }));
    }
  });
});

test.describe("workspace transitions (Loop 5)", () => {
  test("the first page is never faded in (that held back the largest paint), so its content is fully visible at once", async ({ page }) => {
    await page.goto("/app/overview");
    const wrapper = page.locator("main [data-page]");
    await expect(wrapper).not.toHaveClass(/page-in/);
    expect(await wrapper.evaluate((el) => getComputedStyle(el).opacity)).toBe("1");
  });

  test("a page change fades the new page in, and the sidebar still collapses and expands", async ({ page }) => {
    await page.goto("/app/overview");
    await page.getByRole("navigation", { name: "Workspace" }).getByRole("link", { name: /Plan a campaign/ }).click();
    await expect(page).toHaveURL(/campaign-planner/);
    expect(await page.locator("main .page-in").evaluate((el) => getComputedStyle(el).animationName)).toBe("page-in");
    const toggle = page.getByRole("button", { name: "Collapse sidebar" });
    await toggle.click();
    await expect(page.getByRole("button", { name: "Expand sidebar" })).toHaveAttribute("aria-expanded", "false");
    await page.getByRole("button", { name: "Expand sidebar" }).click();
    await expect(page.getByRole("button", { name: "Collapse sidebar" })).toHaveAttribute("aria-expanded", "true");
  });

  test("under reduced motion nothing fades or slides", async ({ browser }) => {
    const ctx = await browser.newContext({ reducedMotion: "reduce", viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    await page.goto(process.env.BASE_URL ? `${process.env.BASE_URL}/app/overview` : "/app/overview");
    await page.getByRole("navigation", { name: "Workspace" }).getByRole("link", { name: /Plan a campaign/ }).click();
    await expect(page).toHaveURL(/campaign-planner/);
    expect(await page.locator("main .page-in").evaluate((el) => getComputedStyle(el).animationName)).toBe("none");
    const aside = page.locator("#workspace-sidebar");
    expect(["0s", "1e-05s"]).toContain(await aside.evaluate((el) => getComputedStyle(el).transitionDuration));
    await ctx.close();
  });
});

test.describe("workspace navigation", () => {
  test("sidebar links navigate and mark the current page", async ({ page }) => {
    await page.goto("/app/overview");
    const nav = page.getByRole("navigation", { name: "Workspace" });
    await nav.getByRole("link", { name: /Own-brand model/ }).click();
    await expect(page).toHaveURL(/\/app\/target-a$/);
    await expect(nav.locator('[aria-current="page"]')).toContainText("Target A");
    await nav.getByRole("link", { name: /Membership model/ }).click();
    await expect(nav.locator('[aria-current="page"]')).toContainText("SYNTHETIC");
  });

  test("the four pages about the method share one menu entry, and their tabs lead from one to the next", async ({ page }) => {
    await page.goto("/app/overview");
    const nav = page.getByRole("navigation", { name: "Workspace" });
    await nav.getByRole("link", { name: "How it works" }).click();
    const tabs = page.getByRole("navigation", { name: "How it works" });
    for (const [name, url, h1] of [
      ["What drives a score", /\/app\/explainability$/, "What drives a score"],
      ["The method", /\/methodology$/, "How the evidence is built, and where it stops"],
      ["Data checks", /\/app\/data-quality$/, "Data checks"],
      ["System", /\/app\/system$/, "System"],
    ] as const) {
      await tabs.getByRole("link", { name }).click();
      await expect(page).toHaveURL(url);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(h1);
      await expect(tabs.getByRole("link", { name })).toHaveAttribute("aria-current", "page");
      await expect(nav.getByRole("link", { name: "How it works" })).toHaveAttribute("aria-current", /page|true/);
    }
  });

  test("deep links with query strings, back and forward work", async ({ page }) => {
    await page.goto("/app/overview?utm=%3Cscript%3Ex%3C%2Fscript%3E");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Overview");
    await page.getByRole("navigation", { name: "Workspace" }).getByRole("link", { name: /Plan a campaign/ }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Plan a campaign");
    await page.goBack();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Overview");
    await page.goForward();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Plan a campaign");
    await page.goto("/app/");
    await expect(page).toHaveURL(/\/app\/overview$/);
  });

  test("every keyboard focus stop shows a visible indicator", async ({ page }) => {
    for (const path of ["/", "/app/overview", "/app/campaign-planner", "/app/scoring"]) {
      await page.goto(path);
      const missing: string[] = [];
      for (let i = 0; i < 30; i++) {
        await page.keyboard.press("Tab");
        const info = await page.evaluate(() => {
          const el = document.activeElement as HTMLElement | null;
          if (!el || el === document.body) return null;
          const cs = getComputedStyle(el);
          const visible = (cs.outlineStyle !== "none" && parseFloat(cs.outlineWidth) > 0) || cs.boxShadow !== "none";
          return { visible, label: `${el.tagName.toLowerCase()} ${(el.getAttribute("aria-label") ?? el.textContent ?? "").trim().slice(0, 30)}` };
        });
        if (info && !info.visible) missing.push(info.label);
      }
      expect(missing, path).toEqual([]);
    }
  });

  test("skip link moves focus to the main content", async ({ page }) => {
    await page.goto("/app/overview");
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "Skip to content" })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.locator("main#main")).toBeFocused();
  });
});

test("the section links jump to their section and follow the reader", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/app/target-a");
  const links = page.getByRole("navigation", { name: "On this page" });
  await links.getByRole("link", { name: "Campaign waves" }).click();
  await expect(page).toHaveURL(/#rolling$/);
  await expect(page.locator("#rolling")).toBeInViewport();
  await expect(links.getByRole("link", { name: "Campaign waves" })).toHaveAttribute("aria-current", "location");
  await page.locator("#limits").scrollIntoViewIfNeeded();
  await expect(links.getByRole("link", { name: "Limits" })).toHaveAttribute("aria-current", "location");
});

test("on a short window the sidebar follows the reader down and is whole again back at the top", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto("/app/target-a");
  const first = page.getByRole("navigation", { name: "Workspace" }).getByRole("link", { name: "Overview" });
  await expect(first).toBeInViewport({ ratio: 1 });
  await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }));
  await expect(page.getByRole("navigation", { name: "On this page" }).getByRole("link", { name: "Limits" })).toBeInViewport({ ratio: 1 });
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await expect(first).toBeInViewport({ ratio: 1 });
});

test.describe("provenance", () => {
  test("Target B shows SYNTHETIC above the first metric and in its KPIs", async ({ page }) => {
    await page.goto("/app/target-b");
    const banner = page.getByRole("note", { name: "Synthetic data notice" }).first();
    await expect(banner).toBeVisible();
    const bannerBox = await banner.boundingBox();
    const metricBox = await page.getByText("PR-AUC ÷ base rate").first().boundingBox();
    expect(bannerBox!.y).toBeLessThan(metricBox!.y);
    // each measure says it again, and its interval is there
    const measures = page.locator("#kpis [data-goal]");
    await expect(measures).toHaveCount(3);
    for (const m of await measures.all()) await expect(m).toContainText(/SYNTHETIC/);
    await expect(page.locator("#kpis")).toContainText("95%");
  });

  test("overview keeps the targets in separate, labelled panels", async ({ page }) => {
    await page.goto("/app/overview");
    const [a, b] = [page.getByRole("region", { name: /buys the own brand/ }), page.getByRole("region", { name: /Simulated members/ })];
    await expect(a).toContainText("Target A, premium trade-up");
    await expect(a).toContainText("REAL");
    await expect(a).not.toContainText("SYNTHETIC");
    await expect(b).toContainText("Target B, membership signup");
    await expect(b.getByRole("note", { name: "Synthetic data notice" })).toBeVisible();
    await expect(page.locator("main")).toContainText("propensity is not uplift");
  });

  test("a lineage part says what feeds it and what it feeds, by keyboard too", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/app/data-quality");
    const drawing = page.getByRole("region", { name: "Data lineage diagram" });
    await drawing.getByRole("button", { name: /Target B labels/ }).focus();
    await expect(page.locator("p:visible", { hasText: "Made from: Real households + behaviour and Membership process." })).toBeVisible();
    await drawing.getByRole("button", { name: /X5 RetailHero/ }).focus();
    await expect(page.locator("p:visible", { hasText: "never joined to dunnhumby." }).first()).toBeVisible();
  });

  test("data lineage keeps X5 separate", async ({ page }) => {
    await page.goto("/app/data-quality");
    await expect(page.getByText("X5 RetailHero → a separate external uplift study; never joined to dunnhumby.")).toBeVisible();
  });

  test("Target A labels the premium definition as undecided and the sensitivity as validation-only", async ({ page }) => {
    await page.goto("/app/target-a");
    await expect(page.getByText(/the premium definition is not decided/)).toBeVisible();
    await expect(page.locator("#premium").getByRole("note").filter({ hasText: /sensitivity analysis, not test metrics/ })).toBeVisible();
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
    const reached = page.locator("[data-reach]");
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

  // BUG-01: the field can be cleared and retyped; invalid values are flagged, not clamped
  test("the number field can be cleared and retyped with the keyboard", async ({ page }) => {
    await page.goto("/app/campaign-planner");
    const field = page.getByLabel("Share of test offers to target (top-scored first)");
    await field.click();
    await page.keyboard.press("End");
    await page.keyboard.press("Backspace");
    await page.keyboard.press("Backspace");
    await expect(field).toHaveValue("");
    await page.keyboard.type("25");
    await expect(field).toHaveValue("25");
    await expect(page.getByRole("slider", { name: /Share of offers to target/ })).toHaveValue("25");
    await field.fill("250");
    await expect(field).toHaveAttribute("aria-invalid", "true");
    await expect(page.getByText("Enter a whole number from 1 to 100. Still showing 25%.")).toBeVisible();
    await field.blur();
    await expect(field).toHaveValue("25");
  });
});

import { devices, expect, test, type Page } from "@playwright/test";
import { centre, openFolds, openLive, slot, SOFTWARE_GL } from "./stage";

/**
 * Loop 8 visual QA (docs/frontend/audit/VISUAL_QA_AUDIT.md): one test per finding the fix pass closed,
 * named by its ID (V-nn from the independent reviewer, A-nn from the real-GPU pass).
 * Software WebGL (SwiftShader) so the scene runs in headless Chromium.
 */
test.use({
  viewport: { width: 1440, height: 900 },
  launchOptions: SOFTWARE_GL,
});

test.describe("hero and 3D", () => {
  test("A-01: visiting each scene for the first time compiles no new WebGL program", async ({ page }) => {
    test.setTimeout(120_000);
    await openLive(page);
    await page.waitForTimeout(1500);
    await page.evaluate(() => {
      const gl = document.querySelector<HTMLCanvasElement>(".stage-canvas")!.getContext("webgl2") as unknown as Record<string, (...a: unknown[]) => unknown>;
      const w = window as unknown as { __compiled: number };
      w.__compiled = 0;
      for (const m of ["linkProgram", "compileShader"]) {
        const f = gl[m]!;
        gl[m] = (...a: unknown[]) => (w.__compiled++, f.apply(gl, a));
      }
    });
    for (const name of ["bars", "belt", "layers", "stands", "queue", "finale"]) {
      await centre(page, `[data-stage-slot="${name}"]`);
      await page.waitForTimeout(1200);
    }
    expect(await page.evaluate(() => (window as unknown as { __compiled: number }).__compiled)).toBe(0);
  });

  for (const [width, height] of [[1366, 768], [1280, 720], [1440, 900]] as const) {
    test(`V-03: at ${width}×${height} Pause stays on screen and uncovered from the top of the page to the end`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await openLive(page);
      const pause = page.getByRole("button", { name: "Pause motion" });
      const end = await page.evaluate(() => document.documentElement.scrollHeight);
      for (let y = 0; y < end; y += height) {
        await page.evaluate((top) => window.scrollTo({ top, behavior: "instant" }), y);
        await page.waitForTimeout(80);
        const free = await pause.evaluate((b) => {
          const r = b.getBoundingClientRect();
          const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
          return r.top >= 0 && r.bottom <= innerHeight && (hit === b || b.contains(hit));
        });
        expect(free, `at ${y} px`).toBe(true);
      }
    });
  }

  test("V-15: under reduced motion every scene is a still picture in its own place", async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
    const page = await context.newPage();
    await page.goto("/");
    await expect(page.locator("canvas")).toHaveCount(0);
    for (const name of ["haul", "bars", "belt", "layers", "stands", "queue", "finale"]) {
      const pictures = slot(page, name).locator("img");
      await expect(pictures).toHaveCount(name === "stands" ? 2 : 1); // real and simulated never share a picture
      for (const picture of await pictures.all()) {
        await picture.scrollIntoViewIfNeeded();
        await expect.poll(() => picture.evaluate((e: HTMLImageElement) => e.complete && e.naturalWidth > 0), name).toBe(true);
        await expect(picture).toHaveCSS("opacity", "1");
      }
    }
    await context.close();
  });

  // A phone's browser viewport, not its screen: an iPhone 13 screen is 390 × 844, its Safari viewport
  // 390 × 664 (Playwright's device descriptor). Loop 8 measured at the screen size by mistake (Loop 9 review).
  const PHONE = { viewport: { width: 390, height: 664 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true };

  test("V-07: on a phone the picture stays above the calls to action and the supporting text", async ({ browser }) => {
    const context = await browser.newContext(PHONE);
    const page = await context.newPage();
    await page.goto("/");
    const cta = (await page.getByRole("link", { name: /Explore the workspace/ }).boundingBox())!;
    const picture = (await slot(page, "haul").boundingBox())!;
    const copy = (await page.getByText(/Which households will pick/).boundingBox())!;
    expect(picture.y).toBeLessThan(cta.y);
    expect(cta.y).toBeLessThan(copy.y);
    await context.close();
  });

  // The owner's choice of 2026-11-29 stands in the new design: the picture takes only the room that is left, so the
  // main call to action fits the first screen of common phones' browser viewports (Playwright's device descriptors).
  for (const [name, width, height] of [["iPhone 13", 390, 664], ["iPhone 15", 393, 659], ["iPhone 14 Pro Max", 430, 740], ["Pixel 7", 412, 839], ["Galaxy S9+", 320, 658]] as const) {
    test(`V-07: a phone shows the main call to action on the first screen (${name}, ${width}×${height})`, async ({ browser }) => {
      const context = await browser.newContext({ ...PHONE, viewport: { width, height } });
      const page = await context.newPage();
      await page.goto("/");
      const cta = await page.getByRole("link", { name: /Explore the workspace/ }).boundingBox();
      expect(cta && cta.y + cta.height).toBeLessThanOrEqual(height);
      const picture = (await slot(page, "haul").boundingBox())!;
      // (at 320 px it is already as tall as its proportions allow)
      expect(picture.height, "and the picture takes all the room above it").toBeGreaterThan(Math.min(250, width * 0.73));
      // the button that starts or stops the motion is always there, and never on the main one
      const play = (await page.getByRole("button", { name: /^(Play 3D scene|Pause motion)$/ }).boundingBox({ timeout: 30_000 }))!;
      if (width >= 360) expect(play.x, "Play is beside the main button").toBeGreaterThanOrEqual(cta!.x + cta!.width);
      await context.close();
    });
  }

  // Every phone in Playwright's device list, portrait, at least 560 px tall (that leaves out the 2013 Lumia 520
  // and fold-phone cover screens): the main call to action ends on the first screen. One test, so a failure
  // names every phone that misses, with how far.
  test("V-07: every phone in Playwright's device list shows the main call to action on the first screen", async ({ browser }) => {
    test.setTimeout(180_000);
    const sizes = new Map<string, string>();
    for (const [name, d] of Object.entries(devices)) {
      const { width, height } = d.viewport;
      if (d.isMobile && !/landscape/i.test(name) && width < 768 && height >= 560) sizes.set(`${width}×${height}`, sizes.get(`${width}×${height}`) ?? name);
    }
    const context = await browser.newContext({ ...PHONE });
    const page = await context.newPage();
    const missed: string[] = [];
    for (const [size, name] of sizes) {
      const [width, height] = size.split("×").map(Number) as [number, number];
      await page.setViewportSize({ width, height });
      await page.goto("/");
      const cta = await page.getByRole("link", { name: /Explore the workspace/ }).boundingBox();
      const bottom = Math.ceil((cta?.y ?? 0) + (cta?.height ?? Infinity));
      if (bottom > height) missed.push(`${name} ${size}: ends at ${bottom}`);
    }
    expect(sizes.size).toBeGreaterThan(30);
    expect(missed).toEqual([]);
    await context.close();
  });
});

/** Open a workspace page at a size with every fold open, and scroll through it, so every deferred chart has rendered. */
async function openCharts(browser: import("@playwright/test").Browser, path: string, width: number, height: number, touch = false) {
  const context = await browser.newContext({ viewport: { width, height }, hasTouch: touch, isMobile: touch });
  const page = await context.newPage();
  await page.goto(path);
  await openFolds(page);
  await page.evaluate(async () => {
    for (let y = 0; y < document.documentElement.scrollHeight; y += 400) {
      window.scrollTo({ top: y, behavior: "instant" });
      await new Promise((r) => setTimeout(r, 100));
    }
    window.scrollTo({ top: 0, behavior: "instant" });
  });
  return { context, page };
}
const chartFigure = (page: Page, title: RegExp) => page.locator("figure").filter({ has: page.getByRole("heading", { name: title }) });
/** the bars of the ranked list on Target A: the 3D chart in its flat view, showing the lift */
async function liftBars(page: Page) {
  const fig = page.locator("#ranking > figure");
  await fig.getByText("Times the average", { exact: true }).click();
  await fig.getByRole("button", { name: "Flat view" }).click();
  return fig;
}

test.describe("charts", () => {
  for (const [width, height, touch] of [[1440, 900, false], [390, 844, true]] as const) {
    test(`V-01: the labels of the lift by tenths never overlap at ${width}`, async ({ browser }) => {
      const { context, page } = await openCharts(browser, "/app/target-a", width, height, touch);
      const svg = (await liftBars(page)).locator('[aria-roledescription="chart"] svg');
      await svg.scrollIntoViewIfNeeded();
      const overlaps = await svg.evaluate((s) => {
        const boxes = [...s.querySelectorAll("text")]
          .filter((t) => (t.textContent ?? "").trim() !== "" && t.checkVisibility())
          .map((t) => ({ text: (t.textContent ?? "").trim(), r: t.getBoundingClientRect() }));
        const out: string[] = [];
        for (const [i, a] of boxes.entries()) {
          for (const b of boxes.slice(i + 1)) {
            const w = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left);
            const h = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
            if (w > 1 && h > 1) out.push(`"${a.text}" × "${b.text}"`);
          }
        }
        return out;
      });
      expect(overlaps).toEqual([]);
      await context.close();
    });

    for (const [path, title] of [["/app/target-a", /^Top 10 features by mean/], ["/app/explainability", /^Share of mean \|SHAP\|/]] as const) {
      test(`V-02: ${path} keeps every feature name of its SHAP chart inside the chart at ${width}`, async ({ browser }) => {
        const { context, page } = await openCharts(browser, path, width, height, touch);
        const figure = chartFigure(page, title).first();
        await figure.scrollIntoViewIfNeeded();
        const cut = await figure.evaluate((f) => {
          const box = f.getBoundingClientRect();
          const names = [...f.querySelectorAll<HTMLElement>("[data-bar-label]")];
          const outside = (n: HTMLElement) => {
            const r = n.getBoundingClientRect();
            return r.left < box.left || r.right > box.right || n.scrollWidth > n.clientWidth + 1;
          };
          return { count: names.length, cut: names.filter(outside).map((n) => n.textContent) };
        });
        expect(cut.count).toBeGreaterThan(0);
        expect(cut.cut).toEqual([]);
        await context.close();
      });
    }
  }

  test("V-05: each chart is one Tab stop, not many; a 3D one has its three keys beside that (Target A, 1440)", async ({ browser }) => {
    const { context, page } = await openCharts(browser, "/app/target-a", 1440, 900);
    const stops = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>('[aria-roledescription="chart"]')].map((c) => {
        const keys = [...c.querySelectorAll("button")].map((b) => b.getAttribute("aria-label") ?? b.textContent);
        const other = [c, ...c.querySelectorAll<HTMLElement>('[tabindex]:not([tabindex="-1"]), a[href]')].filter((e) => e.tabIndex >= 0 && e.tagName !== "BUTTON").length;
        return { other, keys: keys.join(", "), solid: "towers" in c.dataset };
      }),
    );
    expect(stops.filter((s) => s.solid).length).toBeGreaterThan(2);
    expect(stops.filter((s) => !s.solid).length).toBeGreaterThan(4);
    for (const s of stops) expect(s).toEqual({ other: 1, keys: s.solid ? "Turn left, Turn right, Flat view" : "", solid: s.solid });
    await context.close();
  });

  test("V-04, N-01: on touch a tap opens a chart's value without a focus frame; a second tap, a tap elsewhere, a scroll and Escape close it (390)", async ({ browser }) => {
    const { context, page } = await openCharts(browser, "/app/target-a", 390, 844, true);
    const fig = await liftBars(page);
    const chart = fig.locator('[aria-roledescription="chart"]');
    const tip = fig.locator(".bubble");
    const tapBar = async () => {
      const b = (await chart.boundingBox())!;
      await page.touchscreen.tap(b.x + b.width * 0.3, b.y + b.height * 0.5);
    };
    await chart.scrollIntoViewIfNeeded();
    await page.waitForTimeout(300);
    await tapBar();
    await expect(tip).toContainText(/Tenth of the list.*\d/);
    expect(await chart.evaluate((e) => (document.activeElement === e ? getComputedStyle(e).outlineStyle : "none")), "no frame round the plot").toBe("none");
    await tapBar();
    await expect(tip, "a second tap on the same bar").toBeHidden();
    await tapBar();
    await expect(tip).toBeVisible();
    const title = (await fig.getByRole("heading", { level: 2 }).boundingBox())!;
    await page.touchscreen.tap(title.x + 8, title.y + title.height / 2);
    await expect(tip, "a tap outside the chart").toBeHidden();
    await tapBar();
    await expect(tip).toBeVisible();
    await page.evaluate(() => window.scrollBy({ top: 40, behavior: "instant" }));
    await expect(tip, "a scroll of the page").toBeHidden();
    await tapBar();
    await expect(tip).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(tip, "Escape").toBeHidden();
    await context.close();
  });

  test("N-01: with a mouse the value follows hover, and leaves with it (1440)", async ({ browser }) => {
    const { context, page } = await openCharts(browser, "/app/target-a", 1440, 900);
    const fig = await liftBars(page);
    const chart = fig.locator('[aria-roledescription="chart"]');
    await chart.scrollIntoViewIfNeeded();
    const b = (await chart.boundingBox())!;
    await page.mouse.move(b.x + b.width * 0.3, b.y + b.height * 0.5);
    await expect(fig.locator(".bubble")).toBeVisible();
    await page.mouse.move(b.x + b.width * 0.3, b.y - 60); // off the chart, onto the card's header
    await expect(fig.locator(".bubble")).toBeHidden();
    await context.close();
  });

  test("V-17: every chart card on Target A keeps its provenance badge beside its title (1440)", async ({ browser }) => {
    const { context, page } = await openCharts(browser, "/app/target-a", 1440, 900);
    const { checked, off } = await page.evaluate(() => {
      const off: string[] = [];
      let checked = 0;
      for (const f of document.querySelectorAll("main figure")) {
        const h = f.querySelector("h2, h3");
        const badge = f.querySelector("[data-provenance]") ?? f.querySelector(":scope > div > span");
        if (!h || !badge) continue;
        checked++;
        const hb = h.getBoundingClientRect();
        const bb = badge.getBoundingClientRect();
        const fb = f.getBoundingClientRect();
        // beside the title: level with it, at the card's right edge (inside its padding)
        if (Math.abs(bb.top - hb.top) > 6 || fb.right - bb.right > 32) off.push(`${h.textContent}: badge ${Math.round(bb.top - hb.top)} px below the title`);
      }
      return { checked, off };
    });
    expect(checked).toBeGreaterThan(5);
    expect(off).toEqual([]);
    await context.close();
  });
});

/** The smallest font size, in screen pixels, of any text in the lineage drawing. */
const smallestLineageText = (page: Page) =>
  page.getByRole("region", { name: "Data lineage diagram" }).locator("svg").evaluate((s) =>
    Math.min(...[...s.querySelectorAll("text")].map((t) => {
      const m = (t as SVGGraphicsElement).getScreenCTM();
      return parseFloat(getComputedStyle(t).fontSize) * (m ? Math.hypot(m.a, m.b) : 1);
    })),
  );

test.describe("narrow widths", () => {
  for (const [width, height] of [[768, 1024], [390, 844]] as const) {
    test(`V-06: below 1024 px the workspace menu leads back to the landing page (${width})`, async ({ browser }) => {
      const context = await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true });
      const page = await context.newPage();
      await page.goto("/app/overview");
      await page.getByRole("button", { name: "Open navigation menu" }).click();
      const drawer = page.getByRole("dialog", { name: "Bazaro workspace" });
      await expect(drawer).toBeVisible();
      const home = drawer.locator('a[href="/"]');
      await expect(home).toBeVisible();
      await home.click();
      await expect(page).toHaveURL(/\/$/);
      await context.close();
    });
  }

  test("V-11: between 640 and 1023 px the architecture is shown as readable cards, not an 8 px drawing (768)", async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 768, height: 1024 }, hasTouch: true, isMobile: true });
    const page = await context.newPage();
    await page.goto("/");
    await expect(page.getByRole("list", { name: "System architecture" })).toBeVisible();
    await expect(page.getByRole("region", { name: "Architecture diagram" })).toBeHidden();
    await context.close();
  });

  test("V-09: every lineage label stays inside its box (1440)", async ({ page }) => {
    await page.goto("/app/data-quality");
    const svg = page.getByRole("region", { name: "Data lineage diagram" }).locator("svg");
    await svg.scrollIntoViewIfNeeded();
    const outside = await svg.evaluate((s) =>
      [...s.querySelectorAll("g")].flatMap((g) => {
        const rect = g.querySelector(":scope > rect");
        if (!rect) return [];
        const box = rect.getBoundingClientRect();
        return [...g.querySelectorAll(":scope > text")].filter((t) => t.getBoundingClientRect().right > box.right - 4).map((t) => t.textContent ?? "");
      }),
    );
    expect(outside).toEqual([]);
  });

  for (const [width, height] of [[1024, 768], [768, 1024], [390, 844]] as const) {
    test(`V-10: the lineage never renders text below 11 px; narrow screens get stacked cards (${width})`, async ({ browser }) => {
      const context = await browser.newContext({ viewport: { width, height }, hasTouch: width < 1024, isMobile: width < 1024 });
      const page = await context.newPage();
      await page.goto("/app/data-quality");
      const shown = await page.getByRole("region", { name: "Data lineage diagram" }).isVisible();
      if (shown) expect(await smallestLineageText(page)).toBeGreaterThanOrEqual(11);
      else await expect(page.getByRole("list", { name: "Data lineage" })).toBeVisible();
      await context.close();
    });
  }

  test("V-10: the lineage switches to cards before its drawing's text would drop below 11 px (containers 880-960 px)", async ({ page }) => {
    await page.goto("/app/data-quality");
    const region = page.getByRole("region", { name: "Data lineage diagram" });
    // the @container element the switch is measured against (found by attribute: role queries skip the hidden drawing)
    const container = page.locator('[aria-label="Data lineage diagram"]').locator("..");
    for (const px of [880, 900, 906, 912, 960]) {
      await container.evaluate((el, w) => { (el as HTMLElement).style.width = `${w}px`; }, px);
      if (await region.isVisible()) expect(await smallestLineageText(page), `container ${px}px`).toBeGreaterThanOrEqual(11);
      else await expect(page.getByRole("list", { name: "Data lineage" }), `container ${px}px`).toBeVisible();
    }
  });

  test("V-13: on a phone, identifiers in tables stay whole and a wide table shows that it scrolls (390)", async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    const page = await context.newPage();
    await page.goto("/app/data-quality");
    await openFolds(page);
    // broken = its boxes sit on more than one line (several boxes on one line are just several text nodes)
    const broken = await page.evaluate(() =>
      [...document.querySelectorAll("main td code, main th code")]
        .filter((c) => new Set([...c.getClientRects()].map((r) => Math.round(r.top))).size > 1)
        .map((c) => c.textContent),
    );
    expect(broken).toEqual([]);
    // the cue is set once the page has hydrated, so wait for it rather than read the first paint
    await expect
      .poll(() =>
        page.evaluate(() =>
          [...document.querySelectorAll<HTMLElement>("main [role=region]")]
            .filter((r) => r.querySelector("table") && r.scrollWidth > r.clientWidth + 1 && r.dataset.more !== "right")
            .map((r) => r.getAttribute("aria-label")),
        ),
      )
      .toEqual([]);
    await context.close();
  });

  test("V-12: on a phone the beeswarm is shown at a readable size, inside a sideways scroller (390)", async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    const page = await context.newPage();
    await page.goto("/app/explainability");
    await openFolds(page);
    const img = page.getByRole("img", { name: /SHAP beeswarm/ });
    await img.scrollIntoViewIfNeeded();
    const box = await img.boundingBox();
    expect(box && box.width).toBeGreaterThanOrEqual(600);
    expect(await img.evaluate((e) => e.closest("[role=region]") !== null)).toBe(true);
    await context.close();
  });
});

test.describe("details", () => {
  for (const path of ["/", "/app/target-b"]) {
    test(`V-14: SYNTHETIC badges have a dashed border, the others a solid one (${path})`, async ({ page }) => {
      await page.goto(path);
      const badges = await page.evaluate(() =>
        [...document.querySelectorAll<HTMLElement>("[data-provenance]")].map((b) => `${b.dataset.provenance}: ${getComputedStyle(b).borderTopStyle}`),
      );
      expect(badges.some((b) => b.startsWith("synthetic:"))).toBe(true);
      expect(badges.filter((b) => b.startsWith("synthetic:") && !b.endsWith("dashed"))).toEqual([]);
      expect(badges.filter((b) => !b.startsWith("synthetic:") && !b.endsWith("solid"))).toEqual([]);
    });
  }

  test("V-16: each scoring feature group shows a disclosure chevron that turns when the group opens", async ({ page }) => {
    await page.goto("/app/scoring");
    const groups = page.locator("details").filter({ has: page.locator("summary", { hasText: /^(All its shopping|This household, here|Everyone, here|Coupon history|The campaign|Campaign type|Household profile) \(/ }) });
    await expect(groups.first()).toBeVisible(); // the form renders once the model's features have loaded
    expect(await groups.count()).toBeGreaterThan(1);
    for (const g of await groups.all()) await expect(g.locator("summary svg")).toBeVisible();
    const turn = (g: import("@playwright/test").Locator) =>
      g.locator("summary svg").evaluate((s) => `${getComputedStyle(s).rotate} ${getComputedStyle(s).transform}`);
    const open = groups.first(); // the first group starts open
    const closed = groups.nth(1);
    const openTurn = await turn(open);
    expect(await turn(closed)).not.toBe(openTurn);
    await closed.locator("summary").click();
    await expect.poll(() => turn(closed)).toBe(openTurn);
  });

  test("V-18: the 404 page keeps the site header and footer", async ({ page }) => {
    const res = await page.goto("/no-such-page");
    expect(res?.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("This page does not exist");
    const header = page.getByRole("banner");
    await expect(header).toBeVisible();
    await expect(header.locator('a[href="/"]')).toBeVisible();
    await expect(page.getByRole("contentinfo")).toBeVisible();
    await expect(page.getByRole("main")).toHaveCount(1);
  });
});

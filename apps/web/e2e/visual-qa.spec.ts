import { devices, expect, test, type Page } from "@playwright/test";
import { sceneText } from "./visual/probe";

/**
 * Loop 8 visual QA (docs/frontend/audit/VISUAL_QA_AUDIT.md): one test per finding the fix pass closed,
 * named by its ID (V-nn from the independent reviewer, A-nn from the real-GPU pass).
 * Software WebGL (SwiftShader) so the scene runs in headless Chromium.
 */
test.use({
  viewport: { width: 1440, height: 900 },
  launchOptions: { args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] },
});

const LABELS = ["Observe", "Validate", "Understand", "Estimate", "Decide"] as const;
const hero = (page: Page) => page.locator("[data-hero-mode]");
const stopButton = (page: Page, i: number) =>
  page.getByRole("group", { name: "Signal Observatory tour stops" }).getByRole("button", { name: `Stop ${i + 1} of 5: ${LABELS[i]}` });

async function openReady(page: Page) {
  await page.goto("/");
  await expect(hero(page)).toHaveAttribute("data-hero-state", /ready|paused/, { timeout: 30_000 });
}

test.describe("hero and 3D", () => {
  test("A-01: visiting each stop for the first time compiles no new WebGL program", async ({ page }) => {
    await openReady(page);
    await page.waitForTimeout(2600); // the intro has finished
    await page.evaluate(() => {
      const c = document.querySelector<HTMLCanvasElement>("[data-hero-mode] canvas");
      const gl = c?.getContext("webgl2") ?? c?.getContext("webgl");
      const w = window as unknown as { __compiled: number };
      w.__compiled = 0;
      const g = gl as unknown as Record<string, (...a: unknown[]) => unknown>;
      for (const m of ["linkProgram", "compileShader"]) {
        const f = g[m];
        if (!f) continue;
        g[m] = (...a: unknown[]) => {
          w.__compiled++;
          return f.apply(gl, a);
        };
      }
    });
    for (let i = 1; i < 5; i++) {
      await stopButton(page, i).click();
      await page.waitForTimeout(2200);
    }
    expect(await page.evaluate(() => (window as unknown as { __compiled: number }).__compiled)).toBe(0);
  });

  for (const [width, height] of [[1440, 900], [1024, 768]] as const) {
    test(`V-08: the "Illustrative geometry" note stays readable at every stop at ${width}`, async ({ browser }) => {
      test.setTimeout(180_000);
      const context = await browser.newContext({ viewport: { width, height } });
      const page = await context.newPage();
      const scratch = await (await browser.newContext()).newPage();
      await openReady(page);
      await page.getByRole("button", { name: "Pause" }).click(); // a still scene: the measurement repeats exactly
      const low: string[] = [];
      for (let i = 0; i < 5; i++) {
        await stopButton(page, i).click();
        await page.waitForTimeout(2400);
        const note = (await sceneText(page, scratch, "[data-hero-mode]", `v08-${width}-${i + 1}`)).find((t) => t.name.includes("Illustrative geometry"));
        if (!note) low.push(`stop ${i + 1}: the note was not measured`);
        else if (note.contrastMin < 4.5) low.push(`stop ${i + 1}: ${note.contrastMin}:1`);
      }
      expect(low).toEqual([]);
      await context.close();
    });
  }

  for (const [width, height] of [[1366, 768], [1280, 720], [1440, 900]] as const) {
    test(`V-03: at ${width}×${height} Pause and Reset stay clear of the header while chapter 5 is read`, async ({ browser }) => {
      const context = await browser.newContext({ viewport: { width, height } });
      const page = await context.newPage();
      await openReady(page);
      await stopButton(page, 4).click();
      await page.waitForTimeout(1800);
      const slider = page.locator("#decide").getByRole("slider", { name: "Move the cut-off" });
      const problems: string[] = [];
      for (let step = 0; step < 40; step++) {
        const s = await slider.boundingBox();
        if (!s || s.y < 0 || s.y + s.height > height) break; // the slider has left the screen: chapter 5 is behind the visitor
        const state = await page.evaluate(() => {
          const header = document.querySelector("header")?.getBoundingClientRect().bottom ?? 0;
          const pause = [...document.querySelectorAll("[data-hero-mode] button")].find((b) => /^(Pause|Play)$/.test(b.textContent?.trim() ?? ""));
          if (!pause) return { header, top: -1, covered: true };
          const r = pause.getBoundingClientRect();
          const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
          return { header, top: r.top, covered: !(hit === pause || (hit !== null && pause.contains(hit))) };
        });
        if (state.top < state.header || state.covered) {
          problems.push(`after ${step * 40} px: Pause top ${Math.round(state.top)}, header bottom ${Math.round(state.header)}${state.covered ? ", covered" : ""}`);
        }
        await page.evaluate(() => window.scrollBy({ top: 40, behavior: "instant" }));
        await page.waitForTimeout(150);
      }
      expect(problems).toEqual([]);
      await context.close();
    });
  }

  test("V-15: under reduced motion the picture is not pinned beside the chapters", async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
    const page = await context.newPage();
    await page.goto("/");
    await expect(hero(page)).toHaveAttribute("data-hero-mode", "fallback");
    await page.evaluate(() => {
      const el = document.querySelector("#understand");
      if (el) window.scrollTo({ top: window.scrollY + el.getBoundingClientRect().top - 120, behavior: "instant" });
    });
    await page.waitForTimeout(300);
    const box = await hero(page).boundingBox();
    expect(box && box.y + box.height).toBeLessThanOrEqual(0); // it scrolled away with the hero
    await expect(page.locator("#understand [data-vignette]")).toBeVisible(); // the chapter introduces itself instead
    await context.close();
  });

  test("A-05: Shift+Tab back into the scene never leaves focus hidden under the evidence band (1440)", async ({ page }) => {
    await openReady(page);
    // the band passes over the pinned scene: chapter 01 near the top of the screen, the band over the scene's top edge
    await page.evaluate(() => {
      const c = document.querySelector("[data-chapter]");
      if (c) window.scrollTo({ top: window.scrollY + c.getBoundingClientRect().top - 330, behavior: "instant" });
    });
    await page.evaluate(() => document.querySelector("[data-chapter]")?.querySelector<HTMLElement>("a[href], button")?.focus({ preventScroll: true }));
    // what covers the focused control's centre, or "" when the control itself is on top
    const coveredBy = () =>
      page.evaluate(() => {
        const el = document.activeElement as HTMLElement;
        const r = el.getBoundingClientRect();
        const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
        return hit === el || (hit && el.contains(hit)) ? "" : `${el.getAttribute("aria-label") ?? el.textContent?.trim()} under ${hit?.closest("[id]")?.id ?? hit?.tagName}`;
      });
    for (let i = 0; i < 7; i++) {
      await page.keyboard.press("Shift+Tab"); // Reset, Pause, then the five stops
      await expect.poll(coveredBy).toBe("");
    }
  });

  // A phone's browser viewport, not its screen: an iPhone 13 screen is 390 × 844, its Safari viewport
  // 390 × 664 (Playwright's device descriptor). Loop 8 measured at the screen size by mistake (Loop 9 review).
  const PHONE = { viewport: { width: 390, height: 664 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true };

  test("V-07: on a phone the picture stays above the supporting text and the stop list follows the calls to action", async ({ browser }) => {
    const context = await browser.newContext(PHONE);
    const page = await context.newPage();
    await page.goto("/");
    const cta = await page.getByRole("link", { name: /Explore the workspace/ }).boundingBox();
    const picture = await hero(page).boundingBox();
    const list = await page.getByRole("list", { name: "Signal Observatory stops" }).filter({ visible: true }).boundingBox();
    expect(picture && cta && picture.y < cta.y).toBe(true); // G-16 holds: the picture stays above the supporting text
    expect(list && cta && list.y > cta.y).toBe(true);
    await context.close();
  });

  // The owner chose a smaller picture on phones (2026-11-29): its height is capped by the viewport, so the
  // main call to action fits the first screen of common phones' browser viewports (Playwright's device
  // descriptors), and the caption moves under the picture so it never covers the drawing. On 320 px-wide
  // phones the owner also chose a smaller headline (2026-11-29), which brings the Galaxy S9+ in.
  for (const [name, width, height] of [["iPhone 13", 390, 664], ["iPhone 15", 393, 659], ["iPhone 14 Pro Max", 430, 740], ["Pixel 7", 412, 839], ["Galaxy S9+", 320, 658]] as const) {
    test(`V-07: a phone shows the main call to action on the first screen (${name}, ${width}×${height})`, async ({ browser }) => {
      const context = await browser.newContext({ ...PHONE, viewport: { width, height } });
      const page = await context.newPage();
      await page.goto("/");
      const cta = await page.getByRole("link", { name: /Explore the workspace/ }).boundingBox();
      expect(cta && cta.y + cta.height).toBeLessThanOrEqual(height);
      const picture = await hero(page).boundingBox();
      const caption = await page.getByText("Illustrative geometry · no data values").filter({ visible: true }).boundingBox();
      expect(picture && caption && caption.y >= picture.y + picture.height).toBe(true); // under the picture, not on it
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

/** Open a workspace page at a size and scroll through it, so every deferred chart has rendered. */
async function openCharts(browser: import("@playwright/test").Browser, path: string, width: number, height: number, touch = false) {
  const context = await browser.newContext({ viewport: { width, height }, hasTouch: touch, isMobile: touch });
  const page = await context.newPage();
  await page.goto(path);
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

test.describe("charts", () => {
  for (const [width, height, touch] of [[1440, 900, false], [390, 844, true]] as const) {
    test(`V-01: the labels of "Lift by score decile" never overlap at ${width}`, async ({ browser }) => {
      const { context, page } = await openCharts(browser, "/app/target-a", width, height, touch);
      const svg = chartFigure(page, /^Lift by score decile$/).locator("svg.recharts-surface");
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
        const svg = chartFigure(page, title).first().locator("svg.recharts-surface");
        await svg.scrollIntoViewIfNeeded();
        const cut = await svg.evaluate((s) => {
          const left = s.getBoundingClientRect().left;
          const ticks = [...s.querySelectorAll(".recharts-yAxis-tick-labels text, .recharts-yAxis text")];
          return { count: ticks.length, cut: ticks.filter((t) => t.getBoundingClientRect().left < left - 0.5).map((t) => t.textContent) };
        });
        expect(cut.count).toBeGreaterThan(0);
        expect(cut.cut).toEqual([]);
        await context.close();
      });
    }
  }

  test("V-05: Tab never stops on a chart's inner layers (Target A, 1440)", async ({ browser }) => {
    const { context, page } = await openCharts(browser, "/app/target-a", 1440, 900);
    const inChart: string[] = [];
    let first: string | null = null;
    for (let i = 0; i < 120; i++) {
      await page.keyboard.press("Tab");
      const s = await page.evaluate(() => {
        const e = document.activeElement;
        if (!e || e === document.body) return null;
        const path: string[] = [];
        for (let n: Element | null = e; n; n = n.parentElement) path.unshift(`${n.tagName}${n.parentElement ? [...n.parentElement.children].indexOf(n) : ""}`);
        return { key: path.join("/"), inChart: e.closest(".recharts-wrapper") !== null, name: `${e.tagName.toLowerCase()}.${e.getAttribute("class") ?? ""}` };
      });
      if (!s || s.key === first) break;
      first ??= s.key;
      if (s.inChart) inChart.push(s.name);
    }
    expect(inChart).toEqual([]);
    await context.close();
  });

  test("V-04: a tap on a chart opens its tooltip and draws no focus frame (390, touch)", async ({ browser }) => {
    const { context, page } = await openCharts(browser, "/app/target-a", 390, 844, true);
    const fig = chartFigure(page, /^Lift by score decile$/);
    const wrapper = fig.locator(".recharts-wrapper");
    await wrapper.scrollIntoViewIfNeeded();
    await page.waitForTimeout(400);
    const b = await wrapper.boundingBox();
    if (!b) throw new Error("the chart has no box");
    await page.touchscreen.tap(b.x + b.width * 0.3, b.y + b.height * 0.5);
    await page.waitForTimeout(500);
    await expect(fig.locator(".recharts-tooltip-wrapper")).toBeVisible();
    await expect(fig.locator(".recharts-tooltip-wrapper")).toContainText(/Score decile/);
    const framed = await page.evaluate(() => {
      const e = document.activeElement;
      if (!e || !e.closest(".recharts-wrapper")) return null;
      const cs = getComputedStyle(e);
      return cs.outlineStyle !== "none" && parseFloat(cs.outlineWidth) > 0 ? e.getAttribute("class") : null;
    });
    expect(framed).toBeNull();
    await context.close();
  });

  test("N-01: on touch a chart's tooltip closes again: a second tap on its bar, a tap outside, a scroll, Escape (390)", async ({ browser }) => {
    const { context, page } = await openCharts(browser, "/app/target-a", 390, 844, true);
    const fig = chartFigure(page, /^Lift by score decile$/);
    const wrapper = fig.locator(".recharts-wrapper");
    const tip = fig.locator(".recharts-tooltip-wrapper");
    const tapBar = async () => {
      await wrapper.scrollIntoViewIfNeeded();
      await page.waitForTimeout(300);
      const b = await wrapper.boundingBox();
      if (!b) throw new Error("the chart has no box");
      await page.touchscreen.tap(b.x + b.width * 0.3, b.y + b.height * 0.5);
    };
    const open = async () => {
      await tapBar();
      await expect(tip).toBeVisible();
    };
    await open();
    await tapBar(); // the same bar again
    await expect(tip, "a second tap on the same bar").toBeHidden();
    await open();
    const title = await fig.getByRole("heading").boundingBox();
    if (!title) throw new Error("the card has no title");
    await page.touchscreen.tap(title.x + 8, title.y + title.height / 2);
    await expect(tip, "a tap outside the chart").toBeHidden();
    await open();
    await page.evaluate(() => window.scrollBy({ top: 120, behavior: "instant" }));
    await expect(tip, "a scroll of the page").toBeHidden();
    await open();
    await page.keyboard.press("Escape");
    await expect(tip, "Escape").toBeHidden();
    await context.close();
  });

  test("N-01: with a mouse the tooltip still follows hover, and leaves with it (1440)", async ({ browser }) => {
    const { context, page } = await openCharts(browser, "/app/target-a", 1440, 900);
    const fig = chartFigure(page, /^Lift by score decile$/);
    const wrapper = fig.locator(".recharts-wrapper");
    await wrapper.scrollIntoViewIfNeeded();
    await page.waitForTimeout(300);
    const b = await wrapper.boundingBox();
    if (!b) throw new Error("the chart has no box");
    await page.mouse.move(b.x + b.width * 0.3, b.y + b.height * 0.5);
    await expect(fig.locator(".recharts-tooltip-wrapper")).toBeVisible();
    await page.mouse.move(b.x + b.width * 0.3, b.y - 60); // off the chart, onto the card's header
    await expect(fig.locator(".recharts-tooltip-wrapper")).toBeHidden();
    await context.close();
  });

  test("V-17: every chart card on Target A keeps its provenance badge beside its title (1440)", async ({ browser }) => {
    const { context, page } = await openCharts(browser, "/app/target-a", 1440, 900);
    const { checked, off } = await page.evaluate(() => {
      const off: string[] = [];
      let checked = 0;
      for (const f of document.querySelectorAll("main figure")) {
        const h = f.querySelector("h3");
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
    const groups = page.locator("details").filter({ has: page.locator("summary", { hasText: /\((cust|cc|comm|hist|camp|demo)_\)|Campaign type/ }) });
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

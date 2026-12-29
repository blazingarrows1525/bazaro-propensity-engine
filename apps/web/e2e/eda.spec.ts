import { expect, test, type Locator } from "@playwright/test";
import { openFolds, risen, SOFTWARE_GL } from "./stage";

/** The interactive EDA (/app/data-exploration), the 3D charts of every page and the planner, in a real browser: layout, pointer, touch and keyboard. */
test.use({ viewport: { width: 1440, height: 900 }, launchOptions: SOFTWARE_GL });

const TOPICS = ["numbers", "week", "years", "shoppers", "value", "baskets", "campaigns", "coupons", "signals"] as const;
/** the names laid over a 3D chart: rows, columns, values */
const words = (chart: Locator) => chart.locator("span[data-side]");

test("one department filter drives the figures and the headlines, and travels along with every chart", async ({ page }) => {
  await page.goto("/app/data-exploration");
  const facts = page.locator("[data-figures]");
  const bar = page.getByRole("group", { name: "Filter for every chart on this page" });
  const heads = () => page.locator("main section h2").allTextContents();
  await expect(facts).toContainText("$8.1M");
  const before = await heads();
  expect(before).toHaveLength(TOPICS.length);
  await bar.getByRole("combobox").selectOption("DELI");
  await expect(facts).toContainText("Deli: $261K");
  const after = await heads();
  expect(after.filter((h, i) => h !== before[i]).length).toBeGreaterThan(6);
  for (const id of TOPICS.filter((t) => t !== "numbers")) {
    await page.locator(`#${id} [aria-roledescription=chart]`).first().scrollIntoViewIfNeeded();
    await expect(bar, `beside ${id}`).toBeInViewport({ ratio: 1 });
  }
  await bar.getByRole("button", { name: "Next department" }).click();
  await expect(facts).toContainText("Bakery:");
});

for (const [width, height] of [[1440, 900], [1280, 720], [768, 1024], [390, 844]] as const) {
  test(`a jump to a topic puts its headline right below the filter, with no word covered (${width}×${height})`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/app/data-exploration");
    const bar = page.getByRole("group", { name: "Filter for every chart on this page" });
    for (const id of TOPICS) {
      await page.evaluate((to) => { location.hash = to; }, id);
      const top = () => page.locator(`#${id}`).evaluate((e) => e.getBoundingClientRect().top);
      await expect.poll(top, { message: `${id} starts in the upper part of the window` }).toBeLessThan(height * 0.27); // the page glides there
      const b = (await bar.boundingBox())!;
      const word = await page.locator(`#${id} h2`).evaluate((e) => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect().top; });
      expect(word, `${id}: the headline is below the filter`).toBeGreaterThanOrEqual(b.y + b.height);
    }
  });
}

test("a tower answers the pointer, a drag turns the chart, and the keys turn it too", async ({ page }) => {
  await page.goto("/app/data-exploration");
  const chart = await risen(page, "#week");
  await expect(words(chart).first()).toBeAttached();
  const box = (await chart.locator("canvas").boundingBox())!;
  const bubble = chart.locator(".bubble");
  let said = "";
  for (const [fx, fy] of [[0.5, 0.5], [0.45, 0.45], [0.55, 0.55], [0.6, 0.45], [0.4, 0.55]] as const) {
    await page.mouse.move(box.x + box.width * fx, box.y + box.height * fy);
    await page.waitForTimeout(400);
    if (await bubble.count()) said = await bubble.innerText();
    if (said) break;
  }
  expect(said).toMatch(/\$[\d,.]+[\s\S]*(Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)day/);
  const sunday = words(chart).filter({ hasText: /^Sun/ }).first();
  const at = async () => (await sunday.evaluate((e) => new DOMMatrix(getComputedStyle(e).transform).e));
  const start = await at();
  await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.85);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.7, box.y + box.height * 0.85, { steps: 6 });
  await page.mouse.up();
  await expect.poll(async () => Math.abs((await at()) - start), { timeout: 15_000 }).toBeGreaterThan(20);
  await page.waitForTimeout(1500);
  const turned = await at(); // dragged to the right as far as it goes
  await chart.getByRole("button", { name: "Turn right" }).click();
  await expect.poll(async () => Math.abs((await at()) - turned), { timeout: 15_000 }).toBeGreaterThan(20);
});

test("a tower of a department sets the filter for the whole page, by keyboard too", async ({ page }) => {
  await page.goto("/app/data-exploration");
  const chart = await risen(page, "#years");
  await chart.focus();
  await page.keyboard.press("Home");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("group", { name: "Filter for every chart on this page" }).getByRole("combobox")).not.toHaveValue("ALL");
  await expect(page.locator("[data-figures]")).not.toContainText("Whole store");
});

for (const path of ["/app/data-exploration", "/app/target-a", "/app/target-b", "/app/campaign-planner", "/app/overview", "/app/explainability", "/app/data-quality"]) {
  test(`${path}: on a phone the names over a 3D chart never sit on each other, from any side`, async ({ browser }) => {
    test.setTimeout(180_000);
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    await page.goto(path);
    const ids = await page.locator("main section:has([data-towers])").evaluateAll((s) => s.map((e) => (e.id ? `#${e.id}` : `[aria-labelledby="${e.getAttribute("aria-labelledby")}"]`)));
    expect(ids.length).toBeGreaterThan(0);
    for (const id of ids) {
      const chart = await risen(page, id);
      for (let turn = 0; turn < 3; turn++) {
        const { on, shown } = await words(chart).evaluateAll((all) => {
          const seen = all.filter((e) => getComputedStyle(e).visibility === "visible").map((e) => ({ text: e.textContent, slant: (e as HTMLElement).dataset.side === "slant", r: e.getBoundingClientRect() }));
          const flat = seen.filter((s) => !s.slant); // names at an angle run side by side: their boxes cross, they do not
          return {
            shown: seen.length,
            on: flat.flatMap((a, i) => flat.slice(i + 1).flatMap((b) => (Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left) > 2 && Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top) > 7 ? [`${a.text} on ${b.text}`] : []))),
          };
        });
        expect(on, `${id} after ${turn} turns`).toEqual([]);
        expect(shown, `${id}: and some names are there`).toBeGreaterThan(1);
        await chart.getByRole("button", { name: "Turn right" }).click();
        await page.waitForTimeout(1300);
      }
    }
    await ctx.close();
  });
}

test("a 3D chart that only peeks into the window shows no names yet, least of all in a heap", async ({ page }) => {
  await page.goto("/app/target-a");
  const chart = page.locator("#ranking [data-towers]");
  await chart.evaluate((e) => window.scrollTo({ top: window.scrollY + e.getBoundingClientRect().top - window.innerHeight + 24, behavior: "instant" }));
  await expect(chart).toHaveAttribute("data-towers", "live", { timeout: 45_000 });
  await page.waitForTimeout(500);
  const names = () => words(chart).evaluateAll((all) => all.filter((e) => getComputedStyle(e).visibility === "visible").length);
  expect(await words(chart).count()).toBeGreaterThan(5);
  expect(await names()).toBe(0);
  await chart.scrollIntoViewIfNeeded();
  await chart.evaluate((e) => e.scrollIntoView({ block: "center", behavior: "instant" }));
  await expect.poll(names, { timeout: 15_000 }).toBeGreaterThan(5);
});

test("a 3D chart is drawn even if a busy browser reports its way into view in one go", async ({ page }) => {
  // the observer's callback gets every change since the last call, the oldest first; only the last one is still true
  await page.addInitScript(() => {
    const Real = window.IntersectionObserver;
    window.IntersectionObserver = class extends Real {
      constructor(tell: IntersectionObserverCallback, options?: IntersectionObserverInit) {
        const held: IntersectionObserverEntry[] = [];
        super((entries, io) => {
          if (!held.length) setTimeout(() => tell(held.splice(0), io), 1500);
          held.push(...entries);
        }, options);
      }
    };
  });
  await page.goto("/app/target-a");
  const chart = page.locator("#ranking [data-towers]");
  const put = (below: number) => chart.evaluate((e, y) => window.scrollTo({ top: window.scrollY + e.getBoundingClientRect().top - window.innerHeight - y, behavior: "instant" }), below);
  await put(200); // near: it starts, still out of sight
  await expect(chart).toHaveAttribute("data-towers", "live", { timeout: 45_000 });
  await put(-500); // and into view before the first report is out
  await expect(words(chart).locator("visible=true").first()).toBeVisible({ timeout: 20_000 });
});

test("no label of any flat chart sits on another, from desktop to phone, folds open", async ({ browser }) => {
  test.setTimeout(240_000);
  const problems: string[] = [];
  for (const [width, height] of [[1600, 900], [1100, 800], [390, 844]] as const) {
    const ctx = await browser.newContext({ viewport: { width, height }, isMobile: width < 700, hasTouch: width < 700, reducedMotion: "reduce" }); // the flat views
    const page = await ctx.newPage();
    for (const path of ["/app/data-exploration", "/app/target-a", "/app/target-b", "/app/campaign-planner", "/app/overview"]) {
      await page.goto(path);
      await page.waitForLoadState("networkidle");
      await openFolds(page);
      await page.waitForTimeout(400);
      problems.push(
        ...(await page.evaluate(
          ([w, p]) =>
            [...document.querySelectorAll('[aria-roledescription="chart"] svg, figure [aria-hidden] > svg')].flatMap((svg) => {
              const name = svg.closest("figure")?.querySelector("h2, h3")?.textContent;
              const boxes = [...svg.querySelectorAll("text")].filter((t) => t.textContent!.trim()).map((t) => ({ text: t.textContent!.trim(), r: t.getBoundingClientRect() }));
              return boxes.flatMap((a, i) =>
                boxes.slice(i + 1).flatMap((b) => {
                  const across = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left);
                  const down = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
                  return across > 2 && down > 4 ? [`${w}px ${p} "${name}": "${a.text}" on "${b.text}"`] : [];
                }),
              );
            }),
          [width, path] as const,
        )),
      );
    }
    await ctx.close();
  }
  expect(problems).toEqual([]);
});

test("on a phone a tap reads a tower and a second tap closes it, nothing scrolls sideways, and the page can still be scrolled from a chart", async ({ browser }) => {
  test.setTimeout(120_000);
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  await page.goto("/app/data-exploration");
  const chart = await risen(page, "#shoppers");
  const canvas = chart.locator("canvas");
  const bubble = chart.locator(".bubble");
  let spot: { x: number; y: number } | null = null;
  for (const [fx, fy] of [[0.5, 0.5], [0.42, 0.42], [0.58, 0.58], [0.5, 0.62], [0.62, 0.45]] as const) {
    const box = (await canvas.boundingBox())!;
    spot = { x: box.x + box.width * fx, y: box.y + box.height * fy };
    await page.touchscreen.tap(spot.x, spot.y);
    await page.waitForTimeout(700);
    if (await bubble.count()) break;
  }
  await expect(bubble).toContainText(/%/);
  await page.touchscreen.tap(spot!.x, spot!.y);
  await expect(bubble).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  expect(await canvas.evaluate((e) => getComputedStyle(e).touchAction)).toBe("pan-y");
  await ctx.close();
});

test("the planner prices a list against the blanket campaign, says it is a scenario, and moves with the assumptions", async ({ page }) => {
  await page.goto("/app/campaign-planner");
  const worth = page.locator("#margin");
  await expect(worth).toContainText("The starting values are examples, not Bazaro's.");
  await expect(worth.locator("[data-figures]")).toContainText("$2,358");
  await expect(worth.locator("[data-figures]")).toContainText("−$2,514");
  await worth.getByRole("button", { name: "Use the best list, top 20%" }).click();
  await expect(page.getByRole("spinbutton", { name: /Share of test offers/ })).toHaveValue("20");
  await expect(worth.locator("[data-figures]")).toContainText("$2,458");
  const added = worth.getByRole("slider", { name: /Purchases the offer really adds/ });
  await added.focus();
  await page.keyboard.press("Home");
  await expect(worth).toContainText("Under these assumptions no list earns anything");
  await expect(page.locator("#offers"), "and the offers follow the same four values").toContainText("these 27 offers come to $0");
  await worth.getByRole("button", { name: "Back to the example values" }).click();
  await expect(worth.locator("[data-figures]")).toContainText("$2,458");
  await expect(page.locator("#offers")).toContainText("these 27 offers come to $2,026");
});

test("the gate stands where the list ends, and a tap on a tower moves both", async ({ page }) => {
  await page.goto("/app/campaign-planner");
  const chart = await risen(page, "#scenario");
  const share = page.getByRole("spinbutton", { name: /Share of test offers/ });
  await expect(words(chart).filter({ hasText: "your list: top 10%" })).toBeVisible();
  const sign = () => words(chart).filter({ hasText: /^your list/ }).evaluate((e) => new DOMMatrix(getComputedStyle(e).transform).e);
  const before = await sign();
  await share.fill("60");
  await expect(words(chart).filter({ hasText: "your list: top 60%" })).toBeVisible();
  await expect.poll(async () => (await sign()) - before, { timeout: 15_000 }).toBeGreaterThan(80);
  await chart.focus();
  await page.keyboard.press("Home");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Enter");
  await expect(share).toHaveValue("30");
});

test("each offer gets its own list: choosing one ranks its own households, and pressing its row plans it", async ({ page }) => {
  await page.goto("/app/campaign-planner");
  const offer = page.getByLabel("Which offer?");
  const planner = page.locator("#scenario");
  await expect(offer).toHaveValue("all");
  await offer.selectOption({ label: "Beef" });
  await expect(planner).toContainText("1,133 test offers to 1,133 households; 9.3% ended in an own-brand purchase.");
  await planner.getByText("See it as a curve").click();
  await expect(planner.getByRole("heading", { name: "Purchases reached as the list gets longer: beef" })).toBeVisible();

  const best = page.locator("#offers > figure");
  await expect(best).toContainText("Scenario-estimated under the same four values");
  await best.getByRole("button", { name: "Flat view" }).click();
  await expect(best.getByRole("button", { name: /^Milk/ })).toContainText("everyone");
  const butter = best.getByRole("button", { name: /^Butter/ });
  await expect(butter).toContainText("top 20%");
  await butter.click();
  await expect(butter).toHaveAttribute("aria-pressed", "true");
  await expect(offer).toHaveValue("BUTTER");
  await expect(page.getByRole("spinbutton", { name: /Share of test offers/ })).toHaveValue("20");
  await best.getByRole("link", { name: "See butter in the planner" }).click();
  await expect(offer).toBeInViewport();
});

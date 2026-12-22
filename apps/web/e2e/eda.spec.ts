import { expect, test, type Page } from "@playwright/test";
import { SOFTWARE_GL } from "./stage";

/** The interactive EDA (/app/data-exploration) in a real browser: layout, pointer, touch and keyboard. */
test.use({ viewport: { width: 1440, height: 900 }, launchOptions: SOFTWARE_GL });

const figure = (page: Page, title: RegExp) => page.locator("figure").filter({ has: page.getByRole("heading", { level: 3, name: title }) });

test("one department filter drives the figures, the trend and the clock, and stays in view beside them", async ({ page }) => {
  await page.goto("/app/data-exploration");
  const facts = page.locator("#time [data-figures]");
  await expect(facts).toContainText("$8.1M");
  const deli = page.locator("#time label").filter({ hasText: /^Deli\$/ }); // the key takes the press, not the word on it
  await deli.click();
  await expect(facts).toContainText("$261K");
  await expect(facts).toContainText("23.2%");
  await expect(page.getByRole("heading", { name: "Week by week: deli" })).toBeVisible();
  await page.getByRole("heading", { name: "When they shop: deli" }).scrollIntoViewIfNeeded();
  await expect(deli).toBeInViewport();
});

test("the week as a 3D city: a tower answers the pointer, a drag turns it, a day dims the rest", async ({ page }) => {
  await page.goto("/app/data-exploration");
  const city = page.getByRole("img", { name: /small city of 168 towers/ });
  await city.scrollIntoViewIfNeeded();
  const labels = city.locator("xpath=following-sibling::div[1]/span");
  await expect(labels).toHaveCount(12, { timeout: 30_000 }); // seven days, five hours
  await page.waitForTimeout(3000);
  const box = (await city.boundingBox())!;
  const bubble = figure(page, /When they shop/).locator(".bubble");
  let said = "";
  for (const [fx, fy] of [[0.62, 0.45], [0.55, 0.5], [0.66, 0.4], [0.5, 0.55]] as const) {
    await page.mouse.move(box.x + box.width * fx, box.y + box.height * fy);
    await page.waitForTimeout(400);
    if (await bubble.count()) said = await bubble.first().innerText();
    if (said) break;
  }
  expect(said).toMatch(/\$[\d,.]+\s+(Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)day (\d+ [ap]m|noon|midnight)/);
  const before = await labels.first().boundingBox();
  await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.8);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.72, box.y + box.height * 0.8, { steps: 6 });
  await page.mouse.up();
  await expect.poll(async () => Math.abs((await labels.first().boundingBox())!.x - before!.x), { timeout: 15_000 }).toBeGreaterThan(20);
});

test("the city's labels never sit on each other on a phone, from any side", async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  await page.goto("/app/data-exploration");
  const city = page.getByRole("img", { name: /small city of 168 towers/ });
  await city.scrollIntoViewIfNeeded();
  const labels = city.locator("xpath=following-sibling::div[1]/span");
  await expect(labels).toHaveCount(12, { timeout: 30_000 });
  const sitting = () =>
    labels.evaluateAll((all) => {
      const shown = all.filter((e) => getComputedStyle(e).visibility === "visible").map((e) => ({ text: e.textContent, r: e.getBoundingClientRect() }));
      const on = shown.flatMap((a, i) => shown.slice(i + 1).flatMap((b) => (Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left) > 2 && Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top) > 6 ? [`${a.text} on ${b.text}`] : [])));
      return { on, days: shown.filter((s) => /^(Mon|Tue|Wed|Thu|Fri|Sat|Sun)$/.test(s.text ?? "")).length };
    });
  for (let turn = 0; turn < 3; turn++) {
    await page.waitForTimeout(1500);
    const { on, days } = await sitting();
    expect(on, `after ${turn} turns`).toEqual([]);
    expect(days, "and some days are still named").toBeGreaterThan(1);
    await page.getByRole("button", { name: "Turn the city right" }).click();
  }
  await ctx.close();
});

test("no label of any chart sits on another, from desktop to phone", async ({ browser }) => {
  test.setTimeout(120_000);
  const problems: string[] = [];
  for (const [width, height] of [[1600, 900], [1100, 800], [390, 844]] as const) {
    const ctx = await browser.newContext({ viewport: { width, height }, isMobile: width < 700, hasTouch: width < 700 });
    const page = await ctx.newPage();
    for (const path of ["/app/data-exploration", "/app/target-a", "/app/target-b", "/app/campaign-planner"]) {
      await page.goto(path);
      await page.waitForLoadState("networkidle");
      problems.push(
        ...(await page.evaluate(
          ([w, p]) =>
            [...document.querySelectorAll('[aria-roledescription="chart"] svg, figure [aria-hidden] > svg')].flatMap((svg) => {
              const name = svg.closest("figure")?.querySelector("h3")?.textContent;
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

test("on a phone a tap reads a value, nothing scrolls the page sideways, and the page can still be scrolled from a chart", async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  await page.goto("/app/data-exploration");
  const chart = page.getByRole("group", { name: /^Sales per week/ });
  await chart.scrollIntoViewIfNeeded();
  const box = (await chart.boundingBox())!;
  await page.touchscreen.tap(box.x + box.width * 0.6, box.y + box.height * 0.5);
  await expect(figure(page, /Week by week/).locator(".bubble")).toContainText(/Week \d+, from/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  expect(await chart.evaluate((e) => getComputedStyle(e).touchAction)).toBe("pan-y");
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
  await worth.getByRole("button", { name: "Back to the example values" }).click();
  await expect(worth.locator("[data-figures]")).toContainText("$2,458");
});

test("each offer gets its own list: choosing one ranks its own households, and pressing its row plans it", async ({ page }) => {
  await page.goto("/app/campaign-planner");
  const offer = page.getByLabel("Which offer?");
  const planner = page.locator("#scenario");
  await expect(offer).toHaveValue("all");
  await offer.selectOption({ label: "Beef" });
  await expect(planner).toContainText("1,133 test offers to 1,133 households; 9.3% ended in an own-brand purchase.");
  await expect(planner.getByRole("heading", { name: "Purchases reached as the list gets longer: beef" })).toBeVisible();

  const best = page.locator("#margin figure", { has: page.getByRole("heading", { name: "The best list for each offer" }) });
  await expect(best).toContainText("Scenario-estimated under the same four values");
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

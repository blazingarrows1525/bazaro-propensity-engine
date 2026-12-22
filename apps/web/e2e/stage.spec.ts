import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { centre, findProduct, openLive, play, slot, SOFTWARE_GL, stage } from "./stage";
import { chipContrast, sceneText } from "./visual/probe";

/**
 * The live 3D scene of the landing page (docs/frontend/redesign-v3/ART_DIRECTION_V3.md): one canvas behind the
 * text, seven scenes that play in the page's own boxes, and groceries that can be picked up.
 */
test.use({ viewport: { width: 1440, height: 900 }, launchOptions: SOFTWARE_GL });

const SCENES = ["haul", "bars", "belt", "layers", "stands", "queue", "finale"] as const;

/** Frames and draw calls of the live canvas over `ms`. */
async function drawing(page: Page, ms = 1500) {
  await page.evaluate(() => {
    const w = window as unknown as { __n?: { draws: number; frames: number } };
    if (w.__n) return void Object.assign(w.__n, { draws: 0, frames: 0 });
    const n = (w.__n = { draws: 0, frames: 0 });
    const gl = document.querySelector<HTMLCanvasElement>(".stage-canvas")!.getContext("webgl2") as unknown as Record<string, (...a: unknown[]) => unknown>;
    let drew = false;
    for (const m of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced"]) {
      const f = gl[m]!;
      gl[m] = (...a) => ((drew = true), n.draws++, f.apply(gl, a));
    }
    const tick = () => {
      if (drew) n.frames++;
      drew = false;
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  await page.waitForTimeout(ms);
  return page.evaluate(() => (window as unknown as { __n: { draws: number; frames: number } }).__n);
}

test("the page comes first: headline, buttons and every still picture are in the server's HTML, and no scene is asked for", async ({ request }) => {
  const html = await (await request.get("/")).text();
  expect(html).toContain("Turn retail signals into sharper campaign decisions.");
  expect(html).toContain('href="/app/overview"');
  for (const s of SCENES) expect(html, s).toContain(`/stage/${s}.webp`);
  expect(html).not.toContain("<canvas");
});

test("every scene plays in its own place on the page", async ({ page }) => {
  test.setTimeout(150_000);
  await openLive(page);
  await expect(page.locator(".stage-canvas")).toHaveCount(1);
  await expect(page.locator(".stage-canvas")).toHaveAttribute("aria-hidden", "true");
  for (const name of SCENES) {
    await centre(page, `[data-stage-slot="${name}"]`);
    await page.waitForTimeout(1200);
    // the same box with and without the canvas: if they are alike, nothing is playing there
    const shot = (style = "") => slot(page, name).screenshot({ style: `${style} .stage-words, .stage-slot img { visibility: hidden !important; }` });
    const [live, empty] = [await shot(), await shot(".stage-canvas { visibility: hidden !important; }")];
    expect(Buffer.compare(live, empty), `${name} is empty`).not.toBe(0);
  }
});

test("a grocery can be picked up and thrown, and the page stays where it is", async ({ page }) => {
  await openLive(page);
  await page.waitForTimeout(2500);
  const at = await findProduct(page, "haul");
  await expect(stage(page)).not.toHaveAttribute("data-touched");
  await page.mouse.down();
  await expect.poll(() => page.evaluate(() => document.documentElement.style.cursor)).toBe("grabbing");
  await page.mouse.move(at.x - 180, at.y - 60, { steps: 8 });
  await page.mouse.up();
  await expect(stage(page)).toHaveAttribute("data-touched", "true");
  expect(await page.evaluate(() => scrollY)).toBe(0);
  await expect(page).toHaveURL(/\/$/);
});

test("text and buttons in front of the scene keep their own clicks", async ({ page }) => {
  await openLive(page);
  await page.getByRole("link", { name: /Explore the workspace/ }).click();
  await expect(page).toHaveURL(/\/app\/overview$/);
});

test("Pause stops the drawing altogether, Play starts it again", async ({ page }) => {
  test.setTimeout(120_000);
  await openLive(page);
  await page.waitForTimeout(2000);
  const live = await drawing(page);
  expect(live.frames).toBeGreaterThan(3);
  // twelve groceries, their shadows and the scene's own pieces: a frame stays cheap
  expect(live.draws / live.frames).toBeLessThanOrEqual(70);
  await page.getByRole("button", { name: "Pause motion" }).click();
  await expect.poll(async () => (await drawing(page, 900)).draws, { message: "a paused scene draws nothing", timeout: 25_000 }).toBe(0);
  await page.getByRole("button", { name: "Play motion" }).click();
  expect((await drawing(page)).frames).toBeGreaterThan(3);
});

test("the cut-off slider reads the planner's curve, speaks in words and shows the caveat", async ({ page }) => {
  await openLive(page);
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
  const reached = page.locator("[data-reach] [data-metric-value]").first();
  for (const [share, value] of Object.entries(shown)) {
    await field.fill(share);
    await expect(reached).toHaveText(value);
  }
});

test("each pipeline step is a button that keeps its layer pulled out", async ({ page }) => {
  await openLive(page);
  const step = page.locator("#understand").getByRole("button", { name: "Validation" });
  await step.click();
  await expect(step).toHaveAttribute("aria-pressed", "true");
  await page.locator("#understand").getByRole("button", { name: "Calibrated model" }).click();
  await expect(step).toHaveAttribute("aria-pressed", "false");
});

test("if the graphics card drops the scene, the pictures come back and it can be started again", async ({ page }) => {
  await openLive(page);
  await page.getByRole("button", { name: "Pause motion" }).focus();
  await page.evaluate(() => {
    document.querySelector<HTMLCanvasElement>(".stage-canvas")!.getContext("webgl2")!.getExtension("WEBGL_lose_context")!.loseContext();
  });
  await expect(stage(page)).toHaveAttribute("data-stage", "still");
  await expect(slot(page, "haul").locator("img")).toHaveCSS("opacity", "1");
  await expect(page.getByRole("button", { name: "Play 3D scene" })).toBeVisible();
  expect(await page.evaluate(() => document.activeElement === document.body), "keyboard focus is kept").toBe(false);
  await play(page);
  await expect(page.locator(".stage-canvas")).toHaveCount(1);
});

test("nothing fails while the whole page is read with the scene running, and axe is clean at the end", async ({ page }) => {
  test.setTimeout(120_000);
  const errors: string[] = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(e.message));
  await openLive(page);
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y <= height; y += 600) {
    await page.evaluate((top) => window.scrollTo({ top, behavior: "instant" }), y);
    await page.waitForTimeout(150);
  }
  expect(errors).toEqual([]);
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  const bad = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  expect(bad.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`)).toEqual([]);
});

for (const [width, height] of [[1440, 900], [390, 844]] as const) {
  test(`text keeps its contrast over the running scene (${width}, WCAG 1.4.3, measured on the pixels behind it)`, async ({ page, browser }) => {
    test.setTimeout(150_000);
    await page.setViewportSize({ width, height });
    await openLive(page);
    const scratchContext = await browser.newContext();
    const scratch = await scratchContext.newPage();
    const low: string[] = [];
    let measured = 0;
    for (const name of SCENES) {
      await centre(page, `[data-stage-slot="${name}"]`);
      await page.waitForTimeout(1500);
      for (const t of await sceneText(page, scratch, "main", `e2e-${name}-${width}`)) {
        measured++;
        if (t.contrastMin < t.threshold) low.push(`${name}: ${t.name} ${t.contrastMin}:1, needs ${t.threshold}:1`);
      }
      for (const c of await chipContrast(page)) if (c.ratio < 4.5) low.push(`${name}: label "${c.name}" ${c.ratio}:1 on its chip, needs 4.5:1`);
    }
    await scratchContext.close();
    expect(measured).toBeGreaterThan(30);
    expect(low).toEqual([]);
  });
}

test("the header marks the part of the page being read", async ({ page }) => {
  await page.goto("/");
  const link = (name: string) => page.getByRole("navigation", { name: "Main" }).getByRole("link", { name, exact: true });
  await expect(link("Product")).not.toHaveAttribute("aria-current", "true");
  await centre(page, "#evidence");
  await expect(link("Model evidence")).toHaveAttribute("aria-current", "true");
  for (const id of ["objectives", "validate", "understand", "estimate", "decide"]) {
    await centre(page, `#${id}`);
    await expect(link("Product"), id).toHaveAttribute("aria-current", "true");
  }
});

test("a link to a part of the page lands with its heading in view, below the header", async ({ page }) => {
  await page.goto("/#understand");
  const heading = page.locator("#understand-title");
  await expect(heading).toBeInViewport();
  const [h, header] = [(await heading.boundingBox())!, (await page.getByRole("banner").boundingBox())!];
  expect(h.y).toBeGreaterThanOrEqual(header.y + header.height);
});

test("the 3D code stays within its budget, and only comes when the scene starts", async ({ page }, info) => {
  const urls: string[] = [];
  page.on("response", async (r) => {
    if (r.url().endsWith(".js") && (await r.text().catch(() => "")).includes("WebGLRenderer")) urls.push(r.url());
  });
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Play 3D scene" })).toBeVisible({ timeout: 30_000 });
  expect(urls).toEqual([]);
  await play(page);
  const sizes = await page.evaluate((list) => (performance.getEntriesByType("resource") as PerformanceResourceTiming[]).filter((e) => list.includes(e.name)).map((e) => e.encodedBodySize), urls);
  const total = sizes.reduce((a, b) => a + b, 0);
  info.annotations.push({ type: "3d-code-encoded-bytes", description: String(total) });
  console.log(`3D code: ${total} bytes in ${sizes.length} files`);
  expect(total).toBeGreaterThan(0);
  expect(total).toBeLessThanOrEqual(262_000); // the budget of the scene this one replaced
});

for (const [width, height] of [[1024, 768], [1280, 720], [1440, 900], [1920, 1080]] as const) {
  test(`the headline and both calls to action are on the first screen, clear of the scene's box (${width}×${height})`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    const box = async (l: ReturnType<Page["locator"]>) => (await l.boundingBox())!;
    const [h1, cta, second] = [await box(page.getByRole("heading", { level: 1 })), await box(page.getByRole("link", { name: /Explore the workspace/ })), await box(page.getByRole("main").getByRole("link", { name: "Explore the data" }).first())];
    expect(cta.y + cta.height).toBeLessThanOrEqual(height);
    expect(second.y + second.height).toBeLessThanOrEqual(height);
    const scene = await box(slot(page, "haul"));
    if (width < 1280) expect(h1.y + h1.height, "the shop is below the headline").toBeLessThanOrEqual(scene.y);
    else expect(h1.x + h1.width * 0.98, "the headline's own box ends where the scene starts").toBeLessThanOrEqual(scene.x + scene.width * 0.12);
  });
}

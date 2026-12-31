import { expect, type Page } from "@playwright/test";

/** Software WebGL, so the live 3D scene runs in headless Chromium. */
export const SOFTWARE_GL = { args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] };

export const stage = (page: Page) => page.locator("[data-stage]");
export const slot = (page: Page, name: string) => page.locator(`[data-stage-slot="${name}"]`);

/** Starts the scene the way a visitor without a graphics chip does: with the Play button (elsewhere it starts by itself). */
export async function play(page: Page) {
  const ask = page.getByRole("button", { name: "Play 3D scene" });
  const pause = page.getByRole("button", { name: "Pause motion" });
  await expect(ask.or(pause)).toBeVisible({ timeout: 30_000 });
  if (await ask.isVisible()) await ask.click();
  await expect(stage(page)).toHaveAttribute("data-stage", "live", { timeout: 45_000 });
}

export async function openLive(page: Page, path = "/") {
  await page.goto(path);
  await play(page);
}

/** Opens every fold of the page and the ones inside them; a folded chart is made when it is opened. */
export async function openFolds(page: Page) {
  for (let round = 0; round < 4; round++) {
    const closed = await page.evaluate(() => {
      const folds = [...document.querySelectorAll<HTMLDetailsElement>("main details:not([open])")];
      folds.forEach((d) => d.querySelector("summary")!.click());
      return folds.length;
    });
    if (!closed) return;
    await page.waitForTimeout(250);
  }
}

/** Waits until the 3D chart of a section is drawn and its towers stand. */
export async function risen(page: Page, section: string) {
  const chart = page.locator(`${section} [data-towers]`).first();
  await chart.scrollIntoViewIfNeeded();
  await expect(chart).toHaveAttribute("data-towers", "live", { timeout: 45_000 });
  await expect(chart.locator("span[data-side]:visible").first()).toBeVisible({ timeout: 45_000 }); // its names come with the first drawing
  await page.waitForTimeout(2500);
  return chart;
}

/** Scroll without the page's smooth scrolling, so the element's middle is in the middle of the window. */
export const centre = (page: Page, selector: string) =>
  page.evaluate((s) => {
    const r = document.querySelector(s)!.getBoundingClientRect();
    window.scrollTo({ top: window.scrollY + r.top + r.height / 2 - window.innerHeight / 2, behavior: "instant" });
  }, selector);

/**
 * A point where a grocery can be grabbed: the page's cursor turns into a hand there. Looks over the middle of a
 * slot, so the answer does not depend on where exactly each product came to rest.
 */
export async function findProduct(page: Page, name: string) {
  const box = (await slot(page, name).boundingBox())!;
  for (const fy of [0.5, 0.35, 0.65, 0.25, 0.75]) {
    for (const fx of [0.5, 0.35, 0.65, 0.2, 0.8]) {
      const at = { x: Math.round(box.x + box.width * fx), y: Math.round(box.y + box.height * fy) };
      if (at.y < 80 || at.y > (page.viewportSize()?.height ?? 900) - 20) continue;
      await page.mouse.move(at.x, at.y);
      await page.waitForTimeout(260);
      if ((await page.evaluate(() => document.documentElement.style.cursor)) === "grab") return at;
    }
  }
  throw new Error(`no product found in ${name}`);
}

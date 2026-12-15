import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { ROUTES, WIDTHS } from "./routes";

/**
 * Loop 6 accessibility and input checks: touch on the 3D hero, whole-page keyboard walkthroughs,
 * 200 % text (Chrome's default font size, which is what browser text zoom changes), and axe at the
 * ten widths. Software WebGL (SwiftShader) so the hero's controls exist.
 */
test.use({
  viewport: { width: 1280, height: 800 },
  launchOptions: { args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] },
});

const hero = (page: Page) => page.locator("[data-hero-mode]");
const STOP_NAMES = ["Observe", "Validate", "Understand", "Estimate", "Decide"].map((s, i) => `Stop ${i + 1} of 5: ${s}`);

/** The middle of the 3D scene, checked to be the canvas itself rather than a stop button over it. */
async function sceneCentre(page: Page) {
  const box = (await page.locator("[data-hero-mode] canvas").boundingBox())!;
  const at = { x: Math.round(box.x + box.width / 2), y: Math.round(box.y + box.height / 2) };
  expect(await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.tagName, at), "the gesture starts on the canvas").toBe("CANVAS");
  return at;
}

/**
 * One finger pressed at `from`, moved by (dx, dy) in ten steps, then lifted. This goes through Chrome's
 * own touch input (CDP Input.dispatchTouchEvent), so touch-action, passive listeners and
 * preventDefault all apply. (Input.synthesizeScrollGesture does not scroll in this headless browser.)
 */
async function swipe(page: Page, from: { x: number; y: number }, dx: number, dy: number) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [from] });
  for (let i = 1; i <= 10; i++) {
    await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: from.x + (dx * i) / 10, y: from.y + (dy * i) / 10 }] });
    await page.waitForTimeout(16);
  }
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await cdp.detach();
}

const centreX = async (l: Locator) => {
  const b = (await l.boundingBox())!;
  return b.x + b.width / 2;
};

/** The stop buttons are placed from the camera every frame; while paused they stand still once the intro has settled. */
async function settledX(page: Page, l: Locator) {
  let x = await centreX(l);
  for (let i = 0; i < 25; i++) {
    await page.waitForTimeout(400);
    const next = await centreX(l);
    if (Math.abs(next - x) < 0.5) return next;
    x = next;
  }
  throw new Error("the paused scene never settled");
}

test.describe("touch on the 3D hero", () => {
  test.use({ hasTouch: true });

  test("tapping a stop opens its chapter", async ({ page }) => {
    await page.goto("/");
    await expect(hero(page)).toHaveAttribute("data-hero-state", /ready|paused/, { timeout: 30_000 });
    await page.getByRole("button", { name: "Stop 3 of 5: Understand" }).tap();
    await expect(page.locator("#understand")).toBeInViewport();
  });

  test("a vertical swipe that starts on the scene scrolls the page", async ({ page }) => {
    await page.goto("/");
    await expect(hero(page)).toHaveAttribute("data-hero-state", /ready|paused/, { timeout: 30_000 });
    const from = await sceneCentre(page);
    await swipe(page, from, 0, -Math.min(300, from.y - 20));
    await expect.poll(() => page.evaluate(() => scrollY), { message: "the page scrolled" }).toBeGreaterThan(100);
  });

  test("a sideways drag on the scene turns the camera and leaves the page where it is", async ({ page }) => {
    await page.goto("/");
    await expect(hero(page)).toHaveAttribute("data-hero-state", /ready|paused/, { timeout: 30_000 });
    await page.getByRole("button", { name: "Pause", exact: true }).tap();
    const part = page.locator('[data-part-tag="decide"]'); // a part's name is projected from the scene
    const before = await settledX(page, part);
    await swipe(page, await sceneCentre(page), -200, 0);
    await expect.poll(async () => Math.abs((await centreX(part)) - before), { message: "the parts moved with the camera" }).toBeGreaterThan(20);
    expect(await page.evaluate(() => scrollY), "the page did not scroll").toBe(0);
  });

  // A cheap guard beside the swipe: the effective touch-action under the scene keeps vertical panning
  // for the page and sideways drags for the camera. It cannot see a script that blocks scrolling.
  test("the scene leaves vertical panning to the page (touch-action allows pan-y all the way up)", async ({ page }) => {
    await page.goto("/");
    await expect(hero(page)).toHaveAttribute("data-hero-state", /ready|paused/, { timeout: 30_000 });
    const chain = await page.evaluate(() => {
      const c = document.querySelector("[data-hero-mode] canvas")!;
      const r = c.getBoundingClientRect();
      const out: { tag: string; touchAction: string }[] = [];
      for (let e: Element | null = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); e; e = e.parentElement)
        out.push({ tag: e.tagName.toLowerCase(), touchAction: getComputedStyle(e).touchAction });
      return out;
    });
    expect(chain[0]!.tag).toBe("canvas");
    for (const { tag, touchAction } of chain) expect(["auto", "pan-y", "manipulation"], `${tag} touch-action`).toContain(touchAction);
    expect(chain[0]!.touchAction, "the scene keeps sideways drags for its camera").toBe("pan-y");
  });
});

type Stop = { id: string; label: string; outline: string; shadow: string };

/**
 * Tab (or Shift+Tab) through the whole page, recording each stop's look while focused. The walk ends
 * when focus leaves the page or wraps round to the first stop; coming back to any other stop is a trap.
 */
async function walk(page: Page, key: "Tab" | "Shift+Tab", max = 200) {
  const seen: Stop[] = [];
  for (let i = 0; i < max; i++) {
    await page.keyboard.press(key);
    const info = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      if (!el || el === document.body) return null;
      el.dataset.walkId ??= String(Math.random());
      const cs = getComputedStyle(el);
      return {
        id: el.dataset.walkId,
        label: `${el.tagName.toLowerCase()} ${(el.getAttribute("aria-label") ?? el.textContent ?? "").trim().slice(0, 40)}`,
        outline: cs.outlineStyle === "none" || parseFloat(cs.outlineWidth) === 0 ? "none" : `${cs.outlineStyle} ${cs.outlineWidth} ${cs.outlineColor}`,
        shadow: cs.boxShadow,
      };
    });
    if (!info) return seen; // walked off the end of the page
    const at = seen.findIndex((s) => s.id === info.id);
    if (at === 0) return seen; // wrapped round to the first stop
    if (at > 0) throw new Error(`focus trap: ${seen.slice(at).map((s) => s.label).join(" → ")} → back to ${info.label}`);
    seen.push(info);
  }
  throw new Error(`focus neither left the page nor wrapped round within ${max} presses`);
}

/** Stops that look the same focused and at rest (a resting shadow is not a focus indicator). */
async function withoutFocusIndicator(page: Page, stops: Stop[]) {
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  return page.evaluate(
    (list) =>
      list.flatMap((s) => {
        const el = document.querySelector<HTMLElement>(`[data-walk-id="${s.id}"]`);
        if (!el) return [`${s.label} (gone, cannot compare)`];
        const cs = getComputedStyle(el);
        const outline = cs.outlineStyle === "none" || parseFloat(cs.outlineWidth) === 0 ? "none" : `${cs.outlineStyle} ${cs.outlineWidth} ${cs.outlineColor}`;
        const shows = (s.outline !== "none" && s.outline !== outline) || s.shadow !== cs.boxShadow;
        return shows ? [] : [s.label];
      }),
    stops,
  );
}

test.describe("keyboard walkthroughs", () => {
  for (const path of ["/", "/app/overview"]) {
    test(`${path}: every focus stop is reachable forwards and backwards, shows focus, and nothing traps it`, async ({ page }) => {
      await page.goto(path);
      if (path === "/") await expect(hero(page)).toHaveAttribute("data-hero-state", /ready|paused/, { timeout: 30_000 });
      const forward = await walk(page, "Tab");
      expect(forward.length).toBeGreaterThan(10);
      expect.soft(await withoutFocusIndicator(page, forward), "stops whose look does not change on focus").toEqual([]);
      if (path === "/") {
        for (const name of [...STOP_NAMES, "Pause", "Reset"]) expect.soft(forward.some((s) => s.label.includes(name)), `${name} is reachable`).toBe(true);
      }
      const backward = await walk(page, "Shift+Tab");
      const label = new Map([...forward, ...backward].map((s) => [s.id, s.label]));
      expect
        .soft(backward.map((s) => label.get(s.id)), "Shift+Tab visits the same stops in reverse")
        .toEqual(forward.map((s) => label.get(s.id)).reverse());
    });
  }

  test("a definition popover opens with Enter and closes with Escape, back on its button", async ({ page }) => {
    await page.goto("/app/overview");
    const trigger = page.getByRole("button", { name: /^Definition of / }).first();
    await trigger.focus();
    await page.keyboard.press("Enter");
    await expect(trigger).toHaveAttribute("data-state", "open");
    await page.keyboard.press("Escape");
    await expect(trigger).toHaveAttribute("data-state", "closed");
    await expect(trigger).toBeFocused();
  });
});

test.describe("200 % text (browser text zoom)", () => {
  test.setTimeout(180_000);
  test("every route stays usable: no page-level sideways scroll and no text spilling out of tiles, buttons or links", async ({ page }) => {
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Page.enable");
    await cdp.send("Page.setFontSizes", { fontSizes: { standard: 32, fixed: 26 } }); // defaults 16 / 13
    const problems: string[] = [];
    for (const r of ROUTES) {
      await page.goto(r.path);
      await page.waitForLoadState("networkidle");
      const result = await page.evaluate(() => {
        const doc = document.documentElement;
        const rootPx = parseFloat(getComputedStyle(doc).fontSize);
        const inScrollRegion = (el: Element) => {
          for (let p: Element | null = el.parentElement; p; p = p.parentElement) {
            const ox = getComputedStyle(p).overflowX;
            if (ox === "auto" || ox === "scroll") return true;
          }
          return false;
        };
        const spill = [...document.querySelectorAll<HTMLElement>("main [data-metric-label], main button, main a, header a, header button")]
          .map((el) => (el.matches("[data-metric-label]") ? el.parentElement! : el))
          // visually hidden until focused (the skip link's sr-only 1 px box) is not a spill
          .filter((el) => el.offsetParent !== null && !el.classList.contains("sr-only") && !inScrollRegion(el) && el.scrollWidth > el.clientWidth + 1)
          .map((el) => `${el.tagName.toLowerCase()} "${(el.textContent ?? "").trim().slice(0, 30)}"`);
        return { rootPx, overflow: doc.scrollWidth - doc.clientWidth, spill };
      });
      expect(result.rootPx, "text zoom applied").toBeGreaterThanOrEqual(31);
      if (result.overflow > 0) problems.push(`${r.path}: page scrolls sideways by ${result.overflow}px`);
      for (const s of result.spill) problems.push(`${r.path}: ${s}`);
    }
    expect(problems).toEqual([]);
  });

  for (const size of [24, 32]) {
    test(`the landing never moves without a visible Pause, whatever the text size (${size}px text, 1440×900)`, async ({ page }) => {
      const cdp = await page.context().newCDPSession(page);
      await cdp.send("Page.enable");
      await cdp.send("Page.setFontSizes", { fontSizes: { standard: size, fixed: size } });
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto("/");
      const hero = page.locator("[data-hero-mode]");
      await expect(hero).toHaveAttribute("data-hero-state", /^(ready|fallback)$/, { timeout: 30_000 });
      await expect(hero).not.toHaveAttribute("data-hero-reason", "pending");
      if ((await hero.getAttribute("data-hero-mode")) === "webgl") await expect(page.getByRole("button", { name: "Pause" })).toBeVisible();
      else await expect(page.locator("canvas")).toHaveCount(0);
    });
  }
});

test.describe("axe at the ten widths", () => {
  test.setTimeout(240_000);
  for (const path of ["/", "/app/overview"]) {
    test(`${path} has no serious or critical violations at any of the ten widths`, async ({ page }) => {
      const bad: string[] = [];
      for (const w of WIDTHS) {
        await page.setViewportSize({ width: w, height: w <= 430 ? 844 : 900 });
        await page.goto(path);
        await page.waitForLoadState("networkidle");
        const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
        for (const v of results.violations.filter((x) => x.impact === "serious" || x.impact === "critical")) bad.push(`${w}px ${v.id} (${v.nodes.length})`);
      }
      expect(bad).toEqual([]);
    });
  }
});

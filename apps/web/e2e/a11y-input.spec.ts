import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { ROUTES, WIDTHS } from "./routes";
import { SOFTWARE_GL, openLive, play, slot, stage } from "./stage";

/**
 * Accessibility and input checks: touch on the 3D scene, whole-page keyboard walkthroughs, 200 % text (Chrome's
 * default font size, which is what browser text zoom changes), and axe at the ten widths. Software WebGL, so the
 * scene and its controls exist.
 */
test.use({
  viewport: { width: 1280, height: 800 },
  launchOptions: SOFTWARE_GL,
});

/** The middle of the opening scene, checked to be the scene's own box rather than text over it. */
async function sceneCentre(page: Page) {
  const box = (await slot(page, "haul").boundingBox())!;
  const at = { x: Math.round(box.x + box.width / 2), y: Math.round(box.y + box.height / 2) };
  expect(await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.closest("[data-stage-slot]")?.getAttribute("data-stage-slot"), at), "the gesture starts on the scene").toBe("haul");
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

test.describe("touch on the 3D scene", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });

  test("a vertical swipe that starts on the scene scrolls the page", async ({ page }) => {
    await openLive(page);
    const from = await sceneCentre(page);
    await swipe(page, from, 0, -Math.min(300, from.y - 20));
    await expect.poll(() => page.evaluate(() => scrollY), { message: "the page scrolled" }).toBeGreaterThan(100);
  });

  test("a sideways drag on a grocery moves it and leaves the page where it is", async ({ page }) => {
    await openLive(page);
    await page.waitForTimeout(2500);
    const box = (await slot(page, "haul").boundingBox())!;
    // two shelves: try a few places on both until a finger lands on one of the twelve
    for (const [fx, fy] of [[0.5, 0.36], [0.3, 0.36], [0.7, 0.36], [0.35, 0.8], [0.68, 0.8]] as const) {
      await swipe(page, { x: Math.round(box.x + box.width * fx), y: Math.round(box.y + box.height * fy) }, -90, 0);
      if (await stage(page).getAttribute("data-touched")) break;
    }
    await expect(stage(page)).toHaveAttribute("data-touched", "true");
    expect(await page.evaluate(() => scrollY), "the page did not scroll").toBe(0);
  });

  // A cheap guard beside the swipe: the effective touch-action under the scene keeps vertical panning for the
  // page and sideways drags for the groceries. It cannot see a script that blocks scrolling.
  test("the scene leaves vertical panning to the page (touch-action allows pan-y all the way up)", async ({ page }) => {
    await openLive(page);
    const at = await sceneCentre(page);
    const chain = await page.evaluate(({ x, y }) => {
      const out: string[] = [];
      for (let e: Element | null = document.elementFromPoint(x, y); e; e = e.parentElement) out.push(getComputedStyle(e).touchAction);
      return out;
    }, at);
    for (const action of chain) expect(["auto", "pan-y", "manipulation"]).toContain(action);
    expect(chain).toContain("pan-y");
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

/** Tab starts at the top of the page again, as it does right after loading; pressing Play had moved it to that button. */
const fromTheTop = (page: Page) =>
  page.evaluate(() => {
    document.body.tabIndex = -1;
    document.body.focus({ preventScroll: true });
    document.body.removeAttribute("tabindex");
  });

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
      if (path === "/") await play(page);
      else {
        // the walk compares two directions, so every control has to be there before the first one starts
        await expect(page.getByRole("button", { name: "Refresh API status" })).toBeEnabled({ timeout: 20_000 });
        await expect(page.getByRole("button", { name: /^(Play 3D scene|Pause motion)$/ })).toBeVisible({ timeout: 30_000 });
      }
      await fromTheTop(page);
      const forward = await walk(page, "Tab");
      expect(forward.length).toBeGreaterThan(10);
      expect.soft(await withoutFocusIndicator(page, forward), "stops whose look does not change on focus").toEqual([]);
      if (path === "/") {
        expect.soft(forward.some((s) => s.label.includes("Pause motion")), "Pause is reachable").toBe(true);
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
      await openLive(page);
      const pause = page.getByRole("button", { name: "Pause motion" });
      await expect(pause).toBeInViewport({ ratio: 1 });
      await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight / 2, behavior: "instant" }));
      await expect(pause, "and it stays while the page scrolls").toBeInViewport({ ratio: 1 });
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

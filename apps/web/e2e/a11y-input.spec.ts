import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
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

test.describe("touch on the 3D hero", () => {
  test.use({ hasTouch: true });

  test("tapping a stop opens its chapter", async ({ page }) => {
    await page.goto("/");
    await expect(hero(page)).toHaveAttribute("data-hero-state", /ready|paused/, { timeout: 30_000 });
    await page.getByRole("button", { name: "Stop 3 of 5: Understand" }).tap();
    await expect(page.locator("#understand")).toBeInViewport();
  });

  // Chrome's synthetic touch-scroll gesture does nothing in this headless Docker browser (a swipe on
  // plain text did not scroll either), so the guarantee is checked where the browser decides it: the
  // effective touch-action under the scene must keep vertical panning for the page. Real-device touch
  // scrolling is NOT TESTED.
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

/** Tab through the whole page and back; return each stop's label and whether it showed focus. */
async function walk(page: Page, key: "Tab" | "Shift+Tab", max: number) {
  const seen: { id: string; visible: boolean; label: string }[] = [];
  for (let i = 0; i < max; i++) {
    await page.keyboard.press(key);
    const info = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      if (!el || el === document.body) return null;
      el.dataset.walkId ??= String(Math.random());
      const cs = getComputedStyle(el);
      const visible = (cs.outlineStyle !== "none" && parseFloat(cs.outlineWidth) > 0) || cs.boxShadow !== "none";
      return { id: el.dataset.walkId, visible, label: `${el.tagName.toLowerCase()} ${(el.getAttribute("aria-label") ?? el.textContent ?? "").trim().slice(0, 40)}` };
    });
    if (!info) break; // walked off the end of the page
    if (seen.length && seen[seen.length - 1]!.id === info.id) throw new Error(`focus trapped on ${info.label}`);
    if (seen.some((s) => s.id === info.id)) break; // wrapped round
    seen.push(info);
  }
  return seen;
}

test.describe("keyboard walkthroughs", () => {
  for (const path of ["/", "/app/overview"]) {
    test(`${path}: every focus stop is reachable forwards and backwards, shows focus, and nothing traps it`, async ({ page }) => {
      await page.goto(path);
      if (path === "/") await expect(hero(page)).toHaveAttribute("data-hero-state", /ready|paused/, { timeout: 30_000 });
      const forward = await walk(page, "Tab", 200);
      expect(forward.length).toBeGreaterThan(10);
      expect(forward.filter((s) => !s.visible).map((s) => s.label)).toEqual([]);
      if (path === "/") {
        for (const name of ["Stop 1 of 5: Observe", "Pause", "Reset"]) expect(forward.some((s) => s.label.includes(name)), name).toBe(true);
      }
      const backward = await walk(page, "Shift+Tab", 200);
      expect(backward.length).toBeGreaterThan(10);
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

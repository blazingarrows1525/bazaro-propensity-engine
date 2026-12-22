import type { Page } from "@playwright/test";
import { contrastRatio, worstContrast, type RGB } from "./contrast";
import { clipOf, OUT, type Box } from "./shared";

/**
 * Layout measurements for the Loop 8 visual QA (written to probe.json). Each finding names where it is
 * ("tag#id > tag.class") and what it shows, so a reviewer can find it on the screenshot.
 */
export type Hit = { where: string; text: string; detail: string };
export type PageMeasure = {
  finalUrl: string;
  stage: string | null;
  overflowX: boolean;
  offscreen: Hit[];
  clippedText: Hit[];
  smallTargets: { name: string; w: number; h: number }[];
  navVisible: boolean;
  runningAnimations: { count: number; names: string[] };
  spacing: { gutter: [number, number] | null; sectionGaps: number[] };
  charts: { title: string; ratio: number; minFontPx: number | null; overlappingTicks: number; overlapPairs: string[] }[];
  emptyOrBroken: { reason: string; where: string }[];
};

/** Everything except the URL is measured in the page, after the caller has scrolled through it. */
export async function measurePage(page: Page): Promise<PageMeasure> {
  const m = await page.evaluate(() => {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const LIMIT = 20;
    const INTERACTIVE =
      "a[href],button,input:not([type=hidden]),select,textarea,summary,[role=button],[role=link],[role=slider],[role=tab],[role=switch],[role=checkbox],[role=radio],[role=menuitem]";
    const where = (e: Element | null): string => {
      const parts: string[] = [];
      for (let n = e; n && n !== document.body && parts.length < 4; n = n.parentElement) {
        let s = n.tagName.toLowerCase();
        if (n.id) {
          parts.unshift(`${s}#${n.id}`);
          break;
        }
        const cls = typeof n.className === "string" ? n.className.trim().split(/\s+/).filter((c) => c && !/[:[\]/]/.test(c)).slice(0, 2) : [];
        if (cls.length) s += `.${cls.join(".")}`;
        parts.unshift(s);
      }
      return parts.join(" > ");
    };
    const words = (e: Element) => (e.getAttribute("aria-label") || e.textContent || "").trim().replace(/\s+/g, " ").slice(0, 60);
    /** Visible to a sighted visitor: rendered, not transparent, and not clipped away like `sr-only`. */
    const shown = (e: Element) => {
      if (!e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return false;
      for (let n: Element | null = e, depth = 0; n && depth < 4; n = n.parentElement, depth++) {
        const s = getComputedStyle(n);
        if (s.clipPath === "inset(50%)" || s.clip === "rect(0px, 0px, 0px, 0px)") return false;
      }
      return true;
    };
    const ownText = (e: Element) => [...e.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && (n.textContent ?? "").trim() !== "");
    const isScroller = (s: CSSStyleDeclaration, p: Element) =>
      (/(auto|scroll)/.test(s.overflowX) && p.scrollWidth > p.clientWidth + 1) || (/(auto|scroll)/.test(s.overflowY) && p.scrollHeight > p.clientHeight + 1);
    /** The element's box after every clipping ancestor below <body>; `scrolled` when one of them scrolls. */
    const clipped = (e: Element) => {
      const r = e.getBoundingClientRect();
      let L = r.left, T = r.top, R = r.right, B = r.bottom, scrolled = false;
      for (let p = e.parentElement; p && p !== document.body && p !== document.documentElement; p = p.parentElement) {
        const s = getComputedStyle(p);
        if (s.overflowX !== "visible" || s.overflowY !== "visible") {
          const q = p.getBoundingClientRect();
          if (s.overflowX !== "visible") { L = Math.max(L, q.left); R = Math.min(R, q.right); }
          if (s.overflowY !== "visible") { T = Math.max(T, q.top); B = Math.min(B, q.bottom); }
          if (isScroller(s, p)) scrolled = true;
        }
        if (s.position === "fixed") break;
      }
      return { r, L, T, R, B, scrolled };
    };

    const out = {
      stage: document.querySelector("[data-stage]")?.getAttribute("data-stage") ?? null,
      overflowX: document.documentElement.scrollWidth > vw,
      offscreen: [] as { where: string; text: string; detail: string }[],
      clippedText: [] as { where: string; text: string; detail: string }[],
      smallTargets: [] as { name: string; w: number; h: number }[],
      navVisible: false,
      runningAnimations: { count: 0, names: [] as string[] },
      spacing: { gutter: null as [number, number] | null, sectionGaps: [] as number[] },
      charts: [] as { title: string; ratio: number; minFontPx: number | null; overlappingTicks: number; overlapPairs: string[] }[],
      emptyOrBroken: [] as { reason: string; where: string }[],
    };

    const targets: { e: Element; r: DOMRect }[] = [];
    for (const e of document.body.querySelectorAll("*")) {
      const tag = e.tagName.toLowerCase();
      if (e.closest("svg") && tag !== "svg") continue; // drawing internals: see charts below
      const media = /^(img|svg|canvas|video)$/.test(tag);
      const interactive = e.matches(INTERACTIVE);
      const text = ownText(e);
      if (!(media || interactive || text) || !shown(e)) continue;
      const c = clipped(e);
      if (c.r.width <= 1 || c.r.height <= 1) continue;
      if (c.R - c.L <= 0 || c.B - c.T <= 0) continue; // fully clipped on purpose, or scrolled out of its box
      if (interactive) targets.push({ e, r: c.r });
      if ((c.R > vw + 1 || c.L < -1) && out.offscreen.length < LIMIT) {
        out.offscreen.push({ where: where(e), text: words(e), detail: `spans x ${Math.round(c.L)} to ${Math.round(c.R)} of ${vw}` });
      }
      if (text && !c.scrolled && out.clippedText.length < LIMIT) {
        const shownW = (c.R - c.L) / c.r.width;
        const shownH = (c.B - c.T) / c.r.height;
        if (shownW < 0.98 || shownH < 0.98) {
          out.clippedText.push({ where: where(e), text: words(e), detail: `${Math.round(100 * shownW * shownH)}% shown by its container` });
        } else {
          const s = getComputedStyle(e);
          if (/(hidden|clip)/.test(s.overflowX) && e.scrollWidth > e.clientWidth + 1) {
            out.clippedText.push({ where: where(e), text: words(e), detail: s.textOverflow === "ellipsis" ? "truncated with an ellipsis" : "cut by its own overflow" });
          }
        }
      }
    }

    // WCAG 2.2 target size (2.5.8): under 24 × 24 px fails unless it is an inline link in a sentence, or
    // a 24 px circle on its centre meets no other target and no other small target's circle.
    const centre = (r: DOMRect) => [r.left + r.width / 2, r.top + r.height / 2] as const;
    const small = targets.filter(({ e, r }) => {
      if (r.width >= 24 && r.height >= 24) return false;
      const inlineLink = e.tagName === "A" && getComputedStyle(e).display === "inline" && (e.parentElement?.textContent ?? "").trim().length > words(e).length + 3;
      return !inlineLink;
    });
    for (const t of small) {
      if (out.smallTargets.length >= 30) break;
      const [cx, cy] = centre(t.r);
      const crowded = targets.some((o) => {
        if (o.e === t.e || o.e.contains(t.e) || t.e.contains(o.e)) return false;
        const dx = Math.max(o.r.left - cx, 0, cx - o.r.right);
        const dy = Math.max(o.r.top - cy, 0, cy - o.r.bottom);
        if (Math.hypot(dx, dy) < 12) return true; // its circle reaches another target
        if (!small.includes(o)) return false;
        const [ox, oy] = centre(o.r);
        return Math.hypot(ox - cx, oy - cy) < 24; // two small targets' circles overlap
      });
      if (crowded) out.smallTargets.push({ name: `${t.e.tagName.toLowerCase()} ${words(t.e)}`, w: Math.round(t.r.width), h: Math.round(t.r.height) });
    }

    out.navVisible = [...document.querySelectorAll('nav a[href], header a[href]:not([href^="#"]), header button[aria-haspopup], header button[aria-expanded], main a[href="/"]')].some((e) => {
      if (!shown(e)) return false;
      const r = e.getBoundingClientRect();
      return r.width > 1 && r.height > 1 && r.right > 0 && r.left < vw && r.bottom > 0 && r.top < vh;
    });

    const running = document.getAnimations().filter((a) => a.playState === "running");
    out.runningAnimations = {
      count: running.length,
      names: [...new Set(running.map((a) => {
        const kind = (a as CSSAnimation).animationName || (a as CSSTransition).transitionProperty || "script";
        const target = (a.effect as KeyframeEffect | null)?.target ?? null;
        return `${kind} on ${where(target)}`;
      }))].slice(0, 10),
    };

    const main = document.querySelector("main");
    if (main) {
      let L = Infinity, R = -Infinity;
      for (const e of main.querySelectorAll("*")) {
        if (!ownText(e) || e.closest("svg") || !shown(e)) continue;
        const c = clipped(e);
        if (c.r.width <= 1 || c.scrolled) continue;
        L = Math.min(L, c.r.left);
        R = Math.max(R, c.r.right);
      }
      out.spacing.gutter = L === Infinity ? null : [Math.round(L), Math.round(vw - R)];
      const secs = [...main.querySelectorAll("section")]
        .filter((s) => !s.parentElement?.closest("section") && shown(s))
        .map((s) => s.getBoundingClientRect())
        .filter((r) => r.height > 0)
        .sort((a, b) => a.top - b.top);
      out.spacing.sectionGaps = secs.slice(1).map((r, i) => Math.round(r.top - (secs[i]?.bottom ?? r.top)));
    }

    for (const f of document.querySelectorAll("main [role=img]")) {
      if (!shown(f)) continue;
      const r = f.getBoundingClientRect();
      const labelledBy = (f.getAttribute("aria-labelledby") ?? "").split(/\s+/).map((id) => document.getElementById(id)?.textContent ?? "").join(" ").trim();
      const title = (
        f.closest("figure")?.querySelector("h3")?.textContent ??
        f.querySelector("title")?.textContent ??
        (labelledBy || f.getAttribute("aria-label")?.split(/[.:]/)[0]) ??
        where(f)
      ).trim().slice(0, 60);
      if (r.width <= 8 || r.height <= 8) {
        out.emptyOrBroken.push({ reason: `a chart or image with no size (${Math.round(r.width)}×${Math.round(r.height)})`, where: title });
        continue;
      }
      const svg = f.matches("svg") ? f : f.querySelector("svg");
      if (!svg) {
        if (f.closest("figure")) out.emptyOrBroken.push({ reason: "a chart frame with nothing drawn in it", where: title });
        continue;
      }
      const texts = [...svg.querySelectorAll("text")].filter((t) => (t.textContent ?? "").trim() !== "" && shown(t));
      let minFont: number | null = null;
      const boxes: { r: DOMRect; text: string }[] = [];
      for (const t of texts) {
        const m = (t as SVGGraphicsElement).getScreenCTM();
        const px = parseFloat(getComputedStyle(t).fontSize) * (m ? Math.hypot(m.a, m.b) : 1);
        minFont = minFont === null ? px : Math.min(minFont, px);
        boxes.push({ r: t.getBoundingClientRect(), text: (t.textContent ?? "").trim().slice(0, 24) });
      }
      let overlaps = 0;
      const pairs: string[] = [];
      for (const [i, p] of boxes.entries()) {
        for (const q of boxes.slice(i + 1)) {
          const w = Math.min(p.r.right, q.r.right) - Math.max(p.r.left, q.r.left);
          const h = Math.min(p.r.bottom, q.r.bottom) - Math.max(p.r.top, q.r.top);
          if (w > 1 && h > 1) {
            overlaps++;
            if (pairs.length < 3) pairs.push(`"${p.text}" × "${q.text}"`);
          }
        }
      }
      out.charts.push({ title, ratio: +(r.width / r.height).toFixed(2), minFontPx: minFont === null ? null : +minFont.toFixed(1), overlappingTicks: overlaps, overlapPairs: pairs });
    }

    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const t = n.textContent ?? "";
      if (!/\b(undefined|NaN|Infinity)\b|\[object Object\]/.test(t)) continue;
      const el = n.parentElement;
      if (!el || el.closest("script,style,noscript") || !shown(el)) continue;
      out.emptyOrBroken.push({ reason: `shows "${t.trim().slice(0, 50)}"`, where: where(el) });
    }
    for (const img of document.images) {
      if (shown(img) && (!img.complete || img.naturalWidth === 0)) out.emptyOrBroken.push({ reason: "an image that did not load", where: where(img) });
    }
    for (const t of document.querySelectorAll("main table")) {
      if (shown(t) && !t.querySelector("tbody tr")) out.emptyOrBroken.push({ reason: "a table with no rows", where: where(t) });
    }
    for (const g of document.querySelectorAll("main [role=region], main figure, main section")) {
      if (!shown(g)) continue;
      const r = g.getBoundingClientRect();
      if (r.width > 0 && r.height < 8) out.emptyOrBroken.push({ reason: `a block ${Math.round(r.height)} px high`, where: where(g) });
    }
    return out;
  });
  return { finalUrl: page.url(), ...m };
}

export type FocusWalk = { stops: number; ringMissing: string[]; obscured: string[] };

/**
 * Tab through the page from the top (up to `max` stops). A stop fails when it shows no outline or
 * box-shadow ring (2.4.7), or when its centre is covered or off screen (2.4.11). Each failing stop is
 * cropped as focus-<prefix>-<n>.png.
 */
export async function walkFocus(page: Page, prefix: string, max = 80): Promise<FocusWalk> {
  await page.evaluate(() => {
    (document.activeElement as HTMLElement | null)?.blur?.();
    window.scrollTo({ top: 0, behavior: "instant" });
  });
  const walk: FocusWalk = { stops: 0, ringMissing: [], obscured: [] };
  let first: string | null = null;
  for (let i = 1; i <= max; i++) {
    await page.keyboard.press("Tab");
    // focus scrolls the page smoothly where motion is allowed: wait until scrolling has stopped
    await page.evaluate(
      () =>
        new Promise<void>((done) => {
          let last = `${window.scrollX},${window.scrollY}`;
          let still = 0;
          const timer = setInterval(() => {
            const now = `${window.scrollX},${window.scrollY}`;
            still = now === last ? still + 1 : 0;
            last = now;
            if (still >= 3) {
              clearInterval(timer);
              done();
            }
          }, 50);
          setTimeout(() => {
            clearInterval(timer);
            done();
          }, 2000);
        }),
    );
    const s = await page.evaluate(() => {
      const e = document.activeElement;
      if (!e || e === document.body || e === document.documentElement) return null;
      const key: string[] = [];
      for (let n: Element | null = e; n && n !== document.documentElement; n = n.parentElement) {
        key.unshift(`${n.tagName}:${n.parentElement ? [...n.parentElement.children].indexOf(n) : 0}`);
      }
      const where = (x: Element) => `${x.tagName.toLowerCase()}${x.id ? `#${x.id}` : ""} ${(x.getAttribute("aria-label") || x.textContent || "").trim().replace(/\s+/g, " ").slice(0, 40)}`;
      const cs = getComputedStyle(e);
      const ring = (cs.outlineStyle !== "none" && parseFloat(cs.outlineWidth) >= 1) || cs.boxShadow !== "none";
      const r = e.getBoundingClientRect();
      let obscuredBy: string | null = null;
      if (r.bottom <= 0 || r.top >= window.innerHeight || r.right <= 0 || r.left >= window.innerWidth) obscuredBy = "the edge of the screen";
      else {
        const cx = Math.min(window.innerWidth - 1, Math.max(0, r.left + r.width / 2));
        const cy = Math.min(window.innerHeight - 1, Math.max(0, r.top + r.height / 2));
        const hit = document.elementFromPoint(cx, cy);
        if (hit && hit !== e && !e.contains(hit) && !hit.contains(e)) obscuredBy = where(hit);
      }
      return { key: key.join("/"), name: where(e), ring, obscuredBy, box: { x: r.x, y: r.y, width: r.width, height: r.height } };
    });
    if (!s || s.key === first) break; // left the page, or came round to the first stop again
    first ??= s.key;
    walk.stops++;
    const problem = !s.ring ? walk.ringMissing : s.obscuredBy ? walk.obscured : null;
    if (problem) {
      problem.push(`${i}: ${s.name}${s.obscuredBy ? ` (under ${s.obscuredBy})` : ""}`);
      if (s.box.width > 0 && s.box.height > 0) {
        await page.screenshot({ path: `${OUT}/focus-${prefix}-${i}.png`, clip: clipOf(page, s.box, 14) }).catch(() => undefined);
      }
    }
  }
  return walk;
}

export type SceneText = { name: string; contrastMin: number; threshold: number; overlapsOverlay: string[]; evidence: string | null };

type TextItem = {
  id: string;
  name: string;
  color: string;
  alpha: number;
  large: boolean;
  rects: Box[];
  overlaps: string[];
};

/** RGBA bytes of the pixels inside one box of a decoded viewport capture. */
function pixelsIn(raw: Buffer, width: number, height: number, r: Box): Uint8ClampedArray {
  const x0 = Math.max(0, Math.floor(r.x));
  const x1 = Math.min(width, Math.ceil(r.x + r.width));
  const y0 = Math.max(0, Math.floor(r.y));
  const y1 = Math.min(height, Math.ceil(r.y + r.height));
  if (x1 <= x0 || y1 <= y0) return new Uint8ClampedArray(0);
  const out = new Uint8ClampedArray((x1 - x0) * (y1 - y0) * 4);
  for (let y = y0; y < y1; y++) out.set(raw.subarray((y * width + x0) * 4, (y * width + x1) * 4), (y - y0) * (x1 - x0) * 4);
  return out;
}

/**
 * Contrast of text against the pixels actually drawn behind it, for text that may sit over the 3D
 * scene (axe cannot see a canvas). All visible text in the region is made transparent at once (through
 * the CSSOM, which the app's CSP allows; the layout does not move), the viewport is captured once, and
 * each text's lowest contrast with any pixel under its line boxes is kept. Text below its WCAG threshold
 * is cropped as it looks, to contrast-<evidence>-<n>.png.
 * `region` is a CSS selector.
 * `scratch` is a blank page (no app CSP) used to decode the capture and the colours.
 */
export async function sceneText(page: Page, scratch: Page, region: string, evidence: string): Promise<SceneText[]> {
  const items: TextItem[] = await page.evaluate((sel) => {
    const root = document.querySelector(sel);
    if (!root) return [];
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const shown = (e: Element) => {
      if (!e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return false;
      for (let n: Element | null = e; n; n = n.parentElement) {
        const s = getComputedStyle(n);
        if (s.clipPath === "inset(50%)" || s.clip === "rect(0px, 0px, 0px, 0px)") return false; // sr-only, also a cell deep inside a hidden table
      }
      return true;
    };
    const ownText = (e: Element) => [...e.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && (n.textContent ?? "").trim() !== "");
    // nor can the end of a line that has scrolled under a button in the corner of the window
    const corner = [...document.querySelectorAll("button")].filter((b) => getComputedStyle(b).position === "fixed").map((b) => b.getBoundingClientRect());
    const uncovered = (r: { x: number; y: number; width: number; height: number }) => {
      const b = corner.find((q) => r.x < q.right && r.x + r.width > q.left && r.y < q.bottom && r.y + r.height > q.top);
      return b ? { ...r, width: b.left - r.x } : r;
    };
    // text scrolled under the sticky header cannot be seen: measuring it against the header itself means nothing
    let covered = 0;
    for (const h of document.querySelectorAll("header, [role=banner]")) {
      const s = getComputedStyle(h);
      const q = h.getBoundingClientRect();
      if ((s.position === "fixed" || s.position === "sticky") && q.top <= 0) covered = Math.max(covered, q.bottom);
    }
    const label = (x: Element) => `${x.tagName.toLowerCase()}${x.id ? `#${x.id}` : ""} "${(x.textContent ?? "").trim().replace(/\s+/g, " ").slice(0, 40)}"`;
    // overlays: positioned elements that paint something (text, a fill, or a control), smaller than a
    // whole layer; full-size wrappers are not objects that can cross text
    const overlays = [...root.querySelectorAll("*")].filter((o) => {
      const s = getComputedStyle(o);
      if (s.position !== "absolute" && s.position !== "fixed") return false;
      if (!shown(o) || o.tagName === "CANVAS" || o.querySelector("canvas")) return false;
      const q = o.getBoundingClientRect();
      if (q.width <= 1 || q.height <= 1 || q.width * q.height > 0.4 * vw * vh) return false;
      const paints = ownText(o) || o.matches("button, a, [role=button]") || !/rgba\(0, 0, 0, 0\)|transparent/.test(s.backgroundColor);
      return paints;
    });
    const found: { id: string; name: string; color: string; alpha: number; large: boolean; rects: { x: number; y: number; width: number; height: number }[]; overlaps: string[] }[] = [];
    let id = 0;
    for (const e of root.querySelectorAll("*")) {
      if (found.length >= 32) break;
      // the scene's own labels ride on moving products, so they would move between reading their place and the
      // screenshot; each carries a solid chip, checked exactly by chipContrast instead
      if (!ownText(e) || e.closest("svg") || e.closest(".stage-words") || !shown(e)) continue;
      // only the element's own text: a child's text (a badge, a screen-reader table) has its own colour and place
      const rects = [...e.childNodes]
        .filter((n) => n.nodeType === Node.TEXT_NODE && (n.textContent ?? "").trim() !== "")
        .flatMap((n) => {
          const range = document.createRange();
          range.selectNodeContents(n);
          return [...range.getClientRects()];
        })
        .filter((r) => r.width > 2 && r.height > 2 && r.right > 0 && r.left < vw && r.bottom > covered + 2 && r.top < vh)
        .map((r) => uncovered({ x: r.x, y: Math.max(r.y, covered), width: r.width, height: r.bottom - Math.max(r.y, covered) }))
        .filter((r) => r.width > 2);
      if (!rects.length) continue;
      const cs = getComputedStyle(e);
      let alpha = 1;
      for (let n: Element | null = e; n; n = n.parentElement) alpha *= parseFloat(getComputedStyle(n).opacity);
      const size = parseFloat(cs.fontSize);
      const overlaps = overlays
        .filter((o) => !o.contains(e) && !e.contains(o))
        .filter((o) => {
          const q = o.getBoundingClientRect();
          return rects.some((r) => Math.min(r.x + r.width, q.right) - Math.max(r.x, q.left) > 1 && Math.min(r.y + r.height, q.bottom) - Math.max(r.y, q.top) > 1);
        })
        .map(label)
        .slice(0, 3);
      e.setAttribute("data-v8-text", String(++id));
      found.push({ id: String(id), name: label(e), color: cs.color, alpha, large: size >= 24 || (size >= 18.66 && parseInt(cs.fontWeight, 10) >= 700), rects, overlaps });
    }
    return found;
  }, region);
  if (!items.length) return [];

  const colours = await scratch.evaluate((list) => {
    const c = document.createElement("canvas");
    c.width = c.height = 1;
    const ctx = c.getContext("2d", { willReadFrequently: true })!;
    return list.map((colour) => {
      ctx.clearRect(0, 0, 1, 1);
      ctx.fillStyle = colour;
      ctx.fillRect(0, 0, 1, 1);
      return [...ctx.getImageData(0, 0, 1, 1).data];
    });
  }, items.map((i) => i.color));

  // hide every measured text, keeping aside any inline value it already had
  await page.evaluate(() => {
    const w = window as unknown as { __v8prev?: Map<Element, [string, string, string][]> };
    w.__v8prev = new Map();
    const props = ["color", "-webkit-text-fill-color", "text-shadow"];
    for (const e of document.querySelectorAll("[data-v8-text]")) {
      for (const n of [e, ...e.querySelectorAll("*")]) {
        const s = (n as HTMLElement).style;
        if (!w.__v8prev.has(n)) w.__v8prev.set(n, props.map((p) => [p, s.getPropertyValue(p), s.getPropertyPriority(p)]));
        s.setProperty("color", "transparent", "important");
        s.setProperty("-webkit-text-fill-color", "transparent", "important");
        s.setProperty("text-shadow", "none", "important");
      }
    }
  });
  await page.waitForTimeout(80);
  const png = await page.screenshot();
  await page.evaluate(() => {
    const w = window as unknown as { __v8prev?: Map<Element, [string, string, string][]> };
    for (const [n, props] of w.__v8prev ?? []) {
      const s = (n as HTMLElement).style;
      for (const [p, value, priority] of props) {
        if (value) s.setProperty(p, value, priority);
        else s.removeProperty(p);
      }
    }
    w.__v8prev = undefined;
  });

  const decoded = await scratch.evaluate(async (src) => {
    const img = new Image();
    img.src = `data:image/png;base64,${src}`;
    await img.decode();
    const c = document.createElement("canvas");
    c.width = img.naturalWidth;
    c.height = img.naturalHeight;
    const ctx = c.getContext("2d", { willReadFrequently: true })!;
    ctx.drawImage(img, 0, 0);
    const d = ctx.getImageData(0, 0, c.width, c.height).data;
    let s = "";
    for (let i = 0; i < d.length; i += 0x8000) s += String.fromCharCode(...d.subarray(i, i + 0x8000));
    return { width: c.width, height: c.height, raw: btoa(s) };
  }, png.toString("base64"));
  const raw = Buffer.from(decoded.raw, "base64");

  const results: SceneText[] = [];
  for (const [k, it] of items.entries()) {
    const rgba = colours[k] ?? [0, 0, 0, 255];
    const text: RGB = [rgba[0] ?? 0, rgba[1] ?? 0, rgba[2] ?? 0];
    const alpha = ((rgba[3] ?? 255) / 255) * it.alpha;
    let worst = Infinity;
    for (const r of it.rects) {
      const px = pixelsIn(raw, decoded.width, decoded.height, r);
      if (px.length) worst = Math.min(worst, worstContrast(text, px, alpha));
    }
    if (worst === Infinity) continue; // every line box lay outside the capture
    const threshold = it.large ? 3 : 4.5;
    let file: string | null = null;
    if (worst < threshold) {
      const box = it.rects.reduce((u, r) => {
        const x = Math.min(u.x, r.x);
        const y = Math.min(u.y, r.y);
        return { x, y, width: Math.max(u.x + u.width, r.x + r.width) - x, height: Math.max(u.y + u.height, r.y + r.height) - y };
      });
      file = `contrast-${evidence}-${k + 1}.png`;
      await page.screenshot({ path: `${OUT}/${file}`, clip: clipOf(page, box, 12) }).catch(() => undefined);
    }
    results.push({ name: it.name, contrastMin: +worst.toFixed(2), threshold, overlapsOverlay: it.overlaps, evidence: file });
  }
  await page.evaluate(() => document.querySelectorAll("[data-v8-text]").forEach((e) => e.removeAttribute("data-v8-text")));
  return results;
}

/** The scene's labels on screen: each one's text against its own solid chip, from the computed colours. */
export async function chipContrast(page: Page): Promise<{ name: string; ratio: number }[]> {
  const chips = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>(".stage-words .stage-tag")]
      .filter((t) => t.dataset.seen === "1" && t.checkVisibility({ opacityProperty: true, visibilityProperty: true }))
      .map((t) => ({ name: (t.textContent ?? "").trim().slice(0, 40), color: getComputedStyle(t).color, background: getComputedStyle(t).backgroundColor })),
  );
  const rgb = (c: string): RGB | null => {
    const m = c.match(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?\)/);
    return m && (m[4] === undefined || Number(m[4]) === 1) ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
  };
  return chips.map((c) => {
    const [text, chip] = [rgb(c.color), rgb(c.background)];
    // a chip without a solid colour cannot be read reliably over a moving scene: it counts as failing
    return { name: c.name, ratio: text && chip ? Math.round(contrastRatio(text, chip) * 100) / 100 : 0 };
  });
}

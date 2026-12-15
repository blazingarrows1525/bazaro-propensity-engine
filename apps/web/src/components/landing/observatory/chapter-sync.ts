/**
 * Pure helpers for the scroll story (docs/frontend/visual-upgrade/SCROLL_STORYBOARD.md).
 * A chapter is "in view" when it crosses a zero-height line 45% down the viewport. Unlike an
 * intersection ratio, a line also catches chapters taller than the viewport. On tablets the scene is
 * pinned above the text and covers the upper half, so the line sits lower there.
 */
export const FOCUS_LINE = 0.45;
export const FOCUS_LINE_STACKED = 0.72;
/**
 * The landing stage's media queries, the same conditions as .story in globals.css. In rem, as the utility
 * classes have them, so layout and behaviour change together when the reader enlarges their text.
 */
export const STAGE_NONE = "(max-width: 47.99rem)";
export const STAGE_WIDE = "(min-width: 48rem)";
/** the scene is pinned above the text it belongs to */
export const STAGE_ABOVE = "(prefers-reduced-motion: no-preference) and (min-width: 48rem) and (max-width: 63.99rem) and (min-height: 40rem)";
/** The focus line for the current layout: lower where the scene is pinned above the text. */
export function focusLine(): number {
  return typeof window !== "undefined" && window.matchMedia?.(STAGE_ABOVE).matches ? FOCUS_LINE_STACKED : FOCUS_LINE;
}
export const lineMargin = (line: number) => `-${Math.round(line * 100)}% 0px -${Math.round((1 - line) * 100)}% 0px`;

export interface LineEntry {
  index: number;
  isIntersecting: boolean;
}

/** The chapters touching the line after these entries, and the lowest of them (null in a gap). */
export function nextActive(intersecting: ReadonlySet<number>, entries: readonly LineEntry[]): { intersecting: Set<number>; active: number | null } {
  const next = new Set(intersecting);
  for (const e of entries) {
    if (e.isIntersecting) next.add(e.index);
    else next.delete(e.index);
  }
  return { intersecting: next, active: next.size ? Math.min(...next) : null };
}

/**
 * Closed while the page scrolls because of a stop button, so the chapters it passes on the way do
 * not move the camera. It opens only on a real signal:
 * - the target chapter reaches the focus line (silently: the button already set that stop);
 * - the visitor takes over (wheel, touch, scroll keys, a pointer press): it opens at once, and when
 *   that scroll ends `onRelease` re-checks where the page really is;
 * - 4 s pass (last resort), with the same re-check.
 * A bare `scrollend` never opens it: Chromium can fire one mid-scroll on a janky main thread.
 */
export class ScrollGate {
  private target: number | null = null;
  private max: ReturnType<typeof setTimeout> | undefined;
  private recheckOnEnd = false;
  /** set by a Reset: this lock ends without re-checking the stop */
  private silent = false;

  constructor(private readonly onRelease?: () => void) {}

  /** `onLineNow`: the chapter on the line when the button is pressed; if it is the target, no lock is needed. */
  lock(target: number, onLineNow: number | null = null): void {
    this.dispose();
    this.recheckOnEnd = false;
    this.silent = false;
    if (onLineNow === target) return;
    this.target = target;
    this.max = setTimeout(() => this.release(), 4000);
  }

  /** A Reset: keep ignoring the passed chapters, but never re-check the stop when this scroll ends. */
  cancelRecheck(): void {
    this.recheckOnEnd = false;
    this.silent = true;
  }

  /** Whether a chapter reaching the line may set the stop now. */
  accept(active: number): boolean {
    if (this.target === null) return true;
    if (active === this.target) this.dispose();
    return false;
  }

  /** The visitor scrolled, touched, pressed a scroll key or a pointer: their scroll wins. */
  onUserInput(): void {
    if (this.target === null) return;
    this.dispose();
    this.silent = false;
    this.recheckOnEnd = true;
  }

  onScrollEnd(): void {
    if (!this.recheckOnEnd) return;
    this.recheckOnEnd = false;
    this.onRelease?.();
  }

  isLocked(): boolean {
    return this.target !== null;
  }

  /** Opens silently (unmount, the target arrived, or a new lock). */
  dispose(): void {
    clearTimeout(this.max);
    this.max = undefined;
    this.target = null;
  }

  private release(): void {
    this.dispose();
    if (!this.silent) this.onRelease?.();
  }
}

const SCROLL_KEYS = new Set(["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "]);
/** Elements whose own pointer, touch or key handling is "using a control", not scrolling the page. */
const CONTROL = 'button, a[href], input, select, textarea, summary, [contenteditable], [role="button"], [role="slider"], [role="radio"], [role="tab"], [role="link"]';

/**
 * Whether an input event is the visitor scrolling the page themselves (which overrides a stop
 * button's scroll), as opposed to using a control: a click or tap on Reset, Space on a button or
 * the arrow keys inside the stop group must not count, or a Reset made mid-scroll would be undone.
 */
export function isScrollTakeover(e: { type: string; key?: string; target: EventTarget | null }, root: Element): boolean {
  const t = e.target instanceof Element ? e.target : null;
  const onControl = !!t?.closest(CONTROL);
  if (e.type === "wheel") return true;
  if (e.type === "touchstart") return !onControl;
  if (e.type === "pointerdown") return t === root; // the page's own scrollbar
  if (e.type === "keydown") return !onControl && SCROLL_KEYS.has(e.key ?? "");
  return false;
}

/**
 * The chapter for where the page actually is: the one the focus line falls in, else (in a gap)
 * the last one above the line, else null (still in the hero). `rects` are in chapter order.
 */
export function chapterAtLine(rects: readonly ({ top: number; bottom: number } | null)[], line: number): number | null {
  let lastAbove: number | null = null;
  for (const [i, r] of rects.entries()) {
    if (!r) continue;
    if (r.top <= line && r.bottom >= line) return i;
    if (r.bottom < line) lastAbove = i;
  }
  return lastAbove;
}

/**
 * Chromium sometimes fires `scrollend` right after a smooth scroll starts, while the page is still
 * moving (seen under load in headless runs). Act on a scrollend only if the page has really stopped
 * `waitMs` later; the genuine scrollend at the true end still arrives. Returns the event handler
 * (with a `cancel` for cleanup).
 */
export function settledScrollEnd(onEnd: () => void, getY: () => number, waitMs = 150): (() => void) & { cancel(): void } {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const handler = () => {
    clearTimeout(timer);
    const y = getY();
    timer = setTimeout(() => {
      if (getY() === y) onEnd();
    }, waitMs);
  };
  return Object.assign(handler, { cancel: () => clearTimeout(timer) });
}


/**
 * Pure helpers for the scroll story (docs/frontend/visual-upgrade/SCROLL_STORYBOARD.md).
 * A chapter is "in view" when it crosses a zero-height line 45% down the viewport. Unlike an
 * intersection ratio, a line also catches chapters taller than the viewport.
 */
export const FOCUS_LINE_MARGIN = "-45% 0px -55% 0px";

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

  constructor(private readonly onRelease?: () => void) {}

  lock(target: number): void {
    this.dispose();
    this.recheckOnEnd = false;
    this.target = target;
    this.max = setTimeout(() => this.release(), 4000);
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
    this.onRelease?.();
  }
}

const SCROLL_KEYS = new Set(["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "]);

/**
 * Whether an input event is the visitor scrolling the page themselves (which overrides a stop
 * button's scroll), as opposed to using a control: a click on Reset, Space on a button or the
 * arrow keys inside the stop group must not count, or a Reset made mid-scroll would be undone.
 */
export function isScrollTakeover(e: { type: string; key?: string; target: EventTarget | null }, root: Element): boolean {
  if (e.type === "wheel" || e.type === "touchstart") return true;
  if (e.type === "pointerdown") return e.target === root; // the page's own scrollbar
  if (e.type === "keydown") {
    const t = e.target as Element | null;
    const onPage = !t || t === root || t === root.ownerDocument?.body;
    return onPage && SCROLL_KEYS.has(e.key ?? "");
  }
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


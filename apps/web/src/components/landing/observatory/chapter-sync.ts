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
 * not move the camera. It opens when the target chapter reaches the focus line, when the scroll
 * ends (`scrollend`, e.g. the visitor took over), or after 4 s as a last resort. No short timer:
 * under load a smooth scroll's frames can be far apart, and a timer would open the gate mid-way.
 * Opening any way but the target's arrival calls `onRelease`, so the caller can re-check which
 * chapter is actually on the line (crossings during the lock were ignored).
 */
export class ScrollGate {
  private target: number | null = null;
  private max: ReturnType<typeof setTimeout> | undefined;

  constructor(private readonly onRelease?: () => void) {}

  lock(target: number): void {
    this.dispose();
    this.target = target;
    this.max = setTimeout(() => this.release(), 4000);
  }

  /**
   * Whether a chapter reaching the line may set the stop now. The target's arrival opens the gate
   * but is not accepted: the button already set that stop, and a Reset made mid-scroll must stand.
   */
  accept(active: number): boolean {
    if (this.target === null) return true;
    if (active === this.target) this.dispose();
    return false;
  }

  onScrollEnd(): void {
    if (this.target !== null) this.release();
  }

  isLocked(): boolean {
    return this.target !== null;
  }

  /** Opens silently (unmount, or a new lock). */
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


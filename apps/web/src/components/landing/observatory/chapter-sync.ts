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
 * not move the camera. Opens after `quietMs` without a scroll event, or `maxMs` after locking.
 */
export class ScrollGate {
  private locked = false;
  private quiet: ReturnType<typeof setTimeout> | undefined;
  private max: ReturnType<typeof setTimeout> | undefined;

  constructor(
    private readonly quietMs = 150,
    private readonly maxMs = 2000,
  ) {}

  lock(): void {
    this.dispose();
    this.locked = true;
    this.max = setTimeout(() => this.open(), this.maxMs);
    this.armQuiet();
  }

  onScroll(): void {
    if (this.locked) this.armQuiet();
  }

  isLocked(): boolean {
    return this.locked;
  }

  dispose(): void {
    clearTimeout(this.quiet);
    clearTimeout(this.max);
    this.quiet = this.max = undefined;
    this.locked = false;
  }

  private armQuiet(): void {
    clearTimeout(this.quiet);
    this.quiet = setTimeout(() => this.open(), this.quietMs);
  }

  private open(): void {
    this.dispose();
  }
}

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FOCUS_LINE_MARGIN, ScrollGate, nextActive } from "./chapter-sync";

describe("nextActive (which chapter crosses the focus line)", () => {
  it("activates the chapter that enters the line", () => {
    const r = nextActive(new Set(), [{ index: 2, isIntersecting: true }]);
    expect([...r.intersecting]).toEqual([2]);
    expect(r.active).toBe(2);
  });

  it("moves to the next chapter when one leaves and another enters", () => {
    const r = nextActive(new Set([2]), [
      { index: 2, isIntersecting: false },
      { index: 3, isIntersecting: true },
    ]);
    expect(r.active).toBe(3);
  });

  it("returns null in a gap between chapters, so the caller keeps the current stop", () => {
    const r = nextActive(new Set([3]), [{ index: 3, isIntersecting: false }]);
    expect(r.intersecting.size).toBe(0);
    expect(r.active).toBeNull();
  });

  it("picks the lowest index when two touch the line", () => {
    expect(nextActive(new Set([1, 2]), []).active).toBe(1);
  });

  it("does not mutate its input", () => {
    const before = new Set([1]);
    nextActive(before, [{ index: 4, isIntersecting: true }]);
    expect([...before]).toEqual([1]);
  });

  it("uses a zero-height line at 45% of the viewport", () => {
    expect(FOCUS_LINE_MARGIN).toBe("-45% 0px -55% 0px");
  });
});

describe("ScrollGate", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("is open before any lock", () => {
    expect(new ScrollGate().isLocked()).toBe(false);
  });

  it("stays locked while scroll events keep coming, then opens after the quiet period", () => {
    const g = new ScrollGate();
    g.lock();
    expect(g.isLocked()).toBe(true);
    vi.advanceTimersByTime(100);
    g.onScroll();
    vi.advanceTimersByTime(140);
    expect(g.isLocked()).toBe(true);
    vi.advanceTimersByTime(10);
    expect(g.isLocked()).toBe(false);
  });

  it("opens after the maximum even if scrolling never stops", () => {
    const g = new ScrollGate();
    g.lock();
    for (let t = 0; t < 1950; t += 50) {
      vi.advanceTimersByTime(50);
      g.onScroll();
    }
    expect(g.isLocked()).toBe(true);
    vi.advanceTimersByTime(50);
    expect(g.isLocked()).toBe(false);
  });

  it("dispose clears its timers", () => {
    const g = new ScrollGate();
    g.lock();
    g.dispose();
    expect(vi.getTimerCount()).toBe(0);
    expect(g.isLocked()).toBe(false);
  });
});

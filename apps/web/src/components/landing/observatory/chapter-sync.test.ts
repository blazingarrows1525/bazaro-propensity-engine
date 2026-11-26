import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FOCUS_LINE_MARGIN, ScrollGate, nextActive, settledScrollEnd } from "./chapter-sync";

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

  it("is open before any lock and accepts every chapter", () => {
    const g = new ScrollGate();
    expect(g.isLocked()).toBe(false);
    expect(g.accept(2)).toBe(true);
  });

  it("ignores every chapter a stop button's scroll reaches, and opens when the target arrives", () => {
    const g = new ScrollGate();
    g.lock(4);
    expect(g.accept(1)).toBe(false);
    expect(g.accept(2)).toBe(false);
    expect(g.accept(3)).toBe(false);
    expect(g.isLocked()).toBe(true);
    // the button already set this stop; its arrival only opens the gate, so a Reset made mid-scroll stands
    expect(g.accept(4)).toBe(false);
    expect(g.isLocked()).toBe(false);
    expect(g.accept(2)).toBe(true);
  });

  it("no timer opens it early, however slow the frames are", () => {
    const g = new ScrollGate();
    g.lock(4);
    vi.advanceTimersByTime(3999);
    expect(g.accept(2)).toBe(false);
  });

  it("opens when the scroll ends, e.g. the visitor took over", () => {
    const g = new ScrollGate();
    g.lock(4);
    g.onScrollEnd();
    expect(g.isLocked()).toBe(false);
  });

  it("opens at 4 s as a last resort", () => {
    const g = new ScrollGate();
    g.lock(4);
    vi.advanceTimersByTime(4000);
    expect(g.isLocked()).toBe(false);
  });

  it("dispose clears its timer", () => {
    const g = new ScrollGate();
    g.lock(1);
    g.dispose();
    expect(vi.getTimerCount()).toBe(0);
    expect(g.isLocked()).toBe(false);
  });

  describe("release (the visitor took over, or the scroll never reached its target)", () => {
    it("reports a release when the scroll ends before the target arrives", () => {
      const onRelease = vi.fn();
      const g = new ScrollGate(onRelease);
      g.lock(4);
      g.onScrollEnd();
      expect(onRelease).toHaveBeenCalledTimes(1);
    });

    it("reports a release at the 4 s timeout", () => {
      const onRelease = vi.fn();
      const g = new ScrollGate(onRelease);
      g.lock(4);
      vi.advanceTimersByTime(4000);
      expect(onRelease).toHaveBeenCalledTimes(1);
    });

    it("stays silent when the target arrives, on an ordinary scrollend, and on dispose", () => {
      const onRelease = vi.fn();
      const g = new ScrollGate(onRelease);
      g.lock(4);
      g.accept(4);
      g.onScrollEnd(); // the gate is already open: an ordinary scrollend
      g.lock(2);
      g.dispose();
      expect(onRelease).not.toHaveBeenCalled();
    });
  });
});

describe("settledScrollEnd (Chromium can fire scrollend while a smooth scroll is still moving)", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("ignores a scrollend after which the page keeps moving", () => {
    let y = 150;
    const onEnd = vi.fn();
    const handler = settledScrollEnd(onEnd, () => y);
    handler();
    y = 600; // the smooth scroll carries on
    vi.advanceTimersByTime(150);
    expect(onEnd).not.toHaveBeenCalled();
  });

  it("passes on a scrollend after which the page has really stopped", () => {
    const onEnd = vi.fn();
    const handler = settledScrollEnd(onEnd, () => 1800);
    handler();
    vi.advanceTimersByTime(149);
    expect(onEnd).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(onEnd).toHaveBeenCalledTimes(1);
  });

  it("a newer scrollend replaces a pending check", () => {
    const onEnd = vi.fn();
    const handler = settledScrollEnd(onEnd, () => 10);
    handler();
    vi.advanceTimersByTime(100);
    handler();
    vi.advanceTimersByTime(150);
    expect(onEnd).toHaveBeenCalledTimes(1);
  });
});


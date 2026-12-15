import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FOCUS_LINE_MARGIN, FOCUS_LINE_STACKED, lineMargin, ScrollGate, chapterAtLine, isScrollTakeover, nextActive, settledScrollEnd } from "./chapter-sync";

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
    expect(lineMargin(FOCUS_LINE_STACKED)).toBe("-72% 0px -28% 0px"); // tablets: below the pinned scene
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

  it("ignores a scroll end the visitor did not cause (Chromium can fire it mid-scroll under load)", () => {
    const onRelease = vi.fn();
    const g = new ScrollGate(onRelease);
    g.lock(4);
    g.onScrollEnd();
    expect(g.isLocked()).toBe(true);
    expect(onRelease).not.toHaveBeenCalled();
  });

  it("opens at once when the visitor takes over, and re-checks the line when that scroll ends", () => {
    const onRelease = vi.fn();
    const g = new ScrollGate(onRelease);
    g.lock(4);
    g.onUserInput();
    expect(g.isLocked()).toBe(false);
    expect(onRelease).not.toHaveBeenCalled();
    g.onScrollEnd();
    expect(onRelease).toHaveBeenCalledTimes(1);
    g.onScrollEnd(); // an ordinary later scroll end
    expect(onRelease).toHaveBeenCalledTimes(1);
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
    it("reports a release when the visitor's own scroll ends before the target arrives", () => {
      const onRelease = vi.fn();
      const g = new ScrollGate(onRelease);
      g.lock(4);
      g.onUserInput();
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

describe("chapterAtLine (the stop for wherever the page actually is)", () => {
  const rects = [
    { top: -900, bottom: -100 },
    { top: 0, bottom: 300 },
    { top: 400, bottom: 900 },
  ];
  it("is the chapter the line falls in", () => {
    expect(chapterAtLine(rects, 200)).toBe(1);
    expect(chapterAtLine(rects, 500)).toBe(2);
  });
  it("in a gap, is the last chapter above the line", () => {
    expect(chapterAtLine(rects, 350)).toBe(1);
  });
  it("above the first chapter, is null (the hero)", () => {
    expect(chapterAtLine([{ top: 500, bottom: 900 }], 200)).toBeNull();
  });
  it("skips unregistered chapters", () => {
    expect(chapterAtLine([null, { top: 0, bottom: 300 }], 100)).toBe(1);
  });
});

describe("isScrollTakeover (only the visitor scrolling the page counts, not using a control)", () => {
  const root = document.documentElement;
  const button = document.createElement("button");
  it("the wheel always counts", () => {
    expect(isScrollTakeover({ type: "wheel", target: button }, root)).toBe(true);
  });
  it("a pointer press counts only on the page itself (its scrollbar), not on a control like Reset", () => {
    expect(isScrollTakeover({ type: "pointerdown", target: root }, root)).toBe(true);
    expect(isScrollTakeover({ type: "pointerdown", target: button }, root)).toBe(false);
  });
  it("scroll keys count only when no control has focus", () => {
    expect(isScrollTakeover({ type: "keydown", key: "PageDown", target: document.body }, root)).toBe(true);
    expect(isScrollTakeover({ type: "keydown", key: " ", target: button }, root)).toBe(false);
    expect(isScrollTakeover({ type: "keydown", key: "ArrowDown", target: button }, root)).toBe(false);
    expect(isScrollTakeover({ type: "keydown", key: "a", target: document.body }, root)).toBe(false);
  });
});

describe("final review fixes", () => {
  const root = document.documentElement;
  const button = document.createElement("button");
  const heading = document.createElement("h2");
  heading.tabIndex = -1;
  const text = document.createElement("p");

  it("a tap on a control is not a takeover; a touch on the page is", () => {
    expect(isScrollTakeover({ type: "touchstart", target: button }, root)).toBe(false);
    expect(isScrollTakeover({ type: "touchstart", target: text }, root)).toBe(true);
  });

  it("scroll keys count when focus is on a chapter heading (where a stop press puts it), not on a control", () => {
    expect(isScrollTakeover({ type: "keydown", key: "PageUp", target: heading }, root)).toBe(true);
    expect(isScrollTakeover({ type: "keydown", key: " ", target: heading }, root)).toBe(true);
    expect(isScrollTakeover({ type: "keydown", key: " ", target: button }, root)).toBe(false);
  });

  it("does not lock at all when the target chapter is already on the line", () => {
    const g = new ScrollGate();
    g.lock(3, 3);
    expect(g.isLocked()).toBe(false);
    g.lock(3, 1);
    expect(g.isLocked()).toBe(true);
  });

  it("after Reset, neither the visitor's scroll end nor the 4 s limit re-checks the stop", () => {
    vi.useFakeTimers();
    const onRelease = vi.fn();
    const g = new ScrollGate(onRelease);
    g.lock(4, null);
    g.cancelRecheck(); // Reset mid stop-scroll: crossings still ignored, the limit stays silent
    expect(g.isLocked()).toBe(true);
    vi.advanceTimersByTime(4000);
    expect(onRelease).not.toHaveBeenCalled();
    g.lock(4, null);
    g.onUserInput();
    g.cancelRecheck(); // Reset after a wheel takeover, before that scroll settles
    g.onScrollEnd();
    expect(onRelease).not.toHaveBeenCalled();
    vi.useRealTimers();
  });
});


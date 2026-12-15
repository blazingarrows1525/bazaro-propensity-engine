"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState, type Dispatch, type ReactNode } from "react";
import { FOCUS_LINE, FOCUS_LINE_STACKED, ScrollGate, chapterAtLine, isScrollTakeover, lineMargin, nextActive, settledScrollEnd } from "./chapter-sync";
import { CUT_DEFAULT } from "./geometry";
import { STOPS } from "./stops";
import { initialStageState, readPausePreference, stageReducer, type StageAction, type StageState } from "./stage-state";

/**
 * One state for the hero scene and the landing chapters (docs/frontend/visual-upgrade/SCROLL_STORYBOARD.md):
 * the active stop, the cut-off, whether the 3D view is live, and the registered chapters. While the
 * scene is live and pinned (768 px and up), the chapter crossing the focus line sets the stop.
 */
export interface Observatory {
  stage: StageState;
  dispatch: Dispatch<StageAction>;
  cut: number;
  setCut(u: number): void;
  live: boolean;
  setLive(b: boolean): void;
  /** 768 px and up, where the scene stays in view beside or above the chapters */
  wide: boolean;
  registerChapter(i: number, el: HTMLElement | null): void;
  /** Choose a stop with a button: set it, open its chapter, and announce it. */
  goToStop(i: number): void;
  /** Take the instrument apart or put it back, announced. */
  toggleOpen(): void;
  /** Back to stop 1 (no scroll), announced. */
  reset(): void;
  /** What screen readers hear: only stops chosen with a button or Reset, never passive scrolling. */
  announcement: string;
}

const ObservatoryContext = createContext<Observatory | null>(null);

const WIDE = "(min-width: 768px)";
const SIDE_BY_SIDE = "(min-width: 1024px)";

/** The focus line for the current layout: lower where the scene is pinned above the text. */
function focusLine(): number {
  return typeof window === "undefined" || window.matchMedia?.(SIDE_BY_SIDE).matches !== false ? FOCUS_LINE : FOCUS_LINE_STACKED;
}

function reducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;
}

export function ObservatoryProvider({
  children,
  initialLive = false,
  initialWide,
}: {
  children: ReactNode;
  /** test-only: start as if the 3D view were running */
  initialLive?: boolean;
  /** test-only: fix the width class instead of reading the media query */
  initialWide?: boolean;
}) {
  const [stage, dispatch] = useReducer(stageReducer, undefined, () => initialStageState(readPausePreference()));
  const [cut, setCut] = useState(CUT_DEFAULT);
  const [live, setLive] = useState(initialLive);
  const [wide, setWide] = useState(initialWide ?? false);
  const [line, setLine] = useState(FOCUS_LINE);
  const [announcement, setAnnouncement] = useState("");
  const chaptersRef = useRef<(HTMLElement | null)[]>([]);
  const observerRef = useRef<IntersectionObserver | null>(null);
  const gateRef = useRef<ScrollGate | null>(null);
  const activeRef = useRef(stage.active);
  /** chapters touching the focus line, for the observer's crossings (the re-check reads the layout instead) */
  const touchingRef = useRef<Set<number>>(new Set());

  useEffect(() => {
    activeRef.current = stage.active;
  }, [stage.active]);

  useEffect(() => {
    if (initialWide !== undefined) return;
    const mq = window.matchMedia(WIDE);
    const side = window.matchMedia(SIDE_BY_SIDE);
    const update = () => {
      setWide(mq.matches);
      setLine(focusLine());
    };
    update();
    mq.addEventListener("change", update);
    side.addEventListener("change", update);
    return () => {
      mq.removeEventListener("change", update);
      side.removeEventListener("change", update);
    };
  }, [initialWide]);

  useEffect(() => {
    // when the gate opens without its target arriving, set the stop from where the page really is
    const gate = new ScrollGate(() => {
      if (!observerRef.current) return; // chapter sync is off (not live, or narrow)
      const onLine = chapterAtLine(chaptersRef.current.map((el) => (el ? el.getBoundingClientRect() : null)), window.innerHeight * focusLine());
      if (onLine === null) dispatch({ type: "home" });
      else if (onLine !== activeRef.current) dispatch({ type: "go", index: onLine });
    });
    gateRef.current = gate;
    const onInput = (e: Event) => {
      if (isScrollTakeover({ type: e.type, key: (e as KeyboardEvent).key, target: e.target }, document.documentElement)) gate.onUserInput();
    };

    const onScrollEnd = settledScrollEnd(() => gate.onScrollEnd(), () => window.scrollY);
    window.addEventListener("wheel", onInput, { passive: true });
    window.addEventListener("touchstart", onInput, { passive: true });
    window.addEventListener("pointerdown", onInput, { passive: true });
    window.addEventListener("keydown", onInput);
    window.addEventListener("scrollend", onScrollEnd);
    return () => {
      window.removeEventListener("wheel", onInput);
      window.removeEventListener("touchstart", onInput);
      window.removeEventListener("pointerdown", onInput);
      window.removeEventListener("keydown", onInput);
      window.removeEventListener("scrollend", onScrollEnd);
      onScrollEnd.cancel();
      gate.dispose();
      gateRef.current = null;
    };
  }, []);

  // chapter sync: only while the scene is live and in view with the chapters
  useEffect(() => {
    if (!live || !wide || typeof IntersectionObserver === "undefined") return;
    touchingRef.current = new Set<number>();
    const io = new IntersectionObserver(
      (entries) => {
        const next = nextActive(
          touchingRef.current,
          entries.map((e) => ({ index: chaptersRef.current.indexOf(e.target as HTMLElement), isIntersecting: e.isIntersecting })).filter((e) => e.index >= 0),
        );
        touchingRef.current = next.intersecting;
        if (next.active === null) {
          // above the first chapter the hero shows the whole instrument again; between two, nothing changes
          const rects = chaptersRef.current.map((el) => (el ? el.getBoundingClientRect() : null));
          if (!gateRef.current?.isLocked() && chapterAtLine(rects, window.innerHeight * line) === null) dispatch({ type: "home" });
          return;
        }
        if (gateRef.current && !gateRef.current.accept(next.active)) return;
        dispatch({ type: "go", index: next.active });
      },
      { rootMargin: lineMargin(line), threshold: 0 },
    );
    observerRef.current = io;
    chaptersRef.current.forEach((el) => el && io.observe(el));
    return () => {
      io.disconnect();
      observerRef.current = null;
      touchingRef.current = new Set<number>();
    };
  }, [live, wide, line]);

  const registerChapter = useCallback((i: number, el: HTMLElement | null) => {
    const old = chaptersRef.current[i];
    if (old && old !== el) observerRef.current?.unobserve(old);
    chaptersRef.current[i] = el;
    if (el) observerRef.current?.observe(el);
  }, []);

  const announce = useCallback((i: number) => {
    const s = STOPS[i];
    if (s) setAnnouncement(`Stop ${i + 1} of ${STOPS.length} · ${s.label}: ${s.heading}`);
  }, []);

  const reset = useCallback(() => {
    // a Reset made while a stop scroll (or the visitor's own scroll) is still running must stand
    gateRef.current?.cancelRecheck();
    dispatch({ type: "reset" });
    announce(0);
  }, [announce]);

  const toggleOpen = useCallback(() => {
    dispatch({ type: "open", open: !stage.open });
    setAnnouncement(stage.open ? "The instrument is closed." : `The instrument is open. ${STOPS.map((s, i) => `${i + 1} ${s.label}: ${s.part}`).join(". ")}.`);
  }, [stage.open]);

  const goToStop = useCallback((i: number) => {
    dispatch({ type: "go", index: i });
    announce(i);
    const section = chaptersRef.current[i];
    if (!section) return;
    gateRef.current?.lock(i, chapterAtLine(chaptersRef.current.map((el) => (el ? el.getBoundingClientRect() : null)), window.innerHeight * focusLine()));
    section.querySelector<HTMLElement>("[data-chapter-heading]")?.focus({ preventScroll: true });
    section.scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth", block: "start" });
  }, [announce]);

  const value = useMemo<Observatory>(
    () => ({ stage, dispatch, cut, setCut, live, setLive, wide, registerChapter, goToStop, toggleOpen, reset, announcement }),
    [stage, cut, live, wide, registerChapter, goToStop, toggleOpen, reset, announcement],
  );
  return <ObservatoryContext.Provider value={value}>{children}</ObservatoryContext.Provider>;
}

export function useObservatory(): Observatory {
  const ctx = useContext(ObservatoryContext);
  if (!ctx) throw new Error("useObservatory must be used inside ObservatoryProvider");
  return ctx;
}

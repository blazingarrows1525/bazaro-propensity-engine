"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState, type Dispatch, type ReactNode } from "react";
import { FOCUS_LINE_MARGIN, ScrollGate, chapterAtLine, isScrollTakeover, nextActive, settledScrollEnd } from "./chapter-sync";
import { CUT_DEFAULT } from "./geometry";
import { STOPS } from "./stops";
import { initialStageState, readPausePreference, stageReducer, type StageAction, type StageState } from "./stage-state";

/**
 * One state for the hero scene and the landing chapters (docs/frontend/visual-upgrade/SCROLL_STORYBOARD.md):
 * the active stop, the cut-off, whether the 3D view is live, and the registered chapters. While the
 * scene is live on a wide screen, the chapter crossing the focus line sets the stop.
 */
export interface Observatory {
  stage: StageState;
  dispatch: Dispatch<StageAction>;
  cut: number;
  setCut(u: number): void;
  live: boolean;
  setLive(b: boolean): void;
  wide: boolean;
  registerChapter(i: number, el: HTMLElement | null): void;
  /** Choose a stop with a button: set it, open its chapter, and announce it. */
  goToStop(i: number): void;
  /** Back to stop 1 (no scroll), announced. */
  reset(): void;
  /** What screen readers hear: only stops chosen with a button or Reset, never passive scrolling. */
  announcement: string;
}

const ObservatoryContext = createContext<Observatory | null>(null);

const WIDE = "(min-width: 1024px)";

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
    const update = () => setWide(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, [initialWide]);

  useEffect(() => {
    // when the gate opens without its target arriving, set the stop from where the page really is
    const gate = new ScrollGate(() => {
      if (!observerRef.current) return; // chapter sync is off (not live, or narrow)
      const line = window.innerHeight * 0.45;
      const onLine = chapterAtLine(chaptersRef.current.map((el) => (el ? el.getBoundingClientRect() : null)), line);
      if (onLine !== null && onLine !== activeRef.current) dispatch({ type: "go", index: onLine });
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

  // chapter sync: only while the scene is live and beside the chapters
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
        if (next.active === null) return;
        if (gateRef.current && !gateRef.current.accept(next.active)) return;
        if (next.active === activeRef.current) return;
        dispatch({ type: "go", index: next.active });
      },
      { rootMargin: FOCUS_LINE_MARGIN, threshold: 0 },
    );
    observerRef.current = io;
    chaptersRef.current.forEach((el) => el && io.observe(el));
    return () => {
      io.disconnect();
      observerRef.current = null;
      touchingRef.current = new Set<number>();
    };
  }, [live, wide]);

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

  const goToStop = useCallback((i: number) => {
    dispatch({ type: "go", index: i });
    announce(i);
    const section = chaptersRef.current[i];
    if (!section) return;
    const line = window.innerHeight * 0.45;
    gateRef.current?.lock(i, chapterAtLine(chaptersRef.current.map((el) => (el ? el.getBoundingClientRect() : null)), line));
    section.querySelector<HTMLElement>("[data-chapter-heading]")?.focus({ preventScroll: true });
    section.scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth", block: "start" });
  }, [announce]);

  const value = useMemo<Observatory>(
    () => ({ stage, dispatch, cut, setCut, live, setLive, wide, registerChapter, goToStop, reset, announcement }),
    [stage, cut, live, wide, registerChapter, goToStop, reset, announcement],
  );
  return <ObservatoryContext.Provider value={value}>{children}</ObservatoryContext.Provider>;
}

export function useObservatory(): Observatory {
  const ctx = useContext(ObservatoryContext);
  if (!ctx) throw new Error("useObservatory must be used inside ObservatoryProvider");
  return ctx;
}

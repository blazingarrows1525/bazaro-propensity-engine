"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState, type Dispatch, type ReactNode } from "react";
import { FOCUS_LINE_MARGIN, ScrollGate, nextActive } from "./chapter-sync";
import { CUT_DEFAULT } from "./geometry";
import { initialStageState, readPausePreference, stageReducer, type StageAction, type StageState } from "./stage-state";

/**
 * One state for the hero scene and the landing chapters (docs/frontend/visual-upgrade/LOOP_3_PLAN.md):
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
  goToStop(i: number): void;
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
  const chaptersRef = useRef<(HTMLElement | null)[]>([]);
  const observerRef = useRef<IntersectionObserver | null>(null);
  const gateRef = useRef<ScrollGate | null>(null);
  const activeRef = useRef(stage.active);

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
    const gate = new ScrollGate();
    gateRef.current = gate;
    const onScrollEnd = () => gate.onScrollEnd();
    window.addEventListener("scrollend", onScrollEnd);
    return () => {
      window.removeEventListener("scrollend", onScrollEnd);
      gate.dispose();
      gateRef.current = null;
    };
  }, []);

  // chapter sync: only while the scene is live and beside the chapters
  useEffect(() => {
    if (!live || !wide || typeof IntersectionObserver === "undefined") return;
    let touching = new Set<number>();
    const io = new IntersectionObserver(
      (entries) => {
        const next = nextActive(
          touching,
          entries.map((e) => ({ index: chaptersRef.current.indexOf(e.target as HTMLElement), isIntersecting: e.isIntersecting })).filter((e) => e.index >= 0),
        );
        touching = next.intersecting;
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
    };
  }, [live, wide]);

  const registerChapter = useCallback((i: number, el: HTMLElement | null) => {
    const old = chaptersRef.current[i];
    if (old && old !== el) observerRef.current?.unobserve(old);
    chaptersRef.current[i] = el;
    if (el) observerRef.current?.observe(el);
  }, []);

  const goToStop = useCallback((i: number) => {
    dispatch({ type: "go", index: i });
    const section = chaptersRef.current[i];
    if (!section) return;
    gateRef.current?.lock(i);
    section.querySelector<HTMLElement>("[data-chapter-heading]")?.focus({ preventScroll: true });
    section.scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth", block: "start" });
  }, []);

  const value = useMemo<Observatory>(
    () => ({ stage, dispatch, cut, setCut, live, setLive, wide, registerChapter, goToStop }),
    [stage, cut, live, wide, registerChapter, goToStop],
  );
  return <ObservatoryContext.Provider value={value}>{children}</ObservatoryContext.Provider>;
}

export function useObservatory(): Observatory {
  const ctx = useContext(ObservatoryContext);
  if (!ctx) throw new Error("useObservatory must be used inside ObservatoryProvider");
  return ctx;
}

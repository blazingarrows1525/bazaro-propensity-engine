"use client";

import dynamic from "next/dynamic";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { Component, useCallback, useEffect, useRef, useState, type FocusEvent, type ReactNode } from "react";
import { HeroFallback } from "./hero-fallback";
import type { AnchorSink } from "./hero-scene";
import { scrollToClear } from "./observatory/band-clearance";
import { HeroControls } from "./observatory/hero-controls";
import { useObservatory } from "./observatory/observatory-context";
import { writePausePreference } from "./observatory/stage-state";
import { StopButtons } from "./observatory/stop-buttons";
import { StopList, StopNote } from "./observatory/stop-note";
import { ILLUSTRATIVE_NOTE } from "./observatory/stops";

// Three.js and React Three Fiber are only downloaded on the landing page, after hydration, and
// only when the hero is near the viewport. Never server-rendered.
const HeroScene = dynamic(() => import("./hero-scene"), { ssr: false });

type Mode = "fallback" | "webgl";
export type Reason = "pending" | "reduced-motion" | "no-webgl" | "small-screen" | "save-data" | "error" | "context-lost" | "ok";
export type HeroState = "loading" | "ready" | "paused" | "fallback";

/** Probe for WebGL, then release the probe context: browsers allow only a few live contexts. */
export function webglAvailable(): boolean {
  try {
    const c = document.createElement("canvas");
    const gl = (c.getContext("webgl2") ?? c.getContext("webgl")) as WebGLRenderingContext | null;
    if (!gl) return false;
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return true;
  } catch {
    return false;
  }
}

/** The gates for the 3D scene, in priority order. WebGL is only probed when everything else allows it. */
export function decideReason(env: { reducedMotion: boolean; smallScreen: boolean; saveData: boolean; webgl: () => boolean }): Reason {
  if (env.reducedMotion) return "reduced-motion";
  if (env.smallScreen) return "small-screen";
  if (env.saveData) return "save-data";
  return env.webgl() ? "ok" : "no-webgl";
}

/** What a screen reader hears about the 3D view: only loading and the fallbacks after a failure. */
export function heroStatus(state: HeroState, reason: Reason): string {
  if (state === "loading") return "Loading the 3D view.";
  if (reason === "context-lost") return "The 3D view stopped, so a static picture is shown instead.";
  if (reason === "error") return "The 3D view could not run, so a static picture is shown instead.";
  return "";
}

class SceneBoundary extends Component<{ onError: () => void; children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  override componentDidCatch() {
    this.props.onError();
  }
  override render() {
    return this.state.failed ? null : this.props.children;
  }
}

const EDGE = 18;

export function HeroVisual() {
  const wrap = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLOListElement>(null);
  const markersRef = useRef<(HTMLElement | null)[]>([]);
  const focusListRef = useRef(false);
  const [reason, setReason] = useState<Reason>("pending");
  const [inView, setInView] = useState(false);
  const [everInView, setEverInView] = useState(false);
  const [ready, setReady] = useState(false);
  const { stage, dispatch, cut, setLive, goToStop, reset, announcement } = useObservatory();

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const small = window.matchMedia("(max-width: 767px)");
    const decide = () => {
      const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;
      setReason(decideReason({ reducedMotion: reduced.matches, smallScreen: small.matches, saveData, webgl: webglAvailable }));
    };
    decide();
    reduced.addEventListener("change", decide);
    small.addEventListener("change", decide);
    return () => {
      reduced.removeEventListener("change", decide);
      small.removeEventListener("change", decide);
    };
  }, []);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    // mount the canvas the first time the hero comes near the viewport; afterwards it stays mounted
    // and simply stops rendering while far away (keeps the last frame, no context churn)
    const io = new IntersectionObserver(
      ([e]) => {
        const near = Boolean(e?.isIntersecting);
        setInView(near);
        if (near) setEverInView(true);
      },
      { rootMargin: "200px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const mode: Mode = reason === "ok" && everInView ? "webgl" : "fallback";
  const live = ready && mode === "webgl";
  const state: HeroState = live ? (stage.paused ? "paused" : "ready") : mode === "webgl" ? "loading" : "fallback";

  useEffect(() => setLive(live), [live, setLive]);

  // After a context loss or error, keep keyboard focus on the hero instead of dropping it to <body>.
  useEffect(() => {
    if (!live && focusListRef.current) {
      focusListRef.current = false;
      listRef.current?.focus();
    }
  }, [live]);

  const fallBack = useCallback((r: Reason) => {
    if (wrap.current?.contains(document.activeElement)) focusListRef.current = true;
    setReady(false);
    setReason(r);
  }, []);

  const register = useCallback((i: number, el: HTMLElement | null) => {
    markersRef.current[i] = el;
  }, []);

  // Called every rendered frame by the scene: position the stop buttons directly, no React state.
  const onAnchors = useCallback<AnchorSink>((points) => {
    const w = box.current?.clientWidth ?? 0;
    const h = box.current?.clientHeight ?? 0;
    points.forEach((p, i) => {
      const b = markersRef.current[i];
      if (!b || !w) return;
      // off-screen anchors are pinned to the edge so the stop stays visible and reachable
      const x = Math.min(w - EDGE, Math.max(EDGE, p.x));
      const y = Math.min(h - EDGE, Math.max(EDGE, p.y));
      b.style.setProperty("--x", `${x.toFixed(1)}px`);
      b.style.setProperty("--y", `${y.toFixed(1)}px`);
      b.dataset.side = x > w * 0.66 ? "left" : "right";
      b.dataset.placed = "true";
    });
  }, []);

  const togglePause = () => {
    writePausePreference(!stage.paused);
    dispatch({ type: "pause", paused: !stage.paused });
  };

  // The evidence strip scrolls over the pinned scene; a control that takes focus under it (Shift+Tab
  // back from chapter 1) is scrolled clear of it, so the focus is never hidden (A-05, WCAG 2.4.11).
  const revealFocus = (e: FocusEvent<HTMLDivElement>) => {
    const band = document.getElementById("evidence");
    if (!band) return;
    const dy = scrollToClear(e.target.getBoundingClientRect(), band.getBoundingClientRect());
    if (dy === 0) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollBy({ top: dy, behavior: reduced ? "instant" : "smooth" });
  };

  return (
    <MotionConfig reducedMotion="user">
      <div ref={wrap} onFocus={revealFocus}>
        <div
          ref={box}
          // phones (V-07, owner's choice): the picture gives way so the calls to action fit the first screen;
          // 36.5rem is the header, headline, supporting text and buttons below and above it
          className="relative aspect-[5/4] w-full overflow-hidden rounded-card max-md:max-h-[max(5.5rem,calc(100svh-36.5rem))] lg:max-h-[max(18rem,calc(100svh-88px-12rem))]"
          data-hero-mode={live ? "webgl" : "fallback"}
          data-hero-reason={reason}
          data-hero-state={state}
        >
          {/* restrained aurora: only behind the hero object, never behind text */}
          <div
            aria-hidden
            className="absolute inset-0"
            style={{
              background:
                "radial-gradient(55% 50% at 72% 26%, rgba(227,238,245,0.95), transparent 70%), radial-gradient(50% 45% at 20% 74%, rgba(240,232,244,0.9), transparent 70%), radial-gradient(35% 30% at 56% 90%, rgba(192,138,42,0.10), transparent 70%)",
            }}
          />
          <AnimatePresence initial={false}>
            {!live ? (
              <motion.div key="fallback" className="absolute inset-0 p-6 max-md:p-1"initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
                <HeroFallback />
              </motion.div>
            ) : null}
          </AnimatePresence>
          {mode === "webgl" ? (
            <motion.div className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: ready ? 1 : 0 }} transition={{ duration: 0.4 }}>
              <SceneBoundary onError={() => fallBack("error")}>
                <HeroScene
                  active={stage.active}
                  paused={stage.paused}
                  cut={cut}
                  visible={inView}
                  onAnchors={onAnchors}
                  onReady={() => setReady(true)}
                  onContextLost={() => fallBack("context-lost")}
                />
              </SceneBoundary>
            </motion.div>
          ) : null}
          {live ? (
            <>
              <StopButtons active={stage.active} explored={stage.explored} onSelect={goToStop} register={register} />
              <HeroControls
                exploredCount={stage.explored.length}
                paused={stage.paused}
                onTogglePause={togglePause}
                onReset={reset}
              />
            </>
          ) : null}
          {/* a backing of its own: in close-up views and drags the object passes behind this corner (V-08) */}
          <p className="pointer-events-none absolute bottom-2 right-3 z-10 rounded-control bg-surface/95 px-1.5 py-0.5 text-[11px] text-muted-foreground max-md:hidden">
            {ILLUSTRATIVE_NOTE}
          </p>
          <p role="status" className="sr-only">
            {heroStatus(state, reason) || (live ? announcement : "")}
          </p>
        </div>
        {/* phones: the picture is short (V-07), so its note sits under it instead of over the drawing */}
        <p className="mt-1 text-right text-[11px] text-muted-foreground md:hidden">{ILLUSTRATIVE_NOTE}</p>
        {/* on phones the landing page shows its own copy of the list after the calls to action (V-07) */}
        {live ? <StopNote active={stage.active} /> : <StopList ref={listRef} className="max-md:hidden" />}
      </div>
    </MotionConfig>
  );
}

"use client";

import dynamic from "next/dynamic";
import { AnimatePresence, LazyMotion, MotionConfig } from "motion/react";
import * as m from "motion/react-m";
import { Component, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { HeroFallback } from "./hero-fallback";
import type { AnchorSink } from "./hero-scene";
import { Layers } from "lucide-react";
import { HeroControls, OpenButton } from "./observatory/hero-controls";
import { useObservatory } from "./observatory/observatory-context";
import { writePausePreference } from "./observatory/stage-state";
import { PartTags } from "./observatory/part-tags";
import { StopList, StopNote } from "./observatory/stop-note";
import { StopRail } from "./observatory/stop-rail";
import { ILLUSTRATIVE_NOTE } from "./observatory/stops";

// Three.js and React Three Fiber are only downloaded on the landing page, after hydration, and
// only when the hero is near the viewport. Never server-rendered.
const HeroScene = dynamic(() => import("./hero-scene"), { ssr: false });

// One fade needs Motion, so only its small core ships with the page; the animation features arrive later.
const loadFeatures = () => import("./motion-features").then((f) => f.default);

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

/** Room a part name needs beside its anchor before it flips to the other side. */
const TAG_ROOM = { open: 184, closed: 120 };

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
  const { stage, dispatch, cut, setLive, goToStop, toggleOpen, reset, announcement } = useObservatory();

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

  // Called every rendered frame by the scene: place the part names directly, no React state.
  const onAnchors = useCallback<AnchorSink>((points) => {
    const w = box.current?.clientWidth ?? 0;
    if (!w) return;
    for (let i = 0; i < points.length; i++) {
      const p = points[i]!;
      const el = markersRef.current[i];
      if (!el) continue;
      el.style.setProperty("--x", `${p.x.toFixed(1)}px`);
      el.style.setProperty("--y", `${p.y.toFixed(1)}px`);
      const side = p.x < w / 2 ? "left" : "right";
      // names point away from the instrument, and back over it only where the page edge is too close
      const room = TAG_ROOM[box.current?.dataset.heroOpen === "true" ? "open" : "closed"];
      const flip = side === "left" ? p.x < room : w - p.x < room;
      el.dataset.side = flip ? (side === "left" ? "right" : "left") : side;
      el.dataset.placed = p.visible ? "true" : "false";
    }
  }, []);

  const togglePause = () => {
    writePausePreference(!stage.paused);
    dispatch({ type: "pause", paused: !stage.paused });
  };

  return (
    <LazyMotion features={loadFeatures} strict>
    <MotionConfig reducedMotion="user">
      <div ref={wrap}>
        <div className="relative lg:-ml-8 xl:-ml-[7.5rem]">
          <div
            ref={box}
            // Phones (V-07, owner's choice): the picture gives way so the calls to action fit the first screen;
            // 36.5rem is the header, headline, supporting text and buttons above and below it. Wider screens
            // use the stage height set on the landing grid.
            className="relative h-[var(--stage-h)] w-full max-md:aspect-[5/4] max-md:h-auto max-md:max-h-[max(5.5rem,calc(100svh-36.5rem))]"
            data-hero-mode={live ? "webgl" : "fallback"}
            data-hero-reason={reason}
            data-hero-state={state}
            data-hero-open={stage.open ? "true" : "false"}
          >
            {/* soft light behind the object only; it fades out before any edge, so the scene has no box (V-24) */}
            <div aria-hidden className="hero-light pointer-events-none absolute -inset-x-[6%] -inset-y-[8%]" />
            <AnimatePresence initial={false}>
              {!live ? (
                <m.div key="fallback" className="absolute inset-0 md:p-4" exit={{ opacity: 0 }} transition={{ duration: 0.4 }}>
                  <HeroFallback open={stage.open} />
                </m.div>
              ) : null}
            </AnimatePresence>
            {mode === "webgl" ? (
              // the mask lets close-up views run off softly instead of being cut at the canvas edge
              <div className="stage-mask absolute inset-0 transition-opacity duration-[400ms]" style={{ opacity: ready ? 1 : 0 }}>
                <SceneBoundary onError={() => fallBack("error")}>
                  <HeroScene
                    active={stage.active}
                    home={stage.home}
                    open={stage.open}
                    paused={stage.paused}
                    cut={cut}
                    visible={inView}
                    onAnchors={onAnchors}
                    onReady={() => setReady(true)}
                    onContextLost={() => fallBack("context-lost")}
                  />
                </SceneBoundary>
              </div>
            ) : null}
            {live ? <PartTags active={stage.active} open={stage.open} home={stage.home} register={register} /> : null}
            <p role="status" className="sr-only">
              {heroStatus(state, reason) || announcement}
            </p>
          </div>
          <div data-hero-controls className="absolute right-0 top-2 z-20 flex flex-wrap items-center justify-end gap-1.5 max-md:hidden lg:right-[var(--bleed)]">
            {live ? (
              <HeroControls open={stage.open} paused={stage.paused} onToggleOpen={toggleOpen} onTogglePause={togglePause} onReset={reset} />
            ) : mode === "fallback" && reason !== "pending" ? (
              <OpenButton open={stage.open} onToggle={toggleOpen} />
            ) : null}
          </div>
        </div>
        <div className="lg:mr-[var(--bleed)]">
          <div className="mb-1.5 flex items-center justify-end gap-3 max-md:min-h-6">
            {/* phones have no room over the picture, so the same control shares the caption's line; the row's
                height is there from the start and the hit area reaches past it */}
            {!live && mode === "fallback" && reason !== "pending" ? (
              <button
                type="button"
                data-phone-open
                onClick={toggleOpen}
                className="relative mr-auto inline-flex min-h-6 cursor-pointer items-center gap-1.5 text-[0.8125rem] font-medium underline decoration-current/30 underline-offset-4 before:absolute before:-inset-x-2 before:-inset-y-2.5 active:opacity-70 md:hidden"
              >
                <Layers aria-hidden className="size-3.5" />
                <span className="whitespace-nowrap">
                  {stage.open ? "Close" : "Open"} <span className="max-[389px]:sr-only">the instrument</span>
                </span>
              </button>
            ) : null}
            <p className="text-right text-[11px] text-muted-foreground">{ILLUSTRATIVE_NOTE}</p>
          </div>
          {/* on phones the landing page shows its own copy of the list after the calls to action (V-07) */}
          {live ? (
            <>
              <StopRail active={stage.active} explored={stage.explored} onSelect={goToStop} />
              <div className="max-lg:hidden">
                <StopNote active={stage.active} open={stage.open} />
              </div>
            </>
          ) : (
            <StopList ref={listRef} className="mt-0 max-md:hidden" />
          )}
        </div>
      </div>
    </MotionConfig>
    </LazyMotion>
  );
}

"use client";

import dynamic from "next/dynamic";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { Component, useEffect, useRef, useState, type ReactNode } from "react";
import { HeroFallback } from "./hero-fallback";

// Three.js and React Three Fiber are only downloaded on the landing page, after hydration, and
// only when the hero is near the viewport. Never server-rendered.
const HeroScene = dynamic(() => import("./hero-scene"), { ssr: false });

type Mode = "fallback" | "webgl";
type Reason = "pending" | "reduced-motion" | "no-webgl" | "small-screen" | "save-data" | "error" | "ok";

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

export function HeroVisual() {
  const box = useRef<HTMLDivElement>(null);
  const [reason, setReason] = useState<Reason>("pending");
  const [inView, setInView] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const small = window.matchMedia("(max-width: 767px)");
    const decide = () => {
      const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;
      setReason(
        reduced.matches ? "reduced-motion"
          : small.matches ? "small-screen"
            : saveData ? "save-data"
              : !webglAvailable() ? "no-webgl"
                : "ok",
      );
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
    // mount the canvas near the viewport, unmount it (and free GPU memory) when far away
    const io = new IntersectionObserver(([e]) => setInView(Boolean(e?.isIntersecting)), { rootMargin: "200px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const mode: Mode = reason === "ok" && inView ? "webgl" : "fallback";

  return (
    <MotionConfig reducedMotion="user">
      <div
        ref={box}
        className="relative aspect-[5/4] w-full overflow-hidden rounded-card"
        data-hero-mode={ready && mode === "webgl" ? "webgl" : "fallback"}
        data-hero-reason={reason}
      >
        {/* restrained aurora: only behind the hero object, never behind text */}
        <div
          aria-hidden
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(60% 55% at 62% 40%, rgba(42,111,151,0.16), transparent 70%), radial-gradient(45% 40% at 30% 70%, rgba(122,79,140,0.12), transparent 70%), radial-gradient(35% 30% at 78% 18%, rgba(192,138,42,0.14), transparent 70%)",
          }}
        />
        <AnimatePresence initial={false}>
          {!ready || mode !== "webgl" ? (
            <motion.div key="fallback" className="absolute inset-0 p-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
              <HeroFallback />
            </motion.div>
          ) : null}
        </AnimatePresence>
        {mode === "webgl" ? (
          <motion.div className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: ready ? 1 : 0 }} transition={{ duration: 0.4 }}>
            <SceneBoundary onError={() => { setReady(false); setReason("error"); }}>
              <HeroScene onReady={() => setReady(true)} onContextLost={() => { setReady(false); setReason("error"); }} />
            </SceneBoundary>
          </motion.div>
        ) : null}
      </div>
    </MotionConfig>
  );
}

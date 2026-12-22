"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { useReducedMotion } from "./use-motion";

const W = 8.6; // how fast it swings (rad/s)
const Z = 0.075; // how slowly it stops
const clamp = (v: number, m: number) => Math.min(m, Math.max(-m, v));

/**
 * A shelf wobbler: a sign on a springy strip, clipped to the rail above it. A passing pointer, a tap or the
 * page scrolling sets it swinging; two damped springs bring it to rest, and then nothing runs.
 * The sign is ordinary text and never needs to move to be read.
 */
export function Wobbler({ children, className, sign, strip = true, nudge, list = false }: {
  children: ReactNode;
  className?: string;
  /** classes for the sign itself */ sign?: string;
  strip?: boolean;
  /** when this changes, the sign swings: its value is new */ nudge?: string | number;
  /** the sign holds a term and its descriptions (<dt>, <dd>): the sign itself is then the description list */ list?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const kick = useRef<(a: number, b: number) => void>(null);
  const still = useReducedMotion();

  useEffect(() => {
    const el = ref.current;
    if (!el || still) return;
    let [swing, swingV, tip, tipV, raf, last] = [0, 0, 0, 0, 0, 0];
    let seen = false;
    let scroll = window.scrollY;
    const tick = (now: number) => {
      const dt = Math.min(0.032, (now - last) / 1000 || 0.016);
      last = now;
      for (let i = 0; i < 2; i++) {
        const h = dt / 2;
        swingV += (-W * W * swing - 2 * Z * W * swingV) * h;
        tipV += (-W * W * 1.5 * tip - 2.6 * Z * W * tipV) * h;
        swing = clamp(swing + swingV * h, 24);
        tip = clamp(tip + tipV * h, 34);
      }
      el.style.setProperty("--swing", `${swing.toFixed(2)}deg`);
      el.style.setProperty("--tip", `${tip.toFixed(2)}deg`);
      const quiet = Math.abs(swing) + Math.abs(tip) < 0.06 && Math.abs(swingV) + Math.abs(tipV) < 0.6;
      raf = quiet ? 0 : requestAnimationFrame(tick);
    };
    const push = (a: number, b: number) => {
      swingV = clamp(swingV + a, 190);
      tipV = clamp(tipV + b, 230);
      if (!raf) {
        last = performance.now();
        raf = requestAnimationFrame(tick);
      }
    };
    kick.current = push;
    const stop = new AbortController();
    const { signal } = stop;
    // hanging from the top, a push to the right turns the sign the other way round its clip
    el.addEventListener("pointermove", (e) => e.pointerType === "mouse" && push(-clamp(e.movementX, 40) * 2.6, clamp(e.movementY, 40) * 2.4), { signal });
    el.addEventListener("pointerdown", (e) => {
      const r = el.getBoundingClientRect();
      push((e.clientX < r.left + r.width / 2 ? -1 : 1) * 70, 120);
    }, { signal });
    window.addEventListener("scroll", () => {
      const moved = window.scrollY - scroll;
      scroll = window.scrollY;
      if (seen) push(0, clamp(moved, 60) * -1.5);
    }, { signal, passive: true });
    const io = new IntersectionObserver(([entry]) => {
      const now = !!entry?.isIntersecting;
      if (now && !seen) push(46, -60);
      seen = now;
    }, { threshold: 0.25 });
    io.observe(el);
    return () => {
      kick.current = null;
      stop.abort();
      io.disconnect();
      cancelAnimationFrame(raf);
      el.style.removeProperty("--swing");
      el.style.removeProperty("--tip");
    };
  }, [still]);

  const first = useRef(true);
  useEffect(() => {
    if (first.current) first.current = false;
    else kick.current?.(60, -150);
  }, [nudge]);

  const Sign = list ? "dl" : "div";
  return (
    <div ref={ref} className={cn("wobbler", className)}>
      {strip ? <span aria-hidden className="wobbler-strip" /> : null}
      <Sign className={cn("wobbler-sign", sign)}>{children}</Sign>
    </div>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "@/components/ui/use-motion";

const [PULL, DRAG] = [190, 13]; // a soft spring: it runs a little past the new value, then settles in about 0.8 s
const CLOSE = 0.0007;

/**
 * Chart values that spring to their new size when the data behind them changes, in a wave from the first to the
 * last. Give shares of the axis (0 to 1), so a new unit does not make them jump, and memoise the array. The first
 * paint and reduced motion show the true values at once, and the values always end exactly on the data.
 */
export function useSprings(target: readonly (number | null)[]): readonly (number | null)[] {
  const still = useReducedMotion();
  const [shown, setShown] = useState(target);
  const body = useRef({ at: target.map((v) => v ?? 0), v: target.map(() => 0), done: target });

  useEffect(() => {
    const b = body.current;
    if (b.done === target) return;
    const settle = () => {
      Object.assign(b, { at: target.map((v) => v ?? 0), v: target.map(() => 0), done: target });
      setShown(target);
    };
    if (still || b.at.length !== target.length) {
      const id = requestAnimationFrame(settle);
      return () => cancelAnimationFrame(id);
    }
    let [raf, begun, last] = [0, 0, 0];
    const wait = Math.min(14, 420 / target.length);
    const tick = (now: number) => {
      begun ||= now;
      const dt = Math.min(0.032, last ? (now - last) / 1000 : 0.008);
      last = now;
      let moving = false;
      target.forEach((goal, i) => {
        const to = goal ?? 0;
        if (now - begun < i * wait) {
          moving ||= b.at[i] !== to;
          return;
        }
        b.v[i]! += (PULL * (to - b.at[i]!) - DRAG * b.v[i]!) * dt;
        b.at[i]! += b.v[i]! * dt;
        moving ||= Math.abs(to - b.at[i]!) > CLOSE || Math.abs(b.v[i]!) > CLOSE * 12;
      });
      if (!moving) return settle();
      setShown(target.map((goal, i) => (goal === null ? null : Math.max(0, b.at[i]!))));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, still]);

  return shown.length === target.length ? shown : target;
}

"use client";

import { useEffect, useState, type RefObject } from "react";

/**
 * "wait" while an element that started below the window has not been reached, so that it can grow when it is. It is
 * drawn whole on the server, for whoever asked for less motion, and where it was in view from the start.
 */
export function useSeen(ref: RefObject<HTMLElement | null>): "wait" | "go" {
  const [state, setState] = useState<"wait" | "go">("go");
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let first = true;
    const io = new IntersectionObserver(([e]) => {
      if (e?.isIntersecting) {
        io.disconnect();
        setState("go");
      } else if (first && el.getBoundingClientRect().top > window.innerHeight) setState("wait");
      first = false;
    }, { threshold: 0.2 });
    io.observe(el);
    return () => io.disconnect();
  }, [ref]);
  return state;
}

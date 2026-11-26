"use client";

import { useCallback, type ReactNode } from "react";

/**
 * A gentle fade-up for landing sections as they scroll into view (Loop 4).
 *
 * Content is never hidden when it should not be: the server render and the first paint are
 * "shown"; only a block that is still below the window after hydration, with motion allowed,
 * becomes "pending" (faded, still in the accessibility tree). On every scroll frame, any pending
 * block whose top is above the bottom of the window is shown, including blocks a fast scroll
 * carried right past the window between two frames (an IntersectionObserver would miss those).
 * Print and reduced motion always show it. The attribute is written on the element directly, so
 * React never re-renders for it.
 */
const pending = new Set<HTMLElement>();
let frameQueued = false;

function revealPassed() {
  frameQueued = false;
  for (const el of pending) {
    if (el.getBoundingClientRect().top < window.innerHeight) {
      el.dataset.reveal = "shown";
      pending.delete(el);
    }
  }
  if (!pending.size) stopListening();
}

function onScroll() {
  if (frameQueued) return;
  frameQueued = true;
  window.requestAnimationFrame(revealPassed);
}

function startListening() {
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll, { passive: true });
}

function stopListening() {
  window.removeEventListener("scroll", onScroll);
  window.removeEventListener("resize", onScroll);
}

export function Reveal({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useCallback((el: HTMLDivElement | null) => {
    if (!el) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    if (el.getBoundingClientRect().top < window.innerHeight) return; // already on screen
    el.dataset.reveal = "pending";
    if (!pending.size) startListening();
    pending.add(el);
    return () => {
      pending.delete(el);
      if (!pending.size) stopListening();
      el.dataset.reveal = "shown";
    };
  }, []);
  return (
    <div ref={ref} data-reveal="shown" className={className}>
      {children}
    </div>
  );
}

"use client";

import { useCallback, type ReactNode } from "react";

/**
 * A gentle fade-up for landing sections as they scroll into view (Loop 4).
 *
 * Content is never hidden when it should not be: the server render, the first paint and the page
 * until the visitor's first scroll are all "shown" (so a full-page screenshot taken without
 * scrolling shows every section). At the first scroll frame, blocks still below the window, with
 * motion allowed, become "pending" (faded, still in the accessibility tree). On every scroll frame, any pending
 * block whose top is above the bottom of the window is shown, including blocks a fast scroll
 * carried right past the window between two frames (an IntersectionObserver would miss those).
 * Print and reduced motion always show it. The attribute is written on the element directly, so
 * React never re-renders for it.
 */
/** mounted blocks waiting for the first scroll */
const watched = new Set<HTMLElement>();
const pending = new Set<HTMLElement>();
let frameQueued = false;

function revealPassed() {
  frameQueued = false;
  // first scroll frame: blocks still below the window start waiting (they are off-screen, so nothing visible changes)
  for (const el of watched) {
    if (el.getBoundingClientRect().top >= window.innerHeight) {
      el.dataset.reveal = "pending";
      pending.add(el);
    }
  }
  watched.clear();
  for (const el of pending) {
    if (el.getBoundingClientRect().top < window.innerHeight) {
      el.dataset.reveal = "shown";
      pending.delete(el);
    }
  }
  if (!pending.size && !watched.size) stopListening();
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
    if (!pending.size && !watched.size) startListening();
    watched.add(el);
    return () => {
      watched.delete(el);
      pending.delete(el);
      if (!pending.size && !watched.size) stopListening();
      el.dataset.reveal = "shown";
    };
  }, []);
  return (
    <div ref={ref} data-reveal="shown" className={className}>
      {children}
    </div>
  );
}

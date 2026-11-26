"use client";

import { useCallback, type ReactNode } from "react";

/**
 * A gentle fade-up for landing sections as they scroll into view (Loop 4).
 *
 * Content is never hidden when it should not be: the server render and the first paint are
 * "shown"; only a block that is still below the viewport after hydration, with motion allowed,
 * becomes "pending" (faded, still in the accessibility tree), and it is "shown" again as soon as
 * it nears the viewport. Print and reduced motion always show it. The attribute is written on the
 * element directly, so React never re-renders for it.
 */
export function Reveal({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useCallback((el: HTMLDivElement | null) => {
    if (!el || typeof IntersectionObserver === "undefined") return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    if (el.getBoundingClientRect().top < window.innerHeight) return; // already on screen
    el.dataset.reveal = "pending";
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          el.dataset.reveal = "shown";
          io.disconnect();
        }
      },
      // any visible pixel reveals it: a margin would leave a block at the very bottom of the page faded forever
      { rootMargin: "0px", threshold: 0 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      el.dataset.reveal = "shown";
    };
  }, []);
  return (
    <div ref={ref} data-reveal="shown" className={className}>
      {children}
    </div>
  );
}

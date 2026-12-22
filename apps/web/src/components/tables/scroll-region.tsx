"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * A labelled, focusable region that scrolls sideways inside itself, so the page never does. While more
 * content waits to the right it says so: data-more="right" and a fade along its right edge (V-13: on
 * phones wide tables were cut at the card edge with no cue that they scroll).
 */
export function ScrollRegion({ label, className, children }: { label: string; className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const update = () => setMore(el.scrollWidth - el.clientWidth - el.scrollLeft > 1);
    const ro = new ResizeObserver(update); // also reports once on observe
    ro.observe(el);
    el.addEventListener("scroll", update, { passive: true });
    return () => {
      ro.disconnect();
      el.removeEventListener("scroll", update);
    };
  }, []);
  return (
    // min-w-0: as a grid or flex item this wrapper must be able to shrink below the table's width; only
    // the inner region scrolls (a scroll container's own minimum is already 0)
    <div className="relative min-w-0 max-w-full">
      <div
        ref={ref}
        className={cn("max-w-full overflow-x-auto rounded-xl border border-border-subtle bg-surface", className)}
        role="region"
        aria-label={label}
        tabIndex={0}
        data-more={more ? "right" : undefined}
      >
        {children}
      </div>
      <div
        aria-hidden
        className={cn(
          "pointer-events-none absolute inset-y-px right-px w-10 rounded-r-xl bg-gradient-to-l from-surface to-transparent transition-opacity duration-[var(--motion-fast)]",
          more ? "opacity-100" : "opacity-0",
        )}
      />
    </div>
  );
}

"use client";

import { useRef, type CSSProperties, type ReactNode } from "react";
import { useSeen } from "@/components/ui/use-seen";
import { cn } from "@/lib/utils";

const BAG = "M3 7h14l-1.2 11.2a2 2 0 0 1-2 1.8H6.2a2 2 0 0 1-2-1.8zM6.6 7V5.4a3.4 3.4 0 0 1 6.8 0V7";

/** A share as shopping bags: so many out of a hundred are filled. */
export function Hundred({ share, title, children }: { share: number; title: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useSeen(ref);
  const filled = Math.round(share * 100);
  return (
    <div className="space-y-3">
      <h3 className="text-xl font-extrabold">{title}</h3>
      <div ref={ref} aria-hidden className="grid max-w-md grid-cols-[repeat(20,minmax(0,1fr))] gap-x-1 gap-y-1.5">
        {Array.from({ length: 100 }, (_, i) => {
          const on = i < filled;
          return (
            <svg
              key={i}
              viewBox="0 0 20 21"
              className={cn("w-full overflow-visible transition-[scale] duration-500 ease-[var(--ease-spring)]", on && seen === "wait" && "scale-0")}
              style={{ transitionDelay: `${i * 28}ms` } as CSSProperties}
            >
              <path d={BAG} fill={on ? "var(--accent-gold)" : "none"} stroke={on ? "var(--foreground)" : "var(--border-control)"} strokeWidth={on ? 1.8 : 1.4} strokeLinejoin="round" opacity={on ? 1 : 0.55} />
            </svg>
          );
        })}
      </div>
      <p className="max-w-md">{children}</p>
    </div>
  );
}

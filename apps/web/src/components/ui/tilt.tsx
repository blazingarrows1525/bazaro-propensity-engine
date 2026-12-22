"use client";

import { useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { useReducedMotion } from "./use-motion";

/**
 * A thick card that opens something. It leans towards a mouse pointer and catches the light; let go, and it
 * springs back. It holds an ordinary link, which does the work, so touch and keyboard lose nothing.
 */
export function Slab({ className, children, lean = 7 }: { className?: string; children: ReactNode; /** degrees at the edge */ lean?: number }) {
  const ref = useRef<HTMLElement>(null);
  const still = useReducedMotion();
  return (
    <article
      ref={ref}
      className={cn("slab", className)}
      onPointerMove={(e) => {
        const el = ref.current;
        if (!el || still || e.pointerType !== "mouse") return;
        const r = el.getBoundingClientRect();
        const [x, y] = [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height];
        el.dataset.leaning = "";
        el.style.setProperty("--ry", `${((x - 0.5) * 2 * lean).toFixed(2)}deg`);
        el.style.setProperty("--rx", `${((0.5 - y) * 2 * lean).toFixed(2)}deg`);
        el.style.setProperty("--gx", `${(x * 100).toFixed(1)}%`);
        el.style.setProperty("--gy", `${(y * 100).toFixed(1)}%`);
      }}
      onPointerLeave={() => {
        const el = ref.current;
        if (!el) return;
        delete el.dataset.leaning;
        for (const v of ["--rx", "--ry"]) el.style.removeProperty(v);
      }}
    >
      {children}
    </article>
  );
}

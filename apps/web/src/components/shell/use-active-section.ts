"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

export type HeaderSection = "Product" | "Model evidence";

const CHAPTERS = new Set(["objectives", "validate", "understand", "estimate", "decide"]);

/** Which header link a landing section belongs to (G-09). */
export function sectionForChapter(id: string | null): HeaderSection | null {
  if (id === "evidence") return "Model evidence";
  if (id && CHAPTERS.has(id)) return "Product";
  return null;
}

/** The header link for the landing section in the middle of the window, or null in the hero and off the landing. */
export function useActiveSection(): HeaderSection | null {
  const pathname = usePathname();
  const [active, setActive] = useState<HeaderSection | null>(null);

  useEffect(() => {
    if (pathname !== "/" || typeof IntersectionObserver === "undefined") return;
    const touching = new Set<string>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) touching.add(e.target.id);
          else touching.delete(e.target.id);
        }
        setActive(sectionForChapter([...touching].at(-1) ?? null));
      },
      { rootMargin: "-50% 0px -50% 0px" }, // a line across the middle: at most one section, or two at a border
    );
    document.querySelectorAll("main section[id]").forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [pathname]);

  return pathname === "/" ? active : null;
}

"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { FOCUS_LINE, STAGE_ABOVE, focusLine, lineMargin } from "@/components/landing/observatory/chapter-sync";

export type HeaderSection = "Product" | "Model evidence";

const CHAPTERS = new Set(["objectives", "validate", "understand", "estimate", "decide"]);

/** Which header link a landing section belongs to (G-09). */
export function sectionForChapter(id: string | null): HeaderSection | null {
  if (id === "evidence") return "Model evidence";
  if (id && CHAPTERS.has(id)) return "Product";
  return null;
}

/**
 * The header link for the landing section crossing the focus line, or null in the hero. Between two
 * chapters (nothing on the line) the last section is kept, so the indicator does not flicker.
 */
export function useActiveSection(): HeaderSection | null {
  const pathname = usePathname();
  const [active, setActive] = useState<HeaderSection | null>(null);
  // the line the scene itself uses, so the header never names a section the scene has already left
  const [line, setLine] = useState(FOCUS_LINE);

  useEffect(() => {
    const above = window.matchMedia?.(STAGE_ABOVE);
    if (!above) return;
    const update = () => setLine(focusLine());
    update();
    above.addEventListener("change", update);
    return () => above.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (pathname !== "/" || typeof IntersectionObserver === "undefined") return;
    const targets = [...document.querySelectorAll<HTMLElement>("#evidence, [data-chapter]")];
    const evidence = document.getElementById("evidence");
    const touching = new Set<string>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) touching.add(e.target.id);
          else touching.delete(e.target.id);
        }
        const id = [...touching][0] ?? null;
        if (id) {
          setActive(sectionForChapter(id));
        } else if (evidence && evidence.getBoundingClientRect().top > window.innerHeight * line) {
          setActive(null); // back in the hero
        }
      },
      { rootMargin: lineMargin(line), threshold: 0 },
    );
    targets.forEach((t) => io.observe(t));
    return () => io.disconnect();
  }, [pathname, line]);

  // off the landing page no section is current; on return the observer's first callback resets it
  return pathname === "/" ? active : null;
}

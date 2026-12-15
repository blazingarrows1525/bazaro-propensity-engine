"use client";

import { useEffect, useState } from "react";

/** A third of the way down: the section being read, not the one about to leave or arrive. */
const LINE = 0.33;

/**
 * The section crossing a line near the top of the screen. Between two sections the last one stays
 * current; at the end of the page the last section is current even if it is too short to reach the line.
 */
export function useSectionOnLine(ids: readonly string[] | undefined): string | null {
  const [current, setCurrent] = useState<string | null>(null);
  const key = ids?.join(" ") ?? "";
  useEffect(() => {
    if (!key || typeof IntersectionObserver === "undefined") return;
    const sections = key.split(" ").flatMap((id) => document.getElementById(id) ?? []);
    const pick = () => {
      const atEnd = window.scrollY > 0 && window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
      const passed = atEnd ? sections : sections.filter((s) => s.getBoundingClientRect().top <= window.innerHeight * LINE);
      setCurrent(passed.at(-1)?.id ?? null);
    };
    const margin = `-${LINE * 100}% 0px -${100 - LINE * 100}% 0px`;
    const onLine = new IntersectionObserver(pick, { rootMargin: margin });
    sections.forEach((s) => onLine.observe(s));
    const footer = document.querySelector("footer");
    const atFoot = new IntersectionObserver(pick, { threshold: [0, 1] });
    if (footer) atFoot.observe(footer);
    return () => {
      onLine.disconnect();
      atFoot.disconnect();
    };
  }, [key]);
  return current;
}

"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { SECTIONS } from "@/lib/nav";
import { useSectionOnLine } from "./use-section-on-line";

type Items = readonly (readonly [id: string, label: string])[];

/** Plain anchors, so they work before hydration and can be copied; the section being read is marked. */
function AnchorList({ items, current, onNavigate }: { items: Items; current: string | null; onNavigate?: (id: string) => void }) {
  return (
    <ul>
      {items.map(([id, label]) => (
        <li key={id} className="break-inside-avoid">
          <a
            href={`#${id}`}
            onClick={() => onNavigate?.(id)}
            aria-current={current === id ? "location" : undefined}
            className="flex min-h-9 items-center border-l-3 border-current/25 px-3 py-1 text-[0.9375rem] leading-tight opacity-85 transition-[border-color,opacity] duration-[var(--motion-fast)] hover:border-current/60 hover:opacity-100 active:opacity-70 aria-[current=location]:border-gold aria-[current=location]:font-bold aria-[current=location]:opacity-100 max-lg:min-h-11"
          >
            {label}
          </a>
        </li>
      ))}
    </ul>
  );
}

/**
 * "On this page" for the long workspace pages. It sits last in the sidebar, so the page links above it
 * never move when the page changes.
 */
export function SectionLinks({ onNavigate }: { onNavigate?: (id: string) => void }) {
  const sections = SECTIONS[usePathname()];
  const current = useSectionOnLine(sections?.map(([id]) => id));
  const nav = useRef<HTMLElement>(null);

  // keep the current link visible when the sidebar itself is scrolled (short windows)
  useEffect(() => {
    const box = nav.current?.closest("[data-nav-scroll]");
    if (!box) return;
    const link = nav.current?.querySelector("[aria-current]");
    if (!link) {
      box.scrollTop = 0; // back at the top of the page: show the page links above again
      return;
    }
    const [l, b] = [link.getBoundingClientRect(), box.getBoundingClientRect()];
    if (l.bottom > b.bottom) box.scrollTop += l.bottom - b.bottom + 12;
    else if (l.top < b.top) box.scrollTop -= b.top - l.top + 12;
  }, [current]);

  if (!sections) return null;
  return (
    <nav ref={nav} aria-label="On this page" className="mt-6 border-t border-current/20 px-3 pt-5">
      <p className="mb-2 text-sm font-medium opacity-75">On this page</p>
      <AnchorList items={sections} current={current} onNavigate={onNavigate} />
    </nav>
  );
}

/** The contents of a long reading page: beside the text on wide screens, in two columns above it below that. */
export function Contents({ items }: { items: Items }) {
  const current = useSectionOnLine(items.map(([id]) => id));
  return (
    <nav aria-label="On this page" className="sm:max-lg:[&_ul]:columns-2 sm:max-lg:[&_ul]:gap-8 lg:sticky lg:top-24 lg:self-start">
      <p className="mb-2 font-semibold">On this page</p>
      <AnchorList items={items} current={current} />
    </nav>
  );
}

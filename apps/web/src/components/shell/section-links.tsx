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
            className="flex min-h-8 items-center border-l-2 border-border-subtle px-3 py-1 text-[0.8125rem] leading-tight text-muted-foreground transition-[border-color,color] duration-[var(--motion-fast)] hover:border-border-control hover:text-foreground active:opacity-70 aria-[current=location]:border-foreground aria-[current=location]:font-medium aria-[current=location]:text-foreground max-lg:min-h-11 max-lg:text-sm"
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
    <nav ref={nav} aria-label="On this page" className="mt-5 border-t border-border-subtle px-3 pt-4">
      <p className="eyebrow mb-1.5 text-muted-foreground">On this page</p>
      <AnchorList items={sections} current={current} onNavigate={onNavigate} />
    </nav>
  );
}

/** The contents of a long reading page: beside the text on wide screens, in two columns above it below that. */
export function Contents({ items }: { items: Items }) {
  const current = useSectionOnLine(items.map(([id]) => id));
  return (
    <nav aria-label="On this page" className="sm:max-lg:[&_ul]:columns-2 sm:max-lg:[&_ul]:gap-8 lg:sticky lg:top-24 lg:self-start">
      <p className="eyebrow mb-2 text-muted-foreground">On this page</p>
      <AnchorList items={items} current={current} />
    </nav>
  );
}

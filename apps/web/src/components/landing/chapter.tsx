"use client";

import { useCallback, type ReactNode } from "react";
import { HeroFallback } from "./hero-fallback";
import { Reveal } from "./reveal";
import { useObservatory } from "./observatory/observatory-context";
import { STOPS } from "./observatory/stops";

/**
 * One chapter of the landing scroll story (docs/frontend/visual-upgrade/SCROLL_STORYBOARD.md).
 * The text is ordinary HTML (children may be server-rendered); the chapter only registers itself so
 * the scene can follow it, and its heading can take focus when a stop button opens it.
 */
export function Chapter({
  index,
  id,
  n,
  eyebrow,
  title,
  lead,
  children,
}: {
  index: number;
  id: string;
  n: string;
  eyebrow: string;
  title: string;
  lead?: ReactNode;
  children?: ReactNode;
}) {
  const { registerChapter } = useObservatory();
  const ref = useCallback((el: HTMLElement | null) => registerChapter(index, el), [registerChapter, index]);
  const stop = STOPS[index];
  return (
    <section ref={ref} id={id} data-chapter={index} aria-labelledby={`${id}-title`} className="scroll-mt-24 space-y-8 lg:min-h-[70svh]">
      {/* phones and reduced motion have no live scene: a small crop of the static picture introduces the chapter */}
      {stop ? (
        <div aria-hidden data-vignette className="block h-28 w-full max-w-xs md:hidden md:motion-reduce:block">
          <HeroFallback focus={stop.id} />
        </div>
      ) : null}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-[5rem_1fr]">
        <span aria-hidden className="font-display text-5xl font-semibold text-border-control">
          {n}
        </span>
        <div className="space-y-3">
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="eyebrow text-muted-foreground">{eyebrow}</span>
            {stop ? (
              <span className="rounded-control border border-border-subtle px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                Chapter {index + 1} of {STOPS.length} · {stop.label}
              </span>
            ) : null}
          </p>
          <h2 id={`${id}-title`} tabIndex={-1} data-chapter-heading className="max-w-3xl text-3xl font-semibold outline-none sm:text-4xl">
            {title}
          </h2>
          {lead ? <div className="max-w-2xl text-lg text-muted-foreground">{lead}</div> : null}
        </div>
      </div>
      {children ? <Reveal className="space-y-8">{children}</Reveal> : null}
    </section>
  );
}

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
  title,
  lead,
  children,
}: {
  index: number;
  id: string;
  title: string;
  lead?: ReactNode;
  children?: ReactNode;
}) {
  const { registerChapter } = useObservatory();
  const ref = useCallback((el: HTMLElement | null) => registerChapter(index, el), [registerChapter, index]);
  const stop = STOPS[index];
  return (
    <section ref={ref} id={id} data-chapter={index} aria-labelledby={`${id}-title`} className="scroll-mt-[var(--chapter-mt)] space-y-7 lg:min-h-[72svh]">
      {/* phones and reduced motion have no live scene: a drawing of this chapter's part introduces it */}
      {stop ? (
        <div aria-hidden data-vignette className="vignette block h-44 w-full max-w-md md:hidden md:motion-reduce:block">
          <HeroFallback focus={stop.id} />
        </div>
      ) : null}
      <div className="space-y-3">
        {stop ? (
          <p className="eyebrow text-muted-foreground">
            Chapter {index + 1} of {STOPS.length} · {stop.label}
          </p>
        ) : null}
        <h2 id={`${id}-title`} tabIndex={-1} data-chapter-heading className="max-w-2xl text-3xl font-semibold outline-none sm:text-[2.5rem] sm:leading-[1.08]">
          {title}
        </h2>
        {lead ? <div className="max-w-xl text-lg text-muted-foreground">{lead}</div> : null}
      </div>
      {children ? <Reveal className="space-y-8">{children}</Reveal> : null}
    </section>
  );
}

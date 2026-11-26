"use client";

import type { KeyboardEvent } from "react";
import { STOPS } from "./stops";

/**
 * The five numbered stop buttons drawn over the scene. HeroVisual places them every frame by
 * writing --x / --y (canvas pixels) and data-side straight onto the registered elements; React only
 * renders them when the active or explored stops change. Arrow keys move focus between stops.
 */
export function StopButtons({
  active,
  explored,
  onSelect,
  register,
}: {
  active: number;
  explored: number[];
  onSelect(i: number): void;
  register(i: number, el: HTMLButtonElement | null): void;
}) {
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!step) return;
    const buttons = [...e.currentTarget.querySelectorAll<HTMLButtonElement>("button")];
    const current = buttons.indexOf(document.activeElement as HTMLButtonElement);
    if (current < 0) return;
    e.preventDefault();
    buttons[(current + step + buttons.length) % buttons.length]?.focus();
  };

  return (
    <div role="group" aria-label="Signal Observatory tour stops" className="pointer-events-none absolute inset-0 z-10" onKeyDown={onKeyDown}>
      {STOPS.map((s, i) => {
        const pressed = i === active;
        return (
          <button
            key={s.id}
            ref={(el) => register(i, el)}
            type="button"
            aria-pressed={pressed}
            aria-label={`Stop ${i + 1} of ${STOPS.length}: ${s.label}`}
            data-explored={!pressed && explored.includes(i) ? "true" : undefined}
            onClick={() => onSelect(i)}
            className="group pointer-events-auto absolute left-[var(--x,50%)] top-[var(--y,50%)] grid size-[30px] -translate-x-1/2 -translate-y-1/2 cursor-pointer place-items-center rounded-full border-[1.5px] border-foreground bg-surface/95 font-display text-xs font-semibold text-foreground opacity-0 shadow-[var(--elevation-1)] transition-[background-color,color,box-shadow,border-color,opacity] duration-[var(--motion-fast)] ease-[var(--ease-standard)] hover:shadow-[var(--ring-hover),var(--elevation-2)] active:bg-surface-muted data-[placed=true]:opacity-100 data-[explored=true]:border-gold aria-pressed:bg-foreground aria-pressed:text-background"
          >
            <span aria-hidden>{i + 1}</span>
            <span
              aria-hidden
              className="pointer-events-none absolute left-[calc(100%+8px)] top-1/2 -translate-y-1/2 whitespace-nowrap rounded-control border border-border-subtle bg-surface px-2 py-1 font-sans text-xs font-medium text-foreground opacity-0 transition-opacity duration-[var(--motion-fast)] group-hover:opacity-100 group-focus-visible:opacity-100 group-aria-pressed:opacity-100 group-data-[side=left]:left-auto group-data-[side=left]:right-[calc(100%+8px)]"
            >
              {s.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}

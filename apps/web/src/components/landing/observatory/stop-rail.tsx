"use client";

import { Check } from "lucide-react";
import type { KeyboardEvent } from "react";
import { STOPS } from "./stops";

/**
 * The five stops as one row under the scene, their names always visible. The current stop has an ink
 * bar and a visited one a tick, so state never rests on colour alone. Arrow keys move focus between stops.
 */
export function StopRail({ active, explored, onSelect }: { active: number; explored: number[]; onSelect(i: number): void }) {
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const buttons = [...e.currentTarget.querySelectorAll<HTMLButtonElement>("button")];
    const current = buttons.indexOf(document.activeElement as HTMLButtonElement);
    if (current < 0) return;
    const last = buttons.length - 1;
    const to = { ArrowRight: current === last ? 0 : current + 1, ArrowDown: current === last ? 0 : current + 1, ArrowLeft: current === 0 ? last : current - 1, ArrowUp: current === 0 ? last : current - 1, Home: 0, End: last }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    buttons[to]?.focus();
  };

  return (
    <div role="group" aria-label="Signal Observatory tour stops" className="flex flex-wrap" onKeyDown={onKeyDown}>
      {STOPS.map((s, i) => {
        const pressed = i === active;
        const visited = !pressed && explored.includes(i);
        return (
          <button
            key={s.id}
            type="button"
            aria-pressed={pressed}
            aria-label={`Stop ${i + 1} of ${STOPS.length}: ${s.label}`}
            data-visited={visited ? "true" : undefined}
            onClick={() => onSelect(i)}
            className="group/stop relative flex min-h-11 flex-auto cursor-pointer items-center gap-1.5 border-t-2 border-border-subtle pr-2 pt-1 text-left text-sm text-muted-foreground transition-[border-color,color,background-color] duration-[var(--motion-fast)] ease-[var(--ease-standard)] hover:border-border-control hover:text-foreground active:bg-surface-muted aria-pressed:border-foreground aria-pressed:font-semibold aria-pressed:text-foreground"
          >
            {/* drawn by the bar above plus this thickening, so the row's height never changes */}
            <span aria-hidden className="absolute inset-x-0 -top-[3px] h-1 origin-left scale-x-0 bg-foreground transition-transform duration-[var(--motion-base)] ease-[var(--ease-standard)] group-aria-pressed/stop:scale-x-100" />
            {/* the number is drawn by CSS: the button's text is its name, as its accessible name says (WCAG 2.5.3) */}
            <span aria-hidden data-n={visited ? undefined : i + 1} className="grid w-3.5 shrink-0 place-items-center font-display tabular before:content-[attr(data-n)]">
              {visited ? <Check data-visited-tick className="size-3.5" /> : null}
            </span>
            {s.label}
          </button>
        );
      })}
    </div>
  );
}

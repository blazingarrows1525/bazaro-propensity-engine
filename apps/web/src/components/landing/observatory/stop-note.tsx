"use client";

import type { Ref } from "react";
import { ProvenanceBadge } from "@/components/provenance/provenance";
import { cn } from "@/lib/utils";
import { ESTIMATE, STOPS } from "./stops";

export const OPEN_NOTE = "Five parts in working order, from the basket at the bottom to the cut-off at the top. Choose a stop to put it back together.";

/**
 * One sentence under the rail for the current stop. Not a live region: on wide screens passive
 * scrolling changes it, and screen readers hear only stops chosen with a button (HeroVisual's status
 * line). The fixed minimum height keeps the pinned column from jumping between stops.
 */
export function StopNote({ active, open = false }: { active: number; open?: boolean }) {
  const stop = STOPS[active] ?? STOPS[0]!;
  return (
    <div data-stop-note className="min-h-[4.25rem] max-w-xl pt-2 text-sm text-muted-foreground">
      <p>
        {open ? OPEN_NOTE : stop.body}
        {active === ESTIMATE && !open ? (
          <span className="ml-2 inline-flex flex-wrap gap-1.5 align-middle">
            <ProvenanceBadge kind="real" detail="Target A" />
            <ProvenanceBadge kind="synthetic" detail="Target B" />
          </span>
        ) : null}
      </p>
    </div>
  );
}

/** The five stops as a numbered list: the words for the static picture. */
export function StopList({ ref, className }: { ref?: Ref<HTMLOListElement>; className?: string }) {
  return (
    <ol ref={ref} tabIndex={-1} aria-label="Signal Observatory stops" className={cn("mt-4 grid gap-1.5 text-sm sm:grid-cols-2", className)}>
      {STOPS.map((s, i) => (
        <li key={s.id} className="flex gap-2">
          <span aria-hidden className="w-3.5 shrink-0 text-right font-display font-semibold tabular">
            {i + 1}
          </span>
          <span>
            <span className="font-semibold">{s.label}:</span> {s.heading}
          </span>
        </li>
      ))}
    </ol>
  );
}

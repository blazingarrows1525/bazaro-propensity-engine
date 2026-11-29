"use client";

import { useId, type Ref } from "react";
import { ProvenanceBadge } from "@/components/provenance/provenance";
import { cn } from "@/lib/utils";
import { describeCut } from "./geometry";
import { ESTIMATE, STOPS } from "./stops";

/**
 * The caption for the active stop. Not a live region: on wide screens passive scrolling changes it,
 * and screen readers hear only stops chosen with a button (HeroVisual's status line). The fixed
 * minimum height keeps the pinned scene column from jumping between stops. The cut-off slider and the
 * caveat live in the Decide chapter (decide-cut.tsx).
 */
export function StopNote({ active }: { active: number }) {
  const stop = STOPS[active] ?? STOPS[0]!;
  return (
    <div data-stop-note className="mt-4 min-h-[9.5rem] space-y-1.5 rounded-card border border-border-subtle bg-surface/80 p-4">
      <p className="eyebrow text-muted-foreground">
        Stop {active + 1} of {STOPS.length} · {stop.label}
      </p>
      <p className="font-display text-lg font-semibold leading-tight">{stop.heading}</p>
      <p className="text-sm text-muted-foreground">{stop.body}</p>
      {active === ESTIMATE ? (
        <div className="flex flex-wrap gap-2 pt-1">
          <ProvenanceBadge kind="real" detail="Target A" />
          <ProvenanceBadge kind="synthetic" detail="Target B" />
        </div>
      ) : null}
    </div>
  );
}

export function CutControl({ cut, onCut }: { cut: number; onCut(u: number): void }) {
  const id = useId();
  return (
    <div className="grid gap-1 pt-2">
      <label htmlFor={id} className="text-xs font-semibold">
        Move the cut-off
      </label>
      <input
        id={id}
        type="range"
        min={0}
        max={100}
        step={1}
        value={Math.round(cut * 100)}
        aria-valuetext={describeCut(cut)}
        onChange={(e) => onCut(Number(e.target.value) / 100)}
        className="w-full cursor-pointer accent-[var(--accent-gold-text)]"
      />
      <span aria-hidden className="flex justify-between text-[11px] text-muted-foreground">
        <span>Fewer, likelier</span>
        <span>More, less likely</span>
      </span>
    </div>
  );
}

/** The five stops as a numbered list: the words for the static picture. */
export function StopList({ ref, className }: { ref?: Ref<HTMLOListElement>; className?: string }) {
  return (
    <ol ref={ref} tabIndex={-1} aria-label="Signal Observatory stops" className={cn("mt-4 grid gap-1.5 text-sm sm:grid-cols-2", className)}>
      {STOPS.map((s, i) => (
        <li key={s.id} className="flex gap-2">
          <span aria-hidden className="grid size-5 shrink-0 place-items-center rounded-full border border-foreground font-display text-[11px] font-semibold">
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

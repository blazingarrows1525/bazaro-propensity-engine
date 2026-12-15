"use client";

import { Minus, Plus } from "lucide-react";
import { useId, useState } from "react";
import { ProvenanceBadge } from "@/components/provenance/provenance";
import { fmtPct } from "@/lib/format";
import { SHARE_DEFAULT, cutFromShare, describeCut } from "./observatory/geometry";
import { useObservatory } from "./observatory/observatory-context";

const STEP =
  "inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-control border border-border-control bg-surface transition-[background-color,translate] duration-[var(--motion-fast)] hover:bg-surface-muted active:translate-y-px active:bg-border-subtle disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:active:translate-y-0";

/**
 * The cut-off in the Decide chapter (E-02, M-9). With data it reads the campaign planner's own curve
 * (`reached[share - 1]`, computed in Python), so its figures always match that page; nothing is
 * calculated here. The gold plane moves with it as an illustration. Where the data is withheld there is
 * no figure to show, so only the illustrative control remains, and only beside a running scene.
 */
export function DecideCut({ reached }: { reached: readonly number[] | null }) {
  const { live, wide, cut, setCut } = useObservatory();
  const [share, setShare] = useState(SHARE_DEFAULT);
  const id = useId();

  if (!reached) {
    if (!live || !wide) return null;
    return (
      <div className="max-w-md space-y-2 rounded-card border border-border-subtle bg-surface p-5">
        <label htmlFor={id} className="block text-sm font-medium">
          Illustrative cut-off
        </label>
        <input
          id={id}
          type="range"
          min={0}
          max={100}
          value={Math.round(cut * 100)}
          aria-valuetext={describeCut(cut)}
          aria-describedby={`${id}-note`}
          onChange={(e) => setCut(Number(e.target.value) / 100)}
          className="cut-range w-full cursor-pointer"
          style={{ "--fill": `${Math.round(cut * 100)}%` } as React.CSSProperties}
        />
        <p id={`${id}-note`} className="text-xs text-muted-foreground">
          Moves the gold plane in the drawing only. It stands for no result.
        </p>
      </div>
    );
  }

  const choose = (v: number) => {
    const next = Math.min(100, Math.max(1, Math.round(v)));
    setShare(next);
    setCut(cutFromShare(next));
  };
  const value = fmtPct(reached[share - 1], 0);
  return (
    <div data-decide-cut className="max-w-md space-y-4 rounded-card border border-border-subtle bg-surface p-5">
      <div className="flex items-start justify-between gap-3">
        <label htmlFor={id} className="text-sm font-medium">
          Contact the top <span className="font-display text-base font-semibold tabular">{share}%</span> of test offers
        </label>
        <ProvenanceBadge kind="real" />
      </div>
      <p>
        <span data-reached className="block font-display text-5xl font-semibold leading-none tabular">{value}</span>
        <span className="mt-1.5 block text-sm text-muted-foreground">of the purchases that happened were in that group</span>
      </p>
      <div className="flex items-center gap-2">
        <button type="button" className={STEP} aria-label="One percent fewer" disabled={share <= 1} onClick={() => choose(share - 1)}>
          <Minus aria-hidden className="size-4" />
        </button>
        <input
          id={id}
          type="range"
          min={1}
          max={100}
          value={share}
          aria-valuetext={`Top ${share}% of test offers: ${value} of purchases reached`}
          aria-describedby={`${id}-note`}
          onChange={(e) => choose(Number(e.target.value))}
          className="cut-range min-w-0 flex-1 cursor-pointer"
          style={{ "--fill": `${((share - 1) / 99) * 100}%` } as React.CSSProperties}
        />
        <button type="button" className={STEP} aria-label="One percent more" disabled={share >= 100} onClick={() => choose(share + 1)}>
          <Plus aria-hidden className="size-4" />
        </button>
      </div>
      <p id={`${id}-note`} className="text-xs text-muted-foreground">
        A historical result on the Target A test fold, not the effect of a coupon.{live ? " The gold plane follows the slider as an illustration." : ""}
      </p>
    </div>
  );
}

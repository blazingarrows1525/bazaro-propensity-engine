"use client";

import { Minus, Plus } from "lucide-react";
import { useId, useState } from "react";
import { ProvenanceBadge } from "@/components/provenance/provenance";
import { useStage } from "@/components/stage/stage-provider";
import { Range } from "@/components/ui/range";
import { fmtPct } from "@/lib/format";

/** Purchases were counted per tenth of the ranked offers, so only every tenth percent is a measured result. */
const TENTH = 10;
const STEP = "key key-plain size-12 shrink-0 aria-disabled:cursor-not-allowed aria-disabled:opacity-50";

/**
 * The cut-off in the Decide chapter. With data it reads the campaign planner's own curve (`reached[share - 1]`,
 * computed in Python) and stops only where that curve was measured: between the tenths the planner spreads
 * purchases evenly, an assumption explained there and not here. Nothing is calculated in this component.
 * The gold gate in the scene moves with it. Where the data is withheld there is no figure to show, so the
 * slider only moves the gate, and only beside a running scene.
 */
export function DecideCut({ reached }: { reached: readonly number[] | null }) {
  const { live, setShare: moveGate } = useStage();
  const [share, setShare] = useState(TENTH);
  /** spoken after a press of − or +; the slider speaks for itself */
  const [said, setSaid] = useState("");
  const id = useId();
  if (!reached && !live) return null;

  const value = (at: number) => fmtPct(reached?.[at - 1]);
  const words = (at: number) => (reached ? `Top ${at}% of test offers: ${value(at)} of purchases reached` : `Top ${at}%, illustration only`);
  const choose = (next: number) => {
    setShare(next);
    moveGate(next);
  };
  const press = (by: number) => {
    const next = share + by;
    if (next < TENTH || next > 100) return;
    choose(next);
    setSaid(words(next));
  };
  return (
    <div data-decide-cut className="panel max-w-xl space-y-5 p-5 sm:p-7">
      <div className="flex items-start justify-between gap-3">
        <label htmlFor={id} className="text-lg font-medium">
          {reached ? (
            <>
              Contact the top <span className="font-bold tabular">{share}%</span> of test offers
            </>
          ) : (
            "Illustrative cut-off"
          )}
        </label>
        {reached ? <ProvenanceBadge kind="real" /> : null}
      </div>
      {reached ? (
        <p>
          <span data-reached className="display-lg block tabular">{value(share)}</span>
          <span className="mt-2 block text-muted-foreground">of the purchases that happened were in that group</span>
        </p>
      ) : null}
      <div className="flex items-center gap-3">
        {/* aria-disabled, not disabled: at either end the button keeps keyboard focus */}
        <button type="button" className={STEP} aria-label="Ten percent fewer" aria-disabled={share <= TENTH} onClick={() => press(-TENTH)}>
          <Minus aria-hidden className="size-5" />
        </button>
        <Range
          id={id}
          min={TENTH}
          max={100}
          step={TENTH}
          value={share}
          aria-valuetext={words(share)}
          aria-describedby={`${id}-note`}
          onValue={(v) => {
            choose(v);
            setSaid("");
          }}
          className="min-w-0 flex-1"
        />
        <button type="button" className={STEP} aria-label="Ten percent more" aria-disabled={share >= 100} onClick={() => press(TENTH)}>
          <Plus aria-hidden className="size-5" />
        </button>
      </div>
      <p role="status" className="sr-only">
        {said}
      </p>
      <p id={`${id}-note`} className="text-sm text-muted-foreground">
        {reached
          ? "Measured on the Target A test fold in steps of 10%. A historical result, not the effect of a coupon."
          : "Moves the gold gate in the drawing only. It stands for no result."}
      </p>
    </div>
  );
}

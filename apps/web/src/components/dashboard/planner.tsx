"use client";

import { Slider } from "radix-ui";
import { RotateCcw } from "lucide-react";
import { useId, useState } from "react";
import { LineChart } from "@/components/charts/charts";
import { Metric, MetricGrid } from "@/components/dashboard/layout";
import { Button } from "@/components/ui/button";
import { DEFS } from "@/lib/definitions";
import { fmtCount, fmtPct, fmtRatio } from "@/lib/format";
import type { PlannerPoint } from "@/lib/schemas/export";

const DEFAULT_SHARE = 10;

/**
 * Reads the precomputed curve (scripts/export_web_data.py → budget_plan in Python); nothing is
 * re-calculated here, the slider only selects a row.
 */
/** A whole number from 1 to 100, or null. */
export function parseShare(raw: string): number | null {
  if (!/^\s*\d{1,3}\s*$/.test(raw)) return null;
  const v = Number(raw);
  return v >= 1 && v <= 100 ? v : null;
}

export function Planner({ curve, totals }: { curve: PlannerPoint[]; totals: { offers: number; purchases: number; base_rate: number } }) {
  const [share, setShare] = useState(DEFAULT_SHARE);
  // What the user is typing. Kept separate from `share` so the field can be empty or half-typed
  // (e.g. "" then "2" then "25") without being forced to a clamped value on every keystroke.
  const [draft, setDraft] = useState<string | null>(null);
  // the outputs flash only after the visitor first changes the share, never on page load
  const [changed, setChanged] = useState(false);
  const id = useId();
  const p = curve[share - 1]!;
  const draftInvalid = draft !== null && draft.trim() !== "" && parseShare(draft) === null;

  const onType = (raw: string) => {
    setDraft(raw);
    const v = parseShare(raw);
    if (v !== null) {
      setShare(v);
      setChanged(true);
    }
  };
  const choose = (v: number) => {
    setDraft(null);
    setShare(v);
    setChanged(true);
  };
  const flash = changed ? share : undefined;

  return (
    <div className="space-y-6">
      <div className="grid items-end gap-4 sm:grid-cols-[1fr_auto_auto]">
        <div className="space-y-3">
          <label htmlFor={`${id}-num`} className="block text-sm font-medium">
            Share of test offers to target (top-scored first)
          </label>
          <Slider.Root
            className="relative flex h-11 w-full touch-none select-none items-center"
            min={1}
            max={100}
            step={1}
            value={[share]}
            onValueChange={(v) => choose(v[0] ?? DEFAULT_SHARE)}
          >
            <Slider.Track className="relative h-1.5 grow rounded-full bg-surface-muted">
              <Slider.Range className="absolute h-full rounded-full bg-target-a" />
            </Slider.Track>
            <Slider.Thumb
              className="block size-6 rounded-full border-2 border-foreground bg-background shadow focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground"
              aria-label="Share of offers to target, in percent"
              aria-valuetext={`${share}% of offers`}
            />
          </Slider.Root>
        </div>
        <div className="flex items-center gap-2">
          <input
            id={`${id}-num`}
            type="number"
            inputMode="numeric"
            min={1}
            max={100}
            step={1}
            value={draft ?? String(share)}
            onChange={(e) => onType(e.target.value)}
            onBlur={() => setDraft(null)}
            aria-invalid={draftInvalid || undefined}
            aria-describedby={`${id}-hint`}
            className="h-11 w-20 rounded-control border border-border-control bg-surface px-3 text-right tabular aria-[invalid=true]:border-danger"
          />
          <span className="text-sm text-muted-foreground">%</span>
        </div>
        <Button variant="secondary" onClick={() => choose(DEFAULT_SHARE)}>
          <RotateCcw aria-hidden className="size-4" /> Reset to 10%
        </Button>
      </div>
      <p id={`${id}-hint`} className={draftInvalid ? "-mt-3 text-sm text-danger" : "-mt-3 text-xs text-muted-foreground"} aria-live="polite">
        {draftInvalid ? `Enter a whole number from 1 to 100. Still showing ${share}%.` : "Whole number from 1 to 100."}
      </p>

      <div aria-live="polite" className="space-y-4">
        <MetricGrid cols={3}>
          <Metric tone="a" flashKey={flash} label="Offers selected" value={fmtCount(p.offers)} note={`of ${fmtCount(totals.offers)} test offers`} />
          <Metric tone="a" flashKey={flash} label="Purchases among them" value={fmtCount(p.expected_purchases)} note={`random targeting: ${fmtCount(p.random_purchases)}`} />
          <Metric tone="a" flashKey={flash} label="Share of all purchases reached" value={fmtPct(p.share_of_purchases)} note={`random: ${share}%`} definition={DEFS.capture} />
          <Metric tone="a" flashKey={flash} label="Hit rate" value={fmtPct(p.hit_rate)} note={`base rate ${fmtPct(totals.base_rate)}`} definition={DEFS.hitRate} />
          <Metric tone="a" flashKey={flash} label="Lift vs random" value={fmtRatio(p.lift_vs_random)} note="hit rate ÷ base rate" definition={DEFS.lift} />
          <Metric flashKey={flash} label="Random comparator" value={fmtCount(p.random_purchases)} note={`same ${fmtCount(p.offers)} offers at the base rate`} />
        </MetricGrid>
      </div>

      <LineChart
        series={[
          { name: "Ranked by calibrated LightGBM", tone: "a", marker: "none", points: [{ x: 0, y: 0 }, ...curve.map((c) => ({ x: c.share_pct, y: c.share_of_purchases }))] },
          { name: "Random targeting", tone: "baseline", dashed: true, marker: "none", points: [{ x: 0, y: 0 }, { x: 100, y: 1 }] },
        ]}
        xLabel="Share of offers targeted (%)"
        yLabel="Share of purchases reached"
        xFormat="count"
        yFormat="pct0"
        xDomain={[0, 100]}
        yDomain={[0, 1]}
        xTicks={[0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100]}
        marker={{ x: share, y: p.share_of_purchases, label: `${share}%` }}
      />
    </div>
  );
}

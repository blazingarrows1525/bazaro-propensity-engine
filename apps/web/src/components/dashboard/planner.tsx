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
export function Planner({ curve, totals }: { curve: PlannerPoint[]; totals: { offers: number; purchases: number; base_rate: number } }) {
  const [share, setShare] = useState(DEFAULT_SHARE);
  const id = useId();
  const p = curve[share - 1]!;

  const setFromInput = (raw: string) => {
    const v = Math.round(Number(raw));
    if (Number.isFinite(v)) setShare(Math.min(100, Math.max(1, v)));
  };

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
            onValueChange={(v) => setShare(v[0] ?? DEFAULT_SHARE)}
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
            value={share}
            onChange={(e) => setFromInput(e.target.value)}
            className="h-11 w-20 rounded-control border border-border-control bg-surface px-3 text-right tabular"
          />
          <span className="text-sm text-muted-foreground">%</span>
        </div>
        <Button variant="secondary" onClick={() => setShare(DEFAULT_SHARE)}>
          <RotateCcw aria-hidden className="size-4" /> Reset to 10%
        </Button>
      </div>

      <div aria-live="polite" className="space-y-4">
        <MetricGrid cols={3}>
          <Metric tone="a" label="Offers selected" value={fmtCount(p.offers)} note={`of ${fmtCount(totals.offers)} test offers`} />
          <Metric tone="a" label="Purchases among them" value={fmtCount(p.expected_purchases)} note={`random targeting: ${fmtCount(p.random_purchases)}`} />
          <Metric tone="a" label="Share of all purchases reached" value={fmtPct(p.share_of_purchases)} note={`random: ${share}%`} definition={DEFS.capture} />
          <Metric tone="a" label="Hit rate" value={fmtPct(p.hit_rate)} note={`base rate ${fmtPct(totals.base_rate)}`} definition={DEFS.hitRate} />
          <Metric tone="a" label="Lift vs random" value={fmtRatio(p.lift_vs_random)} note="hit rate ÷ base rate" definition={DEFS.lift} />
          <Metric label="Random comparator" value={fmtCount(p.random_purchases)} note={`same ${fmtCount(p.offers)} offers at the base rate`} />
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

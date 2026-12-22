"use client";

import { useMemo, useState } from "react";
import { ColumnChart } from "@/components/charts/charts";
import { format, type Fmt } from "@/components/charts/chart-format";
import { count } from "@/components/charts/scale";
import { TowerChart } from "@/components/charts/tower-chart";
import type { TowerData } from "@/components/charts/towers";
import { Choice } from "@/components/ui/choice";

type Tenth = { decile: number; n: number; positives: number; positive_rate: number; lift: number; cum_capture: number };
type Measure = "positive_rate" | "lift" | "cum_capture";
const MEASURES: Record<Measure, { label: string; unit: Fmt; axis: string }> = {
  positive_rate: { label: "Share that bought", unit: "pct", axis: "Share that bought" },
  lift: { label: "Times the average", unit: "ratio", axis: "Lift" },
  cum_capture: { label: "Reached so far", unit: "pct0", axis: "Share of all purchases reached" },
};
const GOLD = "#ffb61e";
const BLUE = "#1a5fd0";

/** The ranked list cut into tenths, best scores first. The gold one is the top tenth. */
export function Tenths({ deciles, base, low = false, choice = true, ground = "sky" }: { deciles: readonly Tenth[]; base: number; low?: boolean; /** offer the three measures */ choice?: boolean; ground?: "sky" | "mint" }) {
  const [measure, setMeasure] = useState<Measure>("positive_rate");
  const m = MEASURES[measure];
  const data = useMemo<TowerData>(() => {
    const values = [deciles.map((d) => d[measure])];
    const level = measure === "positive_rate" ? { at: base, text: `average ${format("pct", base)}` } : measure === "lift" ? { at: 1, text: "random 1×" } : null;
    return { values, colors: [deciles.map((_, i) => (i ? BLUE : GOLD))], marks: [deciles.map((d) => format(m.unit, d[measure]))], ...(level ? { level } : {}) };
  }, [deciles, measure, base, m]);
  const chart = { xLabel: "Tenth of the list (1 = best scores)", yLabel: m.axis, yFormat: m.unit, tone: "a" as const };
  return (
    <div className="space-y-4">
      {choice ? <Choice className="px-4 sm:px-0" label="Show" hideLabel value={measure} onChange={setMeasure} options={(Object.keys(MEASURES) as Measure[]).map((k) => ({ value: k, label: MEASURES[k].label }))} /> : null}
      <TowerChart
        low={low}
        ground={ground}
        label={`${m.axis} in each tenth of the ranked list: ${format(m.unit, deciles[0]![measure])} in the first, ${format(m.unit, deciles.at(-1)![measure])} in the last.`}
        rows={[""]}
        cols={deciles.map((d) => (d.decile === 1 ? "best tenth" : d.decile === deciles.length ? "last tenth" : String(d.decile)))}
        data={data}
        text={(v) => format(m.unit, v)}
        read={({ col }) => {
          const d = deciles[col]!;
          return { value: `${format("pct", d.positive_rate)} bought it`, note: `Tenth ${d.decile} of the list`, more: `${count(d.positives)} of ${count(d.n)} offers, ${format("ratio", d.lift)} the average` };
        }}
        flat={<ColumnChart data={deciles.map((d) => ({ x: String(d.decile), y: d[measure] }))} {...chart} {...(data.level ? { reference: { y: data.level.at, label: data.level.text } } : {})} />}
      />
    </div>
  );
}

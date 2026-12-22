"use client";

import { useMemo, useState } from "react";
import { DataTable } from "@/components/tables/data-table";
import { Choice } from "@/components/ui/choice";
import { Range } from "@/components/ui/range";
import type { EdaDoc } from "@/lib/schemas/export";
import { Frame } from "./frame";
import { Column, linePath, Plot } from "@/components/charts/plot";
import { count, pct, ticks, usd, usdShort } from "@/components/charts/scale";
import { useSprings } from "@/components/charts/use-springs";

type What = keyof EdaDoc["distributions"];
const VIEWS: Record<What, { label: string; of: string; text: (v: number) => string; finding: string; meaning: string }> = {
  household_spend: {
    label: "Spend per household",
    of: "households",
    text: (v) => usdShort(v),
    finding: "Half of all households spent less than $2,158 in two years. The average is $3,223, pulled up by a few heavy spenders.",
    meaning: "medians and quantiles describe this data better than averages.",
  },
  household_baskets: {
    label: "Trips per household",
    of: "households",
    text: count,
    finding: "Half of all households made 79 trips or more in about 102 weeks.",
    meaning: "there is enough history per household to build features from its past alone.",
  },
  basket_value: {
    label: "Basket value",
    of: "baskets",
    text: usdShort,
    finding: "Most baskets are small: half are worth less than $17.07.",
    meaning: "one basket says little. The model needs patterns across many.",
  },
  basket_lines: {
    label: "Lines per basket",
    of: "baskets",
    text: count,
    finding: "Half of all baskets have 5 lines or fewer on the receipt.",
    meaning: "one basket says little. The model needs patterns across many.",
  },
};

/** How households and baskets differ, one measure at a time. */
export function Spread({ distributions, minimum }: { distributions: EdaDoc["distributions"]; minimum: number }) {
  const [what, setWhat] = useState<What>("household_spend");
  const d = distributions[what];
  const v = VIEWS[what];
  const n = d.counts.length;
  const width = d.edges[1]! - d.edges[0]!;
  const total = d.counts.reduce<number>((s, c) => s + (c ?? 0), 0);
  const axis = ticks(Math.max(...d.counts.map((c) => c ?? 0)), 4);
  const top = axis.at(-1)!;
  const drawn = useSprings(useMemo(() => d.counts.map((c) => (c === null ? null : c / top)), [d.counts, top]));
  const bin = (i: number) => (i === n - 1 ? `${v.text(d.edges[i]!)} or more` : `${v.text(d.edges[i]!)} to ${v.text(d.edges[i]! + width)}`);
  const every = Math.ceil(n / 6);
  return (
    <Frame
      title="Most are small, a few are very big"
      note={v.finding}
      meaning={v.meaning}
      controls={<Choice label="Measure" value={what} onChange={setWhat} options={(Object.keys(VIEWS) as What[]).map((k) => ({ value: k, label: VIEWS[k].label }))} />}
      table={
        <DataTable
          caption={v.label}
          captionHidden
          dense
          rows={d.counts.map((c, i) => ({ c, i }))}
          rowKey={(r) => String(r.i)}
          columns={[
            { key: "b", header: v.label, cell: (r) => bin(r.i) },
            { key: "c", header: v.of === "households" ? "Households" : "Baskets", align: "right", cell: (r) => (r.c === null ? `fewer than ${minimum}` : count(r.c)) },
          ]}
        />
      }
    >
      <Plot
        label={`${v.label}: ${v.finding}`}
        height={320}
        n={n}
        yTicks={axis}
        yMax={top}
        yText={count}
        xTicks={d.edges.flatMap((e, i) => (i % every === 0 && i < n - every / 2 ? [{ i: i - 0.5, text: v.text(e) }] : i === n - 1 ? [{ i, text: "more" }] : []))}
        topOf={(i) => d.counts[i] ?? null}
        read={(i) => {
          const c = d.counts[i] ?? null;
          return c === null ? { value: `Fewer than ${minimum}`, note: bin(i) } : { value: `${count(c)} ${v.of}`, note: bin(i), more: `${pct(c / total, 1)} of all` };
        }}
      >
        {({ inner, high, x, y, active }) => {
          const w = (inner / n) * 0.9;
          const middle = x(d.median / width - 0.5);
          const right = middle > inner * 0.6;
          return (
            <>
              {drawn.map((c, i) => (c === null ? null : <Column key={i} x={x(i) - w / 2} w={w} from={y(0)} to={y(c * top)} fill={i === n - 1 ? "#8fb4ec" : "var(--target-a)"} opacity={active === null || active === i ? 1 : 0.4} />))}
              <line x1={middle} x2={middle} y1={-4} y2={high} stroke="var(--foreground)" strokeWidth={2} />
              <text x={middle + (right ? -8 : 8)} y={8} textAnchor={right ? "end" : "start"} className="fill-foreground text-[14px] font-bold" stroke="var(--surface)" strokeWidth={4} paintOrder="stroke">
                median {what === "household_spend" || what === "basket_value" ? usd(d.median) : count(d.median)}
              </text>
            </>
          );
        }}
      </Plot>
    </Frame>
  );
}

/** Which share of sales the biggest spenders make, with a slider to ask for any share. */
export function Concentration({ curve, households }: { curve: EdaDoc["concentration"]; households: number }) {
  const [share, setShare] = useState(20);
  const got = curve[share]!;
  return (
    <Frame
      title="A fifth of households bring in half of sales"
      note={
        <>
          The top <strong>{share}%</strong> of households, {count((households * share) / 100)} of them, bring in <strong>{pct(got)}</strong> of all sales.
        </>
      }
      meaning="losing one heavy shopper matters more than losing several light ones, so a campaign list should not treat all households alike."
      controls={
        <label className="block w-full max-w-md font-semibold">
          Biggest spenders
          <Range className="mt-1 block w-full" min={1} max={100} value={share} onValue={setShare} aria-valuetext={`top ${share}% of households: ${pct(got)} of sales`} />
        </label>
      }
      table={
        <DataTable
          caption="Share of sales by share of households"
          captionHidden
          dense
          rows={curve.flatMap((v, i) => (i % 5 === 0 && i ? [{ v, i }] : []))}
          rowKey={(r) => String(r.i)}
          columns={[
            { key: "h", header: "Top households", cell: (r) => `${r.i}%` },
            { key: "s", header: "Share of all sales", align: "right", cell: (r) => pct(r.v, 1) },
          ]}
        />
      }
    >
      <Plot
        label="Share of all sales made by the biggest spenders. The top 10 percent make 34 percent, the top 20 percent 53 percent and the top half 84 percent."
        line
        height={320}
        n={101}
        yTicks={[0, 0.25, 0.5, 0.75, 1]}
        yMax={1}
        yText={(t) => pct(t)}
        xTicks={[0, 25, 50, 75, 100].map((i) => ({ i, text: i === 0 ? "biggest" : i === 100 ? "all" : `${i}%` }))}
        topOf={(i) => curve[i]!}
        onPick={(i) => setShare(Math.max(1, i))}
        read={(i) => ({ value: `${pct(curve[i]!)} of sales`, note: `from the top ${i}% of households` })}
      >
        {({ x, y, high }) => (
          <>
            <path d={`${linePath(curve.slice(0, share + 1), x, y)}L${x(share)} ${high}L${x(0)} ${high}Z`} fill="var(--accent-gold)" opacity={0.42} />
            <path d={`M${x(0)} ${y(0)}L${x(100)} ${y(1)}`} stroke="var(--baseline)" strokeWidth={1.5} />
            <text x={x(64)} y={y(0.6)} className="fill-muted-foreground text-[13px]">
              if all spent the same
            </text>
            <path d={linePath(curve, x, y)} fill="none" stroke="var(--target-a)" strokeWidth={3} strokeLinecap="round" />
            <circle cx={x(share)} cy={y(got)} r={9} fill="var(--accent-gold)" stroke="var(--foreground)" strokeWidth={2.5} />
          </>
        )}
      </Plot>
    </Frame>
  );
}

"use client";

import { useMemo, useState } from "react";
import { DataTable } from "@/components/tables/data-table";
import { Choice } from "@/components/ui/choice";
import type { EdaDoc } from "@/lib/schemas/export";
import { Frame } from "./frame";
import { Key, linePath, Plot } from "@/components/charts/plot";
import { count, dateOf, monthName, pct, ticks, usd, usdShort } from "@/components/charts/scale";
import { useSprings } from "@/components/charts/use-springs";
import type { View } from "./view";

const BLUE = "var(--target-a)";

type Trend = "sales" | "trips" | "households" | "spend" | "own";
const TRENDS: Record<Trend, { label: string; text: (v: number) => string; axis: (v: number) => string }> = {
  sales: { label: "Sales", text: usd, axis: usdShort },
  trips: { label: "Shopping trips", text: count, axis: count },
  households: { label: "Active households", text: count, axis: count },
  spend: { label: "Spend per household", text: usd, axis: usdShort },
  own: { label: "Own-brand share", text: (v) => pct(v, 1), axis: (v) => pct(v) },
};
const FINDINGS: Record<Trend, string> = {
  sales: "Sales climb for about 17 weeks, then hold steady. That is not growth: switch to active households and you see people joining the data.",
  trips: "Trips climb while households join the data, then settle.",
  households: "Households go from 88 in week 1 to 1,371 in week 17. This is the early climb in sales.",
  spend: "Spend per active household hardly moves: $59 in week 1, $58 in week 17. The sample grew, the business did not.",
  own: "The store's own brand keeps a steady share of sales, week after week.",
};

/** One department, or the whole store, week by week. */
export function TrendChart({ view, eda }: { view: View; eda: EdaDoc }) {
  const [measure, setMeasure] = useState<Trend>("sales");
  const { starts, by_department } = eda.weekly;
  const { name, all, weekly } = view;
  const m = TRENDS[measure];
  const { main, store, top, axis } = useMemo(() => {
    const pick = (s: typeof weekly) => {
      if (measure === "spend") return s.sales.map((v, i) => (v === null || !s.households[i] ? null : v / s.households[i]!));
      return measure === "sales" ? s.sales : measure === "trips" ? s.baskets : measure === "households" ? s.households : s.own_brand_share;
    };
    const main = pick(weekly);
    // a share or an average can be set beside the whole store; a total cannot
    const store = !all && (measure === "own" || measure === "spend") ? pick(by_department.ALL!) : null;
    const axis = ticks(Math.max(...[...main, ...(store ?? [])].map((v) => v ?? 0)));
    return { main, store, axis, top: axis.at(-1)! };
  }, [all, by_department, measure, weekly]);
  const drawn = useSprings(useMemo(() => main.map((v) => (v === null ? null : v / top)), [main, top])).map((v) => (v === null ? null : v * top));

  // a month's name where it starts, every third one so they never touch
  const months = starts.flatMap((d, i) => {
    const { month } = dateOf(d + 3);
    return i > 0 && dateOf(starts[i - 1]! + 3).month !== month && month % 3 === 1 ? [{ i, text: monthName(month) }] : [];
  });
  const note = all ? FINDINGS[measure] : `Weeks in which fewer than ${eda.privacy.min_households} households bought from it are left out.`;
  return (
    <Frame
      title="Week by week"
      note={note}
      controls={<Choice label="Measure" value={measure} onChange={setMeasure} options={(Object.keys(TRENDS) as Trend[]).map((k) => ({ value: k, label: TRENDS[k].label }))} />}
      table={
        <DataTable
          caption={`${m.label} by week, ${name}`}
          captionHidden
          dense
          rows={starts.map((d, i) => ({ week: i + 1, from: dateOf(d).text, v: main[i] ?? null, store: store?.[i] ?? null }))}
          rowKey={(r) => String(r.week)}
          columns={[
            { key: "w", header: "Week", cell: (r) => r.week },
            { key: "f", header: "From (inferred date)", cell: (r) => r.from },
            { key: "v", header: m.label, align: "right", cell: (r) => (r.v === null ? "withheld" : m.text(r.v)) },
            ...(store ? [{ key: "s", header: "Whole store", align: "right" as const, cell: (r: { store: number | null }) => (r.store === null ? "" : m.text(r.store)) }] : []),
          ]}
        />
      }
    >
      {store ? <Key items={[{ color: BLUE, text: name, line: true }, { color: "var(--baseline)", text: "Whole store", line: true }]} /> : null}
      <Plot
        label={`${m.label} per week, ${name}. ${note}`}
        line
        height={340}
        n={starts.length}
        yTicks={axis}
        yMax={top}
        yText={m.axis}
        xTicks={months}
        topOf={(i) => main[i] ?? null}
        read={(i) => {
          const v = main[i] ?? null;
          const from = `Week ${i + 1}, from ${dateOf(starts[i]!).text}`;
          if (v === null) return { value: "Withheld", note: from, more: `fewer than ${eda.privacy.min_households} households` };
          const beside = store?.[i];
          return { value: m.text(v), note: from, ...(beside == null ? {} : { more: `whole store: ${m.text(beside)}` }) };
        }}
      >
        {({ x, y, high, inner, active }) => (
          <>
            {eda.calendar.holidays.map((h) => {
              const at = x(starts.findLastIndex((s) => s <= h.day));
              const christmas = h.name === "Christmas";
              return (
                <g key={h.day} transform={`translate(${at} 0)`}>
                  <line y1={16} y2={high} stroke="var(--foreground)" strokeOpacity={0.35} />
                  <text y={8} textAnchor={christmas ? "start" : "end"} dx={christmas ? -4 : 4} className="fill-foreground text-[12.5px] font-semibold">
                    {inner > 560 ? h.name : christmas ? "Xmas" : ""}
                  </text>
                </g>
              );
            })}
            {store ? <path d={linePath(store, x, y)} fill="none" stroke="var(--baseline)" strokeWidth={2} strokeLinejoin="round" /> : null}
            {main.includes(null) ? null : <path d={`${linePath(drawn, x, y)}L${x(starts.length - 1)} ${high}L${x(0)} ${high}Z`} fill={BLUE} opacity={0.1} />}
            <path d={linePath(drawn, x, y)} fill="none" stroke={BLUE} strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />
            {active !== null && main[active] != null ? <circle cx={x(active)} cy={y(main[active]!)} r={6} fill={BLUE} stroke="#fff" strokeWidth={2.5} /> : null}
          </>
        )}
      </Plot>
    </Frame>
  );
}

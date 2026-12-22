"use client";

import { useMemo, useState } from "react";
import { DataTable } from "@/components/tables/data-table";
import { Choice } from "@/components/ui/choice";
import { Wobbler } from "@/components/ui/wobbler";
import type { EdaDoc } from "@/lib/schemas/export";
import { cn } from "@/lib/utils";
import { Clock } from "./clock";
import { Frame } from "./frame";
import { Key, linePath, Plot } from "@/components/charts/plot";
import { count, dateOf, monthName, pct, ticks, usd, usdShort } from "@/components/charts/scale";
import { useSprings } from "@/components/charts/use-springs";

const ALL = "ALL";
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

export type ExplorerData = Pick<EdaDoc, "totals" | "departments" | "filters" | "weekly" | "clock" | "privacy"> & { holidays: EdaDoc["calendar"]["holidays"] };

/** The first part of the dashboard: one department filter that every number and chart in it answers to. */
export function Explorer({ eda }: { eda: ExplorerData }) {
  const [department, setDepartment] = useState(ALL);
  const { totals } = eda;
  const chosen = eda.departments.find((d) => d.key === department);
  const name = chosen?.name ?? "All departments";
  const facts = [
    { label: "sales in two years", value: usdShort(chosen?.sales ?? totals.sales), note: chosen ? `${pct(chosen.sales / totals.sales, 1)} of all sales` : `${count(totals.departments)} departments` },
    { label: "shopping trips", value: count(chosen?.baskets ?? totals.baskets), note: chosen ? `${pct(chosen.baskets / totals.baskets)} of trips include it` : `${count(totals.lines)} receipt lines` },
    { label: "households", value: count(chosen?.households ?? totals.households), note: chosen ? `of ${count(totals.households)} bought from it` : `over ${totals.days} days` },
    { label: "own-brand share", value: pct(chosen?.own_brand_share ?? totals.own_brand_share, 1), note: chosen ? `all departments: ${pct(totals.own_brand_share, 1)}` : "of sales, in dollars" },
  ];
  return (
    // columns by the room there is, not by the window: a reader's larger text needs one column sooner
    <div className="@container">
    <div className="gap-8 @max-4xl:space-y-8 @4xl:grid @4xl:grid-cols-[15.5rem_minmax(0,1fr)]">
      <Departments eda={eda} value={department} onChange={setDepartment} />
      <div className="min-w-0 space-y-8">
        <div>
          <div aria-hidden className="rail" />
          <div data-figures className="grid gap-x-3 sm:gap-x-4 @xs:grid-cols-2 @6xl:grid-cols-4">
            {facts.map((f) => (
              <Wobbler key={f.label} list nudge={department} sign="flex h-full flex-col px-3.5 pb-5 pt-3.5 sm:px-5 sm:pb-6 sm:pt-4">
                <dt className="order-2 text-lg font-semibold leading-snug">{f.label}</dt>
                <dd className="order-1 mb-1 whitespace-nowrap text-[1.85rem] font-extrabold leading-none tracking-[-0.04em] max-sm:[font-stretch:104%] sm:text-[2.6rem] sm:[font-stretch:120%] @6xl:text-[clamp(2.1rem,2.45vw,2.9rem)]">{f.value}</dd>
                <dd className="order-3 text-muted-foreground">{f.note}</dd>
              </Wobbler>
            ))}
          </div>
          <p role="status" className="sr-only">
            {name}: {facts.map((f) => `${f.value} ${f.label}`).join(", ")}
          </p>
        </div>
        <TrendChart eda={eda} department={department} name={name} />
        <Clock clock={eda.clock} department={department} name={name} />
      </div>
    </div>
    </div>
  );
}

/** The filter is itself a chart: each key is filled as far as its department's sales. */
function Departments({ eda, value, onChange }: { eda: ExplorerData; value: string; onChange: (key: string) => void }) {
  const rows = [{ key: ALL, name: "All departments", sales: eda.totals.sales }, ...eda.filters.map((k) => eda.departments.find((d) => d.key === k)!)];
  const largest = rows[1]!.sales;
  return (
    <fieldset className="min-w-0 @4xl:sticky @4xl:top-6 @4xl:self-start">
      <legend className="mb-3 text-xl font-extrabold">Department</legend>
      <div className="-mx-4 flex gap-2.5 overflow-x-auto px-4 pb-3 pt-1 @4xl:mx-0 @4xl:flex-col @4xl:overflow-visible @4xl:px-0">
        {rows.map((d) => (
          <label key={d.key} className="key key-plain relative min-h-11 shrink-0 cursor-pointer justify-between! gap-3 overflow-hidden px-4 text-left">
            <input type="radio" name="department" value={d.key} checked={value === d.key} onChange={() => onChange(d.key)} className="peer sr-only" />
            <span
              aria-hidden
              className={cn("absolute inset-y-0 left-0 hidden bg-sky/55 peer-checked:bg-white/35 @4xl:block", d.key === ALL && "@4xl:hidden")}
              style={{ width: `${(d.sales / largest) * 100}%` }}
            />
            <span className="relative">{d.name}</span>
            <span className="relative hidden font-medium tabular @4xl:inline">{usdShort(d.sales)}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function TrendChart({ eda, department, name }: { eda: ExplorerData; department: string; name: string }) {
  const [measure, setMeasure] = useState<Trend>("sales");
  const { starts, by_department } = eda.weekly;
  const m = TRENDS[measure];
  const { main, store, top, axis } = useMemo(() => {
    const pick = (key: string) => {
      const s = by_department[key]!;
      if (measure === "spend") return s.sales.map((v, i) => (v === null || !s.households[i] ? null : v / s.households[i]!));
      return measure === "sales" ? s.sales : measure === "trips" ? s.baskets : measure === "households" ? s.households : s.own_brand_share;
    };
    const main = pick(department);
    // a share or an average can be set beside the whole store; a total cannot
    const store = department !== ALL && (measure === "own" || measure === "spend") ? pick(ALL) : null;
    const axis = ticks(Math.max(...[...main, ...(store ?? [])].map((v) => v ?? 0)));
    return { main, store, axis, top: axis.at(-1)! };
  }, [by_department, department, measure]);
  const drawn = useSprings(useMemo(() => main.map((v) => (v === null ? null : v / top)), [main, top])).map((v) => (v === null ? null : v * top));

  // a month's name where it starts, every third one so they never touch
  const months = starts.flatMap((d, i) => {
    const { month } = dateOf(d + 3);
    return i > 0 && dateOf(starts[i - 1]! + 3).month !== month && month % 3 === 1 ? [{ i, text: monthName(month) }] : [];
  });
  const note = department === ALL ? FINDINGS[measure] : `Weeks in which fewer than ${eda.privacy.min_households} households bought from it are left out.`;
  return (
    <Frame
      title={`Week by week: ${name.toLowerCase()}`}
      note={note}
      controls={<Choice label="Measure" value={measure} onChange={setMeasure} options={(Object.keys(TRENDS) as Trend[]).map((k) => ({ value: k, label: TRENDS[k].label }))} />}
      meaning="early customer histories are short, so the model is told how long each household has been in the data."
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
            ...(store ? [{ key: "s", header: "All departments", align: "right" as const, cell: (r: { store: number | null }) => (r.store === null ? "" : m.text(r.store)) }] : []),
          ]}
        />
      }
    >
      {store ? <Key items={[{ color: BLUE, text: name, line: true }, { color: "var(--baseline)", text: "All departments", line: true }]} /> : null}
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
          return { value: m.text(v), note: from, ...(beside == null ? {} : { more: `all departments: ${m.text(beside)}` }) };
        }}
      >
        {({ x, y, high, inner, active }) => (
          <>
            {eda.holidays.map((h) => {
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

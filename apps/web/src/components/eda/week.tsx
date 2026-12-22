"use client";

import { useMemo, useState } from "react";
import { Column, Plot, type Reading } from "@/components/charts/plot";
import { count, ticks, usd, usdShort } from "@/components/charts/scale";
import { TowerChart } from "@/components/charts/tower-chart";
import type { Tower } from "@/components/charts/towers";
import { useSprings } from "@/components/charts/use-springs";
import { DataTable } from "@/components/tables/data-table";
import { Choice } from "@/components/ui/choice";
import type { EdaDoc } from "@/lib/schemas/export";
import { CalendarGrid, MonthStart } from "./calendar";
import { Frame } from "./frame";
import { Topic } from "./topic";
import type { View } from "./view";

type Measure = "sales" | "trips" | "basket";
const MEASURES: Record<Measure, { label: string; /** the headline, for the store and for a department */ store: string; best: string; hour: string; day: string; text: (v: number) => string; axis: (v: number) => string }> = {
  sales: { label: "Sales", store: "The store sells most on", best: "Best hour for", hour: "in an average week", day: "Sales on an average day", text: usd, axis: usdShort },
  trips: { label: "Shopping trips", store: "The store is busiest on", best: "Busiest hour for", hour: "trips in an average week", day: "Trips on an average day", text: (v) => (v >= 10 ? count(v) : v.toFixed(1)), axis: count },
  basket: { label: "Average basket", store: "The biggest baskets come on", best: "Biggest spend on", hour: "per basket", day: "Average basket", text: usd, axis: usdShort },
};
const LONG = { Mon: "Monday", Tue: "Tuesday", Wed: "Wednesday", Thu: "Thursday", Fri: "Friday", Sat: "Saturday", Sun: "Sunday" } as Record<string, string>;
export const hourText = (h: number) => (h === 0 ? "midnight" : h === 12 ? "noon" : `${h % 12} ${h < 12 ? "am" : "pm"}`);
const HOURS = Array.from({ length: 24 }, (_, h) => hourText(h));
const ON_PLATE = HOURS.map((t, h) => (h % 6 === 0 || h === 23 ? t : ""));
const FEW = "Too few shoppers to show";

/** When people shop: an average week, hour by hour. */
export function Week({ view, eda }: { view: View; eda: EdaDoc }) {
  const [measure, setMeasure] = useState<Measure>("sales");
  const { weekdays, weeks } = eda.clock;
  const part = view.clock;
  const m = MEASURES[measure];
  const { grid, days, hours } = useMemo(() => {
    const cell = (sales: number | null, trips: number | null) =>
      sales === null || trips === null ? null : measure === "sales" ? sales : measure === "trips" ? trips : trips ? sales / trips : null;
    const total = (cells: readonly (readonly [number, number])[]) => {
      // sums over whole days or hours, where the few withheld cells count as nothing
      const at = (k: 0 | 1) => cells.reduce((s, [r, h]) => s + ((k ? part.baskets : part.sales)[r]![h] ?? 0), 0);
      return cells.every(([r, h]) => part.sales[r]![h] === null) ? null : cell(at(0), at(1));
    };
    return {
      grid: part.sales.map((row, r) => row.map((v, h) => cell(v, part.baskets[r]![h]!))),
      days: weekdays.map((_, r) => total(HOURS.map((_, h) => [r, h] as const))),
      hours: HOURS.map((_, h) => {
        const v = total(weekdays.map((_, r) => [r, h] as const));
        return v === null || measure === "basket" ? v : v / 7;
      }),
    };
  }, [measure, part, weekdays]);
  const best = grid.flatMap((row, r) => row.map((v, h) => ({ v: v ?? -1, r, h }))).reduce((a, b) => (b.v > a.v ? b : a));
  const say = (r: number, h: number) => `${LONG[weekdays[r]!]} ${HOURS[h]}`;
  const read = (t: Tower): Reading => {
    const v = grid[t.row]![t.col]!;
    return { value: v === null ? FEW : m.text(v), note: say(t.row, t.col) };
  };
  const data = useMemo(() => ({ values: grid }), [grid]);
  return (
    <Topic
      id="week"
      title={`${view.all ? m.store : `${m.best} ${view.low}:`} ${LONG[weekdays[best.r]!]} at ${HOURS[best.h]}`}
      text={
        <>
          <strong>{m.text(best.v)}</strong> {m.hour}. The weekdays are worked out from the holidays: the data only has day numbers.
        </>
      }
      why="useful for staffing and for timing a message. No model uses the weekday or the hour."
      controls={<Choice label="Show" hideLabel value={measure} onChange={setMeasure} options={(Object.keys(MEASURES) as Measure[]).map((k) => ({ value: k, label: MEASURES[k].label }))} />}
      table={
        <DataTable
          caption={`${m.label} by weekday and hour, ${view.name}, weeks ${weeks.join(" to ")}`}
          captionHidden
          dense
          rows={weekdays.map((d, r) => ({ d, r }))}
          rowKey={(r) => r.d}
          columns={[
            { key: "d", header: "Weekday", cell: (r) => LONG[r.d] },
            { key: "total", header: m.day, align: "right", className: "whitespace-nowrap", cell: (r) => (days[r.r] == null ? "–" : m.text(days[r.r]!)) },
            ...HOURS.map((h, i) => ({ key: h, header: h, align: "right" as const, className: "whitespace-nowrap", cell: (r: { r: number }) => (grid[r.r]![i] == null ? "–" : m.text(grid[r.r]![i]!)) })),
          ]}
        />
      }
      moreLabel="Days, hours, holidays and pay days"
      more={
        <>
          <Bars title="Day by day" label={`${m.day}, by weekday`} values={days} names={weekdays} text={m.text} axis={m.axis} note={(i) => LONG[weekdays[i]!]!} />
          <Bars title="Hour by hour" label={`${m.label} by hour, on an average day`} values={hours} names={HOURS.map((t, h) => (h % 6 === 0 && h ? t : ""))} text={m.text} axis={m.axis} note={(i) => `Average day, ${HOURS[i]}`} />
          <CalendarGrid calendar={eda.calendar} sales={view.calendar} all={view.all} />
          <MonthStart month={view.month} name={view.all ? null : view.low} />
        </>
      }
    >
      <TowerChart
        ground="sky"
        label={`${m.label} for every hour of the week, ${view.low}. The highest is ${say(best.r, best.h)}: ${m.text(best.v)}.`}
        rows={weekdays}
        cols={ON_PLATE}
        data={data}
        read={read}
        text={(v) => (v >= 1000 ? `${(v / 1000).toFixed(1)}K` : v < 10 ? v.toFixed(1) : String(Math.round(v)))}
      />
    </Topic>
  );
}

function Bars({ title, label, values, names, text, axis, note }: { title: string; label: string; values: (number | null)[]; names: readonly string[]; text: (v: number) => string; axis: (v: number) => string; note: (i: number) => string }) {
  const steps = ticks(Math.max(...values.map((v) => v ?? 0)) || 1, 3);
  const top = steps.at(-1)!;
  const drawn = useSprings(useMemo(() => values.map((v) => (v === null ? null : v / top)), [values, top]));
  return (
    <Frame title={title} note={label} table={<DataTable caption={label} captionHidden dense rows={values.map((v, i) => ({ v, i }))} rowKey={(r) => String(r.i)} columns={[{ key: "n", header: title.split(" ")[0]!, cell: (r) => note(r.i) }, { key: "v", header: "Value", align: "right", cell: (r) => (r.v === null ? "withheld" : text(r.v)) }]} />}>
      <Plot label={label} height={240} n={values.length} yTicks={steps} yMax={top} yText={axis} xTicks={names.flatMap((t, i) => (t ? [{ i, text: t }] : []))} topOf={(i) => values[i] ?? null} read={(i) => ({ value: values[i] == null ? FEW : text(values[i]!), note: note(i) })}>
        {({ inner, x, y, active }) => {
          const w = Math.min(44, (inner / values.length) * 0.76);
          return drawn.map((v, i) => (v === null ? null : <Column key={i} x={x(i) - w / 2} w={w} from={y(0)} to={y(v * top)} fill="var(--target-a)" opacity={active === null || active === i ? 1 : 0.4} />));
        }}
      </Plot>
    </Frame>
  );
}

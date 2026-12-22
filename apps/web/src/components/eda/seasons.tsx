"use client";

import { useMemo } from "react";
import type { Reading } from "@/components/charts/plot";
import { dateOf, monthName, usd } from "@/components/charts/scale";
import { TowerChart } from "@/components/charts/tower-chart";
import type { Tower } from "@/components/charts/towers";
import { DataTable } from "@/components/tables/data-table";
import type { EdaDoc } from "@/lib/schemas/export";
import { Topic } from "./topic";
import { TrendChart } from "./trend";
import { SHORT, type View } from "./view";

const LONG_MONTH = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"] as const;
const STEADY = 17; // the first weeks, in which households were still joining the data
const mean = (v: readonly number[]) => v.reduce((s, x) => s + x, 0) / v.length;
const off = (v: number) => (Math.abs(v - 1) < 0.005 ? "its usual" : `${Math.round(Math.abs(v - 1) * 100)}% ${v > 1 ? "over" : "under"} its usual`);

/** Every department against its own usual week, in steps of four weeks. */
export function seasons({ weekly, filters, full_weeks: [from, to] }: EdaDoc) {
  const steps = Array.from({ length: (to - from + 1) / 4 }, (_, k) => from - 1 + 4 * k); // where each step starts in the list of weeks
  const rows = filters.map((key) => {
    const { sales } = weekly.by_department[key]!;
    const usual = mean(sales.slice(STEADY, to).filter((v) => v !== null));
    const week = steps.map((s) => {
      const four = sales.slice(s, s + 4).filter((v) => v !== null);
      return four.length < 3 ? null : mean(four); // fewer weeks than that would not stand for the four
    });
    return { key, usual, week, index: week.map((v) => (v === null ? null : v / usual)) };
  });
  return { rows, starts: steps.map((s) => weekly.starts[s]!), steady: steps.findIndex((s) => s >= STEADY) };
}

export function Seasons({ view, eda, onChoose }: { view: View; eda: EdaDoc; onChoose: (key: string) => void }) {
  const { rows, starts } = useMemo(() => seasons(eda), [eda]);
  const nameOf = (key: string) => eda.departments.find((d) => d.key === key)!.name;
  const peaks = rows.map((r) => {
    const v = Math.max(...r.index.map((x) => x ?? 0));
    return { key: r.key, v, at: starts[r.index.indexOf(v)]! };
  });
  const row = view.all ? null : rows.findIndex((r) => r.key === view.key);
  const mine = row === null ? null : peaks[row]!;
  const top = [...peaks].sort((a, b) => b.v - a.v).slice(0, 3);
  const month = (day: number) => LONG_MONTH[dateOf(day + 13).month - 1]!; // the middle of the four weeks
  const say = (p: (typeof peaks)[number]) => `${nameOf(p.key).toLowerCase()} ${Math.round((p.v - 1) * 100)}% in ${month(p.at)}`;
  const data = useMemo(() => ({ values: rows.map((r) => r.index), shades: rows.map((r) => r.index.map((v) => (v === null ? null : Math.min(1, Math.max(0.04, (v - 0.55) / 0.9))))), level: { at: 1, text: "usual" } }), [rows]);
  const read = (t: Tower): Reading => {
    const r = rows[t.row]!;
    const v = r.index[t.col]!;
    return { value: v === null ? "Too few shoppers to show" : off(v), note: `${nameOf(r.key)}, four weeks from ${dateOf(starts[t.col]!).text}`, ...(r.week[t.col] == null ? {} : { more: `${usd(r.week[t.col]!)} a week` }) };
  };
  return (
    <Topic
      id="years"
      title={!mine ? "Every department has its season" : mine.v < 1.12 ? `About the same all year: ${view.low}` : `${view.name}: high season in ${month(mine.at)}`}
      text={
        mine ? (
          <>
            At most <strong>{Math.round((mine.v - 1) * 100)}% over</strong> its usual week, in the four weeks from {dateOf(mine.at).text}.
          </>
        ) : (
          <>
            Over its usual week by the most: {say(top[0]!)}, {say(top[1]!)} and {say(top[2]!)}. What rises through the glass sheet sold more than usual.
          </>
        )
      }
      why="the low start is not a season. Households were still joining the data, so the model is told how long it has known each one."
      table={
        <DataTable
          caption="Sales a week against each department's usual week, in steps of four weeks"
          captionHidden
          dense
          rows={starts.map((d, i) => ({ d, i }))}
          rowKey={(r) => String(r.i)}
          columns={[{ key: "f", header: "Four weeks from", className: "whitespace-nowrap", cell: (r) => dateOf(r.d).text }, ...rows.map((q) => ({ key: q.key, header: nameOf(q.key), align: "right" as const, cell: (r: { i: number }) => (q.index[r.i] == null ? "withheld" : `${Math.round(q.index[r.i]! * 100)}%`) }))]}
        />
      }
      moreLabel="Week by week, in dollars, trips and shoppers"
      more={
        <div className="wide min-w-0">
          <TrendChart view={view} eda={eda} />
        </div>
      }
    >
      <TowerChart
        ground="mint"
        label={`Sales of ten departments over two years, each against its own usual week. ${peaks.map((p) => `${nameOf(p.key)} peaks at ${off(p.v)} in ${month(p.at)}`).join(". ")}.`}
        rows={rows.map((r) => SHORT[r.key]!)}
        cols={starts.map((d, i) => (i % 3 === 0 ? monthName(dateOf(d + 13).month) : ""))}
        data={data}
        row={row}
        read={read}
        text={(v) => String(Math.round(v * 100))}
        onPick={(t) => onChoose(rows[t.row]!.key)}
        hint="Tap a tower to choose its department."
      />
    </Topic>
  );
}

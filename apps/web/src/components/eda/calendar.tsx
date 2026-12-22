"use client";

import { useMemo, useRef, type PointerEvent } from "react";
import { DataTable } from "@/components/tables/data-table";
import type { EdaDoc } from "@/lib/schemas/export";
import { Frame } from "./frame";
import { Column, Plot, useReader, useWidth, type Reading } from "@/components/charts/plot";
import { count, dateOf, monthName, ramp, RAMP, usd } from "@/components/charts/scale";

const PER_ROW = 51; // weeks beside each other: two rows, about a year each
const [LEFT, TOP] = [38, 24];
const WEEK = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;

/** Every day of the two years as one square. The four holidays are what gave the calendar its dates. */
export function CalendarGrid({ calendar }: { calendar: EdaDoc["calendar"] }) {
  const { offset, days } = calendar;
  const cells = useMemo(() => calendar.sales.flat(), [calendar.sales]);
  const { max, mean, busiest, quietest } = useMemo(() => {
    const known = cells.flatMap((v, i) => (v === null ? [] : [{ v, i }]));
    const steady = known.filter((c) => c.i > 17 * 7);
    return {
      max: Math.max(...known.map((c) => c.v)),
      mean: steady.reduce((s, c) => s + c.v, 0) / steady.length,
      busiest: known.reduce((a, b) => (b.v > a.v ? b : a)).i,
      quietest: steady.reduce((a, b) => (b.v < a.v ? b : a)).i,
    };
  }, [cells]);
  const holidays = new Map(calendar.holidays.map((h) => [h.day, h.name]));
  const day = (i: number) => i - offset + 1;
  const cellOf = (d: number) => d + offset - 1;

  const read = (i: number): Reading | null => {
    const d = day(i);
    if (d < 1 || d > days) return null;
    const v = cells[i] ?? null;
    const holiday = holidays.get(d);
    const note = `${dateOf(d).text}, day ${d}${holiday ? `, ${holiday}` : ""}`;
    return v === null ? { value: "Almost no shoppers", note } : { value: usd(v), note, more: `${(v / mean).toFixed(1)} times an average day` };
  };
  const [box, full] = useWidth<HTMLDivElement>();
  const scroller = useRef<HTMLDivElement>(null);
  const width = Math.max(full, 700);
  const size = (width - LEFT) / PER_ROW;
  const block = TOP + size * 7 + 26;
  const at = (i: number) => {
    const week = Math.floor(i / 7);
    return { x: LEFT + (week % PER_ROW) * size, y: Math.floor(week / PER_ROW) * block + TOP + (i % 7) * size };
  };
  const under = (e: PointerEvent<HTMLDivElement>) => {
    const b = e.currentTarget.getBoundingClientRect();
    const [px, py] = [e.clientX - b.left - LEFT, e.clientY - b.top];
    const row = Math.min(1, Math.floor(py / block));
    const [week, d] = [Math.floor(px / size), Math.floor((py - row * block - TOP) / size)];
    const i = (row * PER_ROW + week) * 7 + d;
    return week < 0 || week >= PER_ROW || d < 0 || d > 6 || !read(i) ? null : i;
  };
  const { active, setActive, props, notes } = useReader({ n: cells.length, across: 7, read, at: under, label: "Sales of every day over two years, as a calendar. Four days stand out: two Thanksgivings and two Christmases." });
  const jump = (i: number) => {
    setActive(i);
    scroller.current?.scrollTo({ left: at(i).x - full / 2, behavior: "smooth" });
  };
  const months = calendar.sales.flatMap((_, w) => {
    const { month } = dateOf(Math.max(1, day(w * 7) + 3));
    return w > 0 && dateOf(Math.max(1, day((w - 1) * 7) + 3)).month !== month ? [{ w, text: monthName(month) }] : [];
  });
  const r = active === null ? null : read(active);
  const cursor = active === null ? null : at(active);

  return (
    <Frame
      title="Two years, day by day"
      note="The data has day numbers, not dates. Shoppers almost vanish on days 278 and 643, exactly 365 days apart, which fits Christmas. The dips on days 247 and 611 fit Thanksgiving, always a Thursday. Together they give every day its weekday."
      meaning="the dates here are worked out, not supplied, so they stay in this exploration. No model uses them."
      controls={
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-3">
          <span className="mr-1 font-semibold">Show me</span>
          {[
            ["the busiest day", busiest],
            ["a Thanksgiving", cellOf(611)],
            ["a Christmas", cellOf(643)],
            ["the quietest day", quietest],
          ].map(([text, i]) => (
            <button key={text} type="button" className="key key-plain min-h-11 px-4" onClick={() => jump(i as number)}>
              {text}
            </button>
          ))}
        </div>
      }
      table={
        <DataTable
          caption="Sales by day"
          captionHidden
          dense
          rows={calendar.sales.map((week, w) => ({ w, week }))}
          rowKey={(row) => String(row.w)}
          columns={[
            { key: "w", header: "Week from", className: "whitespace-nowrap", cell: (row) => dateOf(Math.max(1, day(row.w * 7))).text },
            ...WEEK.map((name, k) => ({
              key: name,
              header: name,
              align: "right" as const,
              cell: (row: { w: number; week: (number | null)[] }) => {
                const d = day(row.w * 7 + k);
                return d < 1 || d > days ? "" : row.week[k] == null ? "withheld" : usd(row.week[k]!);
              },
            })),
          ]}
        />
      }
    >
      <div ref={box} className="min-w-0 space-y-3">
        <div className="flex min-h-13 flex-wrap items-center justify-between gap-x-8 gap-y-2">
          <p aria-hidden>
            {r ? (
              <>
                <strong className="block text-xl font-extrabold leading-6">{r.value}</strong>
                {r.note}
                {r.more ? <span className="text-muted-foreground">, {r.more}</span> : null}
              </>
            ) : (
              <span className="text-muted-foreground">Point at a day or tap it to read it.</span>
            )}
          </p>
          <p className="flex items-center gap-2" aria-hidden>
            Quiet
            <span className="flex">
              {RAMP.map((c) => (
                <span key={c} className="h-4 w-5 first:rounded-l last:rounded-r" style={{ background: c }} />
              ))}
            </span>
            Busy
          </p>
        </div>
        <div ref={scroller} className="overflow-x-auto rounded-md">
          <div
            {...props}
            className="cursor-crosshair touch-pan-x touch-pan-y select-none rounded-md"
            style={{ width }}
          >
            <svg width={width} height={block * 2 - 14} aria-hidden className="block overflow-visible">
              {[0, 1].map((k) => (
                <g key={k} transform={`translate(0 ${k * block})`}>
                  {WEEK.map((name, d) => (
                    <text key={name} x={0} y={TOP + (d + 0.5) * size} dy="0.33em" className="fill-muted-foreground text-[12.5px]">
                      {size >= 15 || d % 2 === 0 ? name : ""}
                    </text>
                  ))}
                </g>
              ))}
              {months.map((m) => (
                <text key={m.w} x={LEFT + (m.w % PER_ROW) * size} y={Math.floor(m.w / PER_ROW) * block + 14} className="fill-muted-foreground text-[13px]">
                  {m.w % PER_ROW > PER_ROW - 3 ? "" : m.text}
                </text>
              ))}
              {cells.map((v, i) => {
                const d = day(i);
                if (d < 1 || d > days) return null;
                const p = at(i);
                return (
                  <rect
                    key={i}
                    x={p.x + 1}
                    y={p.y + 1}
                    width={size - 2}
                    height={size - 2}
                    rx={Math.min(4, size / 4)}
                    fill={v === null ? "var(--surface)" : ramp(v / max)}
                    stroke={holidays.has(d) ? "var(--foreground)" : v === null ? "var(--border-control)" : "none"}
                    strokeWidth={holidays.has(d) ? 2 : 1}
                  />
                );
              })}
              {cursor ? (
                <g key={active} className="chart-pop">
                  <rect x={cursor.x - size * 0.3} y={cursor.y - size * 0.3} width={size * 1.6} height={size * 1.6} rx={5} fill={cells[active!] == null ? "var(--surface)" : ramp(cells[active!]! / max)} stroke="var(--accent-gold)" strokeWidth={3.5} />
                </g>
              ) : null}
            </svg>
          </div>
        </div>
        {notes}
      </div>
    </Frame>
  );
}

/** Sales by day of the month, against an average day of the same weekday. */
export function MonthStart({ month }: { month: EdaDoc["month_days"] }) {
  const gap = (v: number) => `${v >= 100 ? "+" : "−"}${Math.abs(v - 100).toFixed(1)}%`;
  const [first, last] = [gap(month.first_five), gap(month.last_week)];
  return (
    <Frame
      title="The start of the month is busiest"
      note={
        <>
          Days 1 to 5 sell <strong>{Math.abs(month.first_five - 100).toFixed(1)}% more</strong> than an average day, and days 25 to 31 <strong>{Math.abs(month.last_week - 100).toFixed(1)}% less</strong>. Each day is compared with its own weekday, so weekends do not distort it.
        </>
      }
      meaning="it fits with pay days, though the data cannot show why. A campaign that starts early in a month meets busier stores."
      table={
        <DataTable
          caption="Sales by day of the month"
          captionHidden
          dense
          rows={month.index.map((v, i) => ({ v, i }))}
          rowKey={(r) => String(r.i)}
          columns={[
            { key: "d", header: "Day of the month", cell: (r) => r.i + 1 },
            { key: "v", header: "Against an average day", align: "right", cell: (r) => gap(r.v) },
            { key: "ci", header: "95% interval", align: "right", cell: (r) => `${gap(month.low[r.i]!)} to ${gap(month.high[r.i]!)}` },
            { key: "n", header: "Days counted", align: "right", cell: (r) => count(month.days[r.i]!) },
          ]}
        />
      }
    >
      <Plot
        label={`Sales by day of the month against an average day. Days 1 to 5 are ${first}, days 25 to 31 are ${last}.`}
        height={300}
        n={31}
        yMin={80}
        yMax={125}
        yTicks={[80, 90, 100, 110, 120]}
        yText={(v) => (v === 100 ? "average" : `${v > 100 ? "+" : "−"}${Math.abs(v - 100)}%`)}
        left={66}
        xTicks={[1, 5, 10, 15, 20, 25, 31].map((d) => ({ i: d - 1, text: String(d) }))}
        topOf={(i) => Math.max(100, month.high[i]!)}
        read={(i) => ({ value: gap(month.index[i]!), note: `Day ${i + 1} of the month`, more: `95% interval ${gap(month.low[i]!)} to ${gap(month.high[i]!)}` })}
      >
        {({ inner, x, y, active }) => {
          const w = Math.min(24, (inner / 31) * 0.74);
          return (
            <>
              {month.index.map((v, i) => (
                <g key={i} opacity={active === null || active === i ? 1 : 0.45}>
                  <Column x={x(i) - w / 2} w={w} from={y(100)} to={y(v)} fill={i < 5 || i >= 24 ? "var(--target-a)" : "#8fb4ec"} />
                  <line x1={x(i)} x2={x(i)} y1={y(month.low[i]!)} y2={y(month.high[i]!)} stroke="var(--foreground)" strokeWidth={1.5} />
                </g>
              ))}
              <line x2={inner} y1={y(100)} y2={y(100)} stroke="var(--foreground)" strokeWidth={1.5} />
            </>
          );
        }}
      </Plot>
    </Frame>
  );
}

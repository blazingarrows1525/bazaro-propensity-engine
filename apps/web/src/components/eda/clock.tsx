"use client";

import { RotateCcw, RotateCw } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { DataTable } from "@/components/tables/data-table";
import { Choice } from "@/components/ui/choice";
import { useReducedMotion } from "@/components/ui/use-motion";
import type { EdaDoc } from "@/lib/schemas/export";
import type { Cell, City } from "./city";
import { Frame } from "./frame";
import { Bubble, Column, Plot, useReader, useWidth, type Reading } from "@/components/charts/plot";
import { count, onRamp, ramp, ticks, usd, usdShort } from "@/components/charts/scale";
import { useSprings } from "@/components/charts/use-springs";

type Measure = "sales" | "trips" | "basket";
const MEASURES: Record<Measure, { label: string; hour: string; day: string; text: (v: number) => string; axis: (v: number) => string }> = {
  sales: { label: "Sales", hour: "in an average week", day: "Sales on an average day", text: usd, axis: usdShort },
  trips: { label: "Shopping trips", hour: "trips in an average week", day: "Trips on an average day", text: (v) => (v >= 10 ? count(v) : v.toFixed(1)), axis: count },
  basket: { label: "Average basket", hour: "per basket", day: "Average basket", text: usd, axis: usdShort },
};
const LONG = { Mon: "Monday", Tue: "Tuesday", Wed: "Wednesday", Thu: "Thursday", Fri: "Friday", Sat: "Saturday", Sun: "Sunday" } as Record<string, string>;
export const hourText = (h: number) => (h === 0 ? "midnight" : h === 12 ? "noon" : `${h % 12} ${h < 12 ? "am" : "pm"}`);
const FEW = "Too few shoppers to show";

/** When people shop: the week as a 3D city or a flat heatmap, and the days and hours it adds up to. */
export function Clock({ clock, department, name }: { clock: EdaDoc["clock"]; department: string; name: string }) {
  const [measure, setMeasure] = useState<Measure>("sales");
  const [view, setView] = useState<"city" | "flat">("city");
  const [picked, setPicked] = useState<number | null>(null);
  const flat = useCallback(() => setView("flat"), []);
  const { weekdays } = clock;
  const part = clock.by_department[department]!;
  const m = MEASURES[measure];

  const { grid, days, hours } = useMemo(() => {
    const cell = (sales: number | null, trips: number | null) =>
      sales === null || trips === null ? null : measure === "sales" ? sales : measure === "trips" ? trips : trips ? sales / trips : null;
    const total = (cells: readonly (readonly [number, number])[]) => {
      // sums over whole days or hours, where the few withheld cells count as nothing
      const at = (k: 0 | 1) => cells.reduce((s, [r, h]) => s + ((k ? part.baskets : part.sales)[r]![h] ?? 0), 0);
      return cells.every(([r, h]) => part.sales[r]![h] === null) ? null : cell(at(0), at(1));
    };
    const share = (v: number | null, by: number) => (v === null || measure === "basket" ? v : v / by);
    return {
      grid: part.sales.map((row, r) => row.map((v, h) => cell(v, part.baskets[r]![h]!))),
      days: weekdays.map((_, r) => total(Array.from({ length: 24 }, (_, h) => [r, h] as const))),
      hours: Array.from({ length: 24 }, (_, h) => (picked === null ? share(total(weekdays.map((_, r) => [r, h] as const)), 7) : total([[picked, h]]))),
    };
  }, [measure, part, picked, weekdays]);
  const most = Math.max(...grid.flat().map((v) => v ?? 0)) || 1;
  const best = grid.flatMap((row, r) => row.map((v, h) => ({ v: v ?? -1, r, h }))).reduce((a, b) => (b.v > a.v ? b : a));
  const say = (r: number, h: number) => `${LONG[weekdays[r]!]} ${hourText(h)}`;
  const read = (c: Cell): Reading => {
    const v = grid[c.row]![c.col]!;
    return { value: v === null ? FEW : m.text(v), note: say(c.row, c.col) };
  };

  return (
    <Frame
      title={`When they shop: ${name.toLowerCase()}`}
      note={
        <>
          The top hour is <strong>{say(best.r, best.h)}</strong>: {m.text(best.v)} {m.hour}. Weekday names are inferred from the holidays, and the averages cover weeks {clock.weeks.join(" to ")}.
        </>
      }
      controls={
        <>
          <Choice label="Measure" value={measure} onChange={setMeasure} options={(Object.keys(MEASURES) as Measure[]).map((k) => ({ value: k, label: MEASURES[k].label }))} />
          <Choice label="View" value={view} onChange={setView} options={[{ value: "city", label: "3D city" }, { value: "flat", label: "Flat heatmap" }]} />
        </>
      }
      meaning="useful for staffing and for timing a message. No model uses the weekday or the hour."
      table={
        <DataTable
          caption={`${m.label} by weekday and hour, ${name}`}
          captionHidden
          dense
          rows={weekdays.map((d, r) => ({ d, r }))}
          rowKey={(r) => r.d}
          columns={[
            { key: "d", header: "Weekday", cell: (r) => LONG[r.d] },
            { key: "total", header: m.day, align: "right", className: "whitespace-nowrap", cell: (r) => (days[r.r] == null ? "–" : m.text(days[r.r]!)) },
            ...Array.from({ length: 24 }, (_, h) => ({ key: String(h), header: hourText(h), align: "right" as const, className: "whitespace-nowrap", cell: (r: { r: number }) => (grid[r.r]![h] == null ? "–" : m.text(grid[r.r]![h]!)) })),
          ]}
        />
      }
    >
      {view === "city" ? (
        <CityView
          grid={grid}
          weekdays={weekdays}
          row={picked}
          onFail={flat}
          read={read}
          label={`${m.label} for every hour of the week, as a small city of 168 towers. The tallest is ${say(best.r, best.h)}. The flat heatmap and the table hold the same values.`}
        />
      ) : (
        <FlatGrid grid={grid} most={most} weekdays={weekdays} row={picked} read={read} label={`${m.label} by weekday and hour. The highest is ${say(best.r, best.h)}.`} />
      )}
      <div className="grid gap-x-8 gap-y-6 @2xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <div className="min-w-0 space-y-2">
          <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <h4 className="text-lg font-bold">Pick a day</h4>
            {picked === null ? null : (
              <button type="button" className="key key-plain min-h-9 px-3 text-[0.9375rem]" onClick={() => setPicked(null)}>
                Every day
              </button>
            )}
          </div>
          <Bars
            label={`${m.day}, by weekday. Choosing a day filters the hours.`}
            values={days}
            names={weekdays}
            text={m.text}
            axis={m.axis}
            note={(i) => LONG[weekdays[i]!]!}
            chosen={picked}
            onPick={(i) => setPicked((now) => (now === i ? null : i))}
          />
        </div>
        <div className="min-w-0 space-y-2">
          <h4 className="flex min-h-11 items-center text-lg font-bold">{picked === null ? "An average day, hour by hour" : `${LONG[weekdays[picked]!]}, hour by hour`}</h4>
          <Bars
            label={`${m.label} by hour, ${picked === null ? "all days together" : LONG[weekdays[picked]!]}`}
            values={hours}
            names={Array.from({ length: 24 }, (_, h) => (h % 6 === 0 && h ? hourText(h) : ""))}
            text={m.text}
            axis={m.axis}
            note={(i) => `${picked === null ? "Average day" : LONG[weekdays[picked]!]}, ${hourText(i)}`}
          />
        </div>
      </div>
    </Frame>
  );
}

function Bars({ label, values, names, text, axis, note, chosen = null, onPick }: { label: string; values: (number | null)[]; names: readonly string[]; text: (v: number) => string; axis: (v: number) => string; note: (i: number) => string; chosen?: number | null; onPick?: (i: number) => void }) {
  const steps = ticks(Math.max(...values.map((v) => v ?? 0)) || 1, 3);
  const top = steps.at(-1)!;
  const drawn = useSprings(useMemo(() => values.map((v) => (v === null ? null : v / top)), [values, top]));
  return (
    <Plot
      label={label}
      height={210}
      n={values.length}
      yTicks={steps}
      yMax={top}
      yText={axis}
      xTicks={names.flatMap((t, i) => (t ? [{ i, text: t }] : []))}
      topOf={(i) => values[i] ?? null}
      read={(i) => ({ value: values[i] == null ? FEW : text(values[i]!), note: note(i) })}
      {...(onPick ? { onPick } : {})}
    >
      {({ inner, x, y, active }) => {
        const w = Math.min(onPick ? 40 : 24, (inner / values.length) * 0.76);
        return drawn.map((v, i) =>
          v === null ? null : (
            <Column key={i} x={x(i) - w / 2} w={w} from={y(0)} to={y(v * top)} fill={chosen === i ? "var(--accent-gold)" : "var(--target-a)"} opacity={active === i || chosen === i || (active === null && chosen === null) ? 1 : 0.4} />
          ),
        );
      }}
    </Plot>
  );
}

function CityView({ grid, weekdays, row, read, label, onFail }: { grid: (number | null)[][]; weekdays: readonly string[]; row: number | null; read: (c: Cell) => Reading; label: string; onFail: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const words = useRef<HTMLDivElement>(null);
  const city = useRef<City | null>(null);
  const latest = useRef({ grid, row });
  const [box, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<{ cell: Cell; x: number; y: number } | null>(null);
  const still = useReducedMotion();

  useEffect(() => {
    let cancelled = false;
    const el = canvas.current;
    if (!el) return;
    // the 3D code is fetched when the chart comes near the window
    const io = new IntersectionObserver(([e]) => {
      if (!e?.isIntersecting) return;
      io.disconnect();
      void import("./city")
        .then(async ({ City: Live, prepare }) => {
          await prepare();
          if (cancelled || !words.current) return;
          city.current = new Live(el, words.current, weekdays, { hover: (cell, at) => setHover(cell ? { cell, ...at } : null), lost: onFail }, still);
          city.current.setData(latest.current.grid);
          city.current.setFocus(latest.current.row, null);
        })
        .catch(() => cancelled || onFail()); // no 3D here: the flat heatmap shows the same grid
    }, { rootMargin: "300px" });
    io.observe(el);
    return () => {
      cancelled = true;
      io.disconnect();
      city.current?.dispose();
      city.current = null;
    };
  }, [onFail, still, weekdays]);
  useEffect(() => {
    latest.current = { grid, row };
    city.current?.setData(grid);
    city.current?.setFocus(row, null);
  }, [grid, row]);

  return (
    <div ref={box} className="relative rounded-2xl bg-surface-sunken">
      <canvas key={String(still)} ref={canvas} role="img" aria-label={label} className="block h-80 w-full cursor-grab touch-pan-y active:cursor-grabbing sm:h-[28rem]" />
      <div ref={words} aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden" />
      {hover ? <Bubble reading={read(hover.cell)} x={hover.x} y={hover.y} width={width} /> : null}
      <div className="absolute bottom-4 right-4 flex gap-2">
        <button type="button" className="key key-plain size-11" aria-label="Turn the city left" onClick={() => city.current?.turn(-0.45)}>
          <RotateCcw aria-hidden className="size-5" />
        </button>
        <button type="button" className="key key-plain size-11" aria-label="Turn the city right" onClick={() => city.current?.turn(0.45)}>
          <RotateCw aria-hidden className="size-5" />
        </button>
      </div>
      <p className="absolute left-5 top-4 max-w-[60%] text-[0.9375rem] font-medium">Drag to turn. Tap a tower.</p>
    </div>
  );
}

function FlatGrid({ grid, most, weekdays, row, read, label }: { grid: (number | null)[][]; most: number; weekdays: readonly string[]; row: number | null; read: (c: Cell) => Reading; label: string }) {
  const at = (i: number): Cell => ({ row: Math.floor(i / 24), col: i % 24 });
  const { active, props, notes } = useReader({
    n: 168,
    label,
    read: (i) => read(at(i)),
    // a finger keeps its first cell as the target while it slides, so look at what is really under it
    at: (e) => {
      const cell = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>("[data-cell]");
      return cell ? Number(cell.dataset.cell) : null;
    },
  });
  const r = active === null ? null : read(at(active));
  return (
    <div className="space-y-3">
      <div className="overflow-x-auto rounded-md pb-1">
        <div {...props} className="grid min-w-[46rem] grid-cols-[3rem_repeat(24,minmax(0,1fr))] gap-[3px] rounded-md">
          {grid.flatMap((cells, w) => [
            <span key={weekdays[w]} aria-hidden className="self-center font-semibold">{weekdays[w]}</span>,
            ...cells.map((v, h) => {
              const i = w * 24 + h;
              const on = active === i;
              return (
                <span
                  key={i}
                  aria-hidden
                  data-cell={i}
                  className="grid h-10 place-items-center rounded-md text-[0.6875rem] font-semibold tabular transition-[scale,opacity] duration-[var(--motion-base)] ease-[var(--ease-spring)]"
                  style={{ background: v === null ? "var(--surface-sunken)" : ramp(v / most), color: onRamp((v ?? 0) / most), opacity: row !== null && row !== w ? 0.25 : 1, scale: on ? 1.3 : 1, zIndex: on ? 1 : undefined, outline: on ? "3px solid var(--accent-gold)" : undefined }}
                >
                  {v === null ? "" : v >= 1000 ? `${(v / 1000).toFixed(1)}K` : Math.round(v)}
                </span>
              );
            }),
          ])}
          <span aria-hidden />
          {Array.from({ length: 24 }, (_, h) => (
            <span key={h} aria-hidden className="text-center text-[0.8125rem] text-muted-foreground">
              {h % 3 === 0 ? (h % 12 || 12) + (h < 12 ? "am" : "pm") : ""}
            </span>
          ))}
        </div>
      </div>
      <p aria-hidden className="min-h-6">
        {r ? (
          <>
            <strong>{r.value}</strong> {r.note}
          </>
        ) : (
          <span className="text-muted-foreground">Point at a cell or tap it to read it. Darker is more.</span>
        )}
      </p>
      {notes}
    </div>
  );
}

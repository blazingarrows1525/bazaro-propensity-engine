"use client";

/**
 * The charts that need Recharts. This module is large, so charts.tsx loads it only when a chart comes
 * near the viewport (F-03). Charts do not animate, never drop axis labels below 12px, and distinguish
 * series by line style and marker, not colour alone. Recharts' own keyboard layer is turned off because
 * every chart sits inside a ChartFrame whose "View data table" disclosure gives the exact values.
 */
import {
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  LabelList,
  Line,
  ReferenceDot,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type MouseHandlerDataParam,
} from "recharts";
import { useEffect, useRef, useState, useSyncExternalStore, type RefObject } from "react";
import { COLORS } from "@/lib/tokens";
import { DOTS, format, seriesColor, toneColor, type Fmt, type Reference, type Series, type Tone } from "./chart-format";

const hoverQuery = () => (typeof window.matchMedia === "function" ? window.matchMedia("(hover: none)") : null);
const noHover = () => hoverQuery()?.matches ?? false;
const onPointerChange = (cb: () => void) => {
  const m = hoverQuery();
  m?.addEventListener("change", cb);
  return () => m?.removeEventListener("change", cb);
};
/**
 * With a mouse a chart's tooltip follows hover. Touch screens have no hover: there a tap opens it
 * (V-04), and it closes again on a second tap of the same point, a tap outside the chart, a scroll of
 * the page or Escape (N-01) — Recharts' own click trigger only ever moves it, so it is controlled here.
 * `box` is the element around the chart (a tap inside it is not "outside"); pass `trigger`, `active`
 * and `onClick` through to the Tooltip and the chart.
 */
function useChartTooltip(box: RefObject<HTMLDivElement | null>) {
  const touch = useSyncExternalStore(onPointerChange, noHover, () => false);
  const [shown, setShown] = useState<number | string | null>(null);
  useEffect(() => {
    if (!touch || shown === null) return;
    const close = () => setShown(null);
    const outside = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) close();
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("pointerdown", outside, true);
    window.addEventListener("scroll", close, { passive: true });
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside, true);
      window.removeEventListener("scroll", close);
      document.removeEventListener("keydown", escape);
    };
  }, [touch, shown, box]);
  const onClick = (s: MouseHandlerDataParam | null) => {
    if (!touch) return;
    const i = s?.activeTooltipIndex ?? null;
    setShown((cur) => (i === null || cur === i ? null : i));
  };
  return { trigger: touch ? ("click" as const) : ("hover" as const), active: touch ? shown !== null : undefined, onClick };
}

const axis = { stroke: COLORS.grid, tick: { fill: COLORS.muted, fontSize: 12 }, tickLine: false, tickMargin: 8 } as const;
/** A level to compare with: thin and ink, so gold stays the cut-off's and dashes stay the simulation's. */
const reference = { stroke: COLORS.ink, strokeOpacity: 0.6, strokeWidth: 1 } as const;

/** A card-coloured outline behind a value, so a line it crosses never runs through the digits. */
const halo = { stroke: COLORS.surface, strokeWidth: 4, strokeLinejoin: "round", style: { paintOrder: "stroke" } } as const;

function TooltipBox({ title, rows }: { title: string; rows: [string, string][] }) {
  return (
    <div className="rounded-control border border-border-subtle bg-surface px-3 py-2 text-xs shadow-[var(--elevation-2)]">
      <p className="mb-1 font-medium text-foreground">{title}</p>
      {rows.map(([k, v]) => (
        <p key={k} className="tabular text-muted-foreground">
          {k}: <span className="text-foreground">{v}</span>
        </p>
      ))}
    </div>
  );
}

/** Columns with their values on top; where a card is too narrow for the labels, the tooltip and the data table carry them (V-01). */
export function ColumnPlot({
  data,
  xLabel,
  yLabel,
  yFormat,
  tone,
  referenceY,
  height,
}: {
  data: { x: string; y: number }[];
  xLabel: string;
  yLabel: string;
  yFormat: Fmt;
  tone: Tone;
  referenceY?: Reference;
  height: number;
}) {
  const box = useRef<HTMLDivElement>(null);
  const tip = useChartTooltip(box);
  return (
    <div ref={box} className="h-full @max-[28rem]:[&_.recharts-label-list]:hidden">
      <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 600, height }}>
        <BarChart data={data} margin={{ top: 16, right: 12, bottom: 28, left: 8 }} accessibilityLayer={false} onClick={tip.onClick}>
          <CartesianGrid stroke={COLORS.grid} vertical={false} />
          <XAxis dataKey="x" {...axis} label={{ value: xLabel, position: "insideBottom", offset: -18, fill: COLORS.muted, fontSize: 12 }} />
          <YAxis
            {...axis}
            width={60}
            tickFormatter={(v: number) => format(yFormat, v)}
            label={{ value: yLabel, angle: -90, position: "insideLeft", offset: 4, fill: COLORS.muted, fontSize: 12, style: { textAnchor: "middle" } }}
          />
          <Tooltip
            trigger={tip.trigger}
            active={tip.active}
            cursor={{ fill: COLORS.targetATint, opacity: 0.4 }}
            content={({ active, payload, label }) =>
              active && payload?.length ? <TooltipBox title={`${xLabel} ${label}`} rows={[[yLabel, format(yFormat, payload[0]?.value as number)]]} /> : null
            }
          />
          {referenceY ? <ReferenceLine y={referenceY.y} {...reference} /> : null}
          <Bar dataKey="y" fill={toneColor(tone)} isAnimationActive={false} radius={[2, 2, 0, 0]}>
            <LabelList dataKey="y" position="top" formatter={(v: unknown) => format(yFormat, v as number)} fontSize={12} fill={COLORS.ink} {...halo} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export interface LinePlotProps {
  series: Series[];
  xLabel: string;
  yLabel: string;
  xFormat: Fmt;
  yFormat: Fmt;
  xDomain?: [number, number];
  yDomain?: [number, number];
  xTicks?: number[];
  referenceY?: Reference;
  /** the planner's cut-off: the one gold mark */
  marker?: { x: number; y: number; label: string };
  height: number;
}

export function LinePlot({ series, xLabel, yLabel, xFormat, yFormat, xDomain, yDomain, xTicks, height, referenceY, marker }: LinePlotProps) {
  // one row per x, one column per series (Recharts' data shape)
  const xs = Array.from(new Set(series.flatMap((s) => s.points.map((p) => p.x)))).sort((a, b) => a - b);
  const rows = xs.map((x) => {
    const row: Record<string, number | null> = { x };
    for (const s of series) row[s.name] = s.points.find((p) => p.x === x)?.y ?? null;
    return row;
  });
  const box = useRef<HTMLDivElement>(null);
  const tip = useChartTooltip(box);
  return (
    <div ref={box} className="h-full">
      <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 600, height }}>
        <ComposedChart data={rows} margin={{ top: 12, right: 16, bottom: 28, left: 8 }} accessibilityLayer={false} onClick={tip.onClick}>
          <CartesianGrid stroke={COLORS.grid} />
          <XAxis
            dataKey="x"
            type="number"
            {...axis}
            domain={xDomain ?? ["dataMin", "dataMax"]}
            ticks={xTicks}
            tickFormatter={(v: number) => format(xFormat, v)}
            label={{ value: xLabel, position: "insideBottom", offset: -18, fill: COLORS.muted, fontSize: 12 }}
          />
          <YAxis
            {...axis}
            width={60}
            domain={yDomain ?? ["auto", "auto"]}
            tickFormatter={(v: number) => format(yFormat, v)}
            label={{ value: yLabel, angle: -90, position: "insideLeft", offset: 4, fill: COLORS.muted, fontSize: 12, style: { textAnchor: "middle" } }}
          />
          <Tooltip
            trigger={tip.trigger}
            active={tip.active}
            content={({ active, payload, label }) =>
              active && payload?.length ? (
                <TooltipBox
                  title={`${xLabel}: ${format(xFormat, label as number)}`}
                  rows={payload
                    .filter((p) => p.value !== null && p.value !== undefined)
                    .map((p) => [String(p.name), format(yFormat, p.value as number)])}
                />
              ) : null
            }
          />
          {referenceY ? (
            <ReferenceLine y={referenceY.y} {...reference} />
          ) : null}
          {series.map((s) => (
            <Line
              key={s.name}
              dataKey={s.name}
              name={s.name}
              type="linear"
              stroke={seriesColor(s.tone)}
              strokeWidth={2}
              strokeDasharray={s.dotted ? DOTS : undefined}
              strokeLinecap="round"
              dot={
                s.marker === "none"
                  ? false
                  : s.marker === "square"
                    ? (p: { cx?: number; cy?: number; index?: number }) =>
                        p.cx === undefined || p.cy === undefined ? (
                          <g key={`${s.name}-${p.index}`} />
                        ) : (
                          <rect key={`${s.name}-${p.index}`} x={p.cx - 3.5} y={p.cy - 3.5} width={7} height={7} fill={seriesColor(s.tone)} />
                        )
                    : { r: 3.5, fill: seriesColor(s.tone), strokeWidth: 0 }
              }
              activeDot={{ r: 4 }}
              connectNulls
              isAnimationActive={false}
            />
          ))}
          {marker ? (
            <ReferenceDot x={marker.x} y={marker.y} r={6} fill={COLORS.gold} stroke={COLORS.ink} strokeWidth={1.5}
              label={{ value: marker.label, position: "top", fill: COLORS.ink, fontSize: 12, ...halo }} />
          ) : null}
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

"use client";

/**
 * Recharts islands. Pages (Server Components) pass plain data and a format key; no functions cross
 * the server/client boundary. Charts do not animate (calm, no motion on every render), never drop
 * axis labels below 12px, and distinguish series by line style and marker, not colour alone.
 * Recharts' own keyboard layer is turned off because every chart sits inside a ChartFrame whose
 * "View data table" disclosure gives keyboard and screen-reader users the exact values.
 */
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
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
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode, type RefObject } from "react";
import { fmtCount, fmtDecimal, fmtPct, fmtRatio, fmtSigned } from "@/lib/format";
import { COLORS } from "@/lib/tokens";
import { fitLabel, measureText } from "./fit-label";

export type Fmt = "pct" | "pct0" | "ratio" | "count" | "decimal" | "decimal2" | "signed";

export function format(kind: Fmt, v: number | null | undefined): string {
  switch (kind) {
    case "pct":
      return fmtPct(v, 1);
    case "pct0":
      return fmtPct(v, 0);
    case "ratio":
      return fmtRatio(v, 2);
    case "count":
      return fmtCount(v);
    case "decimal2":
      return fmtDecimal(v, 2);
    case "signed":
      return fmtSigned(v, 3);
    default:
      return fmtDecimal(v, 3);
  }
}

/**
 * Mount the (relatively expensive) Recharts tree only when its reserved box is near the viewport.
 * The box has a fixed height from the start, so nothing shifts when the chart appears.
 */
function Deferred({ height, children }: { height: number; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [show, setShow] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || show) return;
    if (typeof IntersectionObserver === "undefined") {
      const id = window.setTimeout(() => setShow(true), 0);
      return () => window.clearTimeout(id);
    }
    const io = new IntersectionObserver(([e]) => {
      if (e?.isIntersecting) {
        setShow(true);
        io.disconnect();
      }
    }, { rootMargin: "300px" });
    io.observe(el);
    return () => io.disconnect();
  }, [show]);
  // Recharts draws some layers into <g> portal containers. React puts its focus listeners on every
  // portal container, and Chromium then treats those <g> elements as Tab stops (V-05) that a tap
  // focuses (V-04). They are not controls: keep them out of the Tab order as they appear.
  useEffect(() => {
    const el = ref.current;
    if (!el || !show) return;
    const untab = () => {
      for (const g of el.querySelectorAll('g[class^="recharts-zIndex-layer"]:not([tabindex])')) g.setAttribute("tabindex", "-1");
    };
    untab();
    const mo = new MutationObserver(untab);
    mo.observe(el, { childList: true, subtree: true });
    return () => mo.disconnect();
  }, [show]);
  return (
    <div ref={ref} style={{ height }} className="w-full">
      {show ? children : null}
    </div>
  );
}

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

export type Tone = "a" | "b" | "neutral" | "external";
const toneColor = (t: Tone) =>
  t === "a" ? COLORS.targetA : t === "b" ? COLORS.targetB : t === "external" ? COLORS.external : COLORS.muted;

const axis = { stroke: COLORS.grid, tick: { fill: COLORS.muted, fontSize: 12 }, tickLine: false } as const;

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

/* ------------------------------------------------------------------ vertical columns */
export function ColumnChart({
  data,
  xLabel,
  yLabel,
  yFormat,
  tone,
  reference,
  height = 260,
}: {
  data: { x: string; y: number }[];
  xLabel: string;
  yLabel: string;
  yFormat: Fmt;
  tone: Tone;
  reference?: { y: number; label: string };
  height?: number;
}) {
  const box = useRef<HTMLDivElement>(null);
  const tip = useChartTooltip(box);
  // V-01: the reference line is named in a key under the plot, not on it, where it ran into the value
  // labels of the shortest bars; and where a bar is too narrow for its value label (cards under about
  // 28rem), the labels give way to the tooltip and the data table instead of running together.
  return (
    <div className="@container">
      <div ref={box} className="@max-[28rem]:[&_.recharts-label-list]:hidden">
        <Deferred height={height}>
          <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 600, height }}>
            <BarChart data={data} margin={{ top: 16, right: 12, bottom: 28, left: 8 }} accessibilityLayer={false} onClick={tip.onClick}>
              <CartesianGrid stroke={COLORS.grid} vertical={false} />
              <XAxis dataKey="x" {...axis} label={{ value: xLabel, position: "insideBottom", offset: -18, fill: COLORS.muted, fontSize: 12 }} />
              <YAxis
                {...axis}
                width={56}
                tickFormatter={(v: number) => format(yFormat, v)}
                label={{ value: yLabel, angle: -90, position: "insideLeft", offset: 4, fill: COLORS.muted, fontSize: 12, style: { textAnchor: "middle" } }}
              />
              <Tooltip
                trigger={tip.trigger}
                active={tip.active}
                cursor={{ fill: COLORS.targetATint, opacity: 0.4 }}
                content={({ active, payload, label }) =>
                  active && payload?.length ? (
                    <TooltipBox title={`${xLabel} ${label}`} rows={[[yLabel, format(yFormat, payload[0]?.value as number)]]} />
                  ) : null
                }
              />
              {reference ? <ReferenceLine y={reference.y} stroke={COLORS.gold} strokeDasharray="5 4" /> : null}
              <Bar dataKey="y" fill={toneColor(tone)} isAnimationActive={false} radius={[2, 2, 0, 0]}>
                <LabelList dataKey="y" position="top" formatter={(v: unknown) => format(yFormat, v as number)} fontSize={12} fill={COLORS.ink} />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Deferred>
      </div>
      {reference ? (
        <p className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
          <svg aria-hidden width="20" height="4" className="shrink-0">
            <line x1="0" y1="2" x2="20" y2="2" stroke={COLORS.gold} strokeWidth="1.5" strokeDasharray="5 4" />
          </svg>
          {reference.label}
        </p>
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------------------ horizontal bars */
export function BarListChart({
  data,
  valueFormat,
  tone,
  valueLabel,
  highlight,
}: {
  data: { label: string; value: number }[];
  valueFormat: Fmt;
  tone: Tone;
  valueLabel: string;
  highlight?: string[];
}) {
  const height = Math.max(160, data.length * 30 + 40);
  const box = useRef<HTMLDivElement>(null);
  const tip = useChartTooltip(box);
  return (
    <div ref={box}>
      <Deferred height={height}>
        <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 600, height }}>
          <BarChart data={data} layout="vertical" margin={{ top: 4, right: 56, bottom: 4, left: 4 }} accessibilityLayer={false} onClick={tip.onClick}>
            <CartesianGrid stroke={COLORS.grid} horizontal={false} />
            <XAxis type="number" {...axis} tickFormatter={(v: number) => format(valueFormat, v)} />
            <YAxis
              type="category"
              dataKey="label"
              {...axis}
              width={168}
              interval={0}
              // V-02: fitted to the axis by measuring the text, so a long name loses its end, never its start
              tickFormatter={(v: string) => fitLabel(v, 156, (s) => measureText(s, 12))}
            />
            <Tooltip
              trigger={tip.trigger}
              active={tip.active}
              cursor={{ fill: COLORS.targetATint, opacity: 0.4 }}
              content={({ active, payload }) =>
                active && payload?.length ? (
                  <TooltipBox
                    title={String((payload[0]?.payload as { label: string }).label)}
                    rows={[[valueLabel, format(valueFormat, payload[0]?.value as number)]]}
                  />
                ) : null
              }
            />
            <Bar dataKey="value" isAnimationActive={false} radius={[0, 2, 2, 0]}>
              {data.map((d) => (
                <Cell key={d.label} fill={highlight && !highlight.includes(d.label) ? COLORS.baseline : toneColor(tone)} />
              ))}
              <LabelList dataKey="value" position="right" formatter={(v: unknown) => format(valueFormat, v as number)} fontSize={12} fill={COLORS.ink} />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </Deferred>
    </div>
  );
}

/* ------------------------------------------------------------------ lines */
export type Series = {
  name: string;
  tone: Tone | "baseline" | "gold";
  dashed?: boolean;
  marker?: "circle" | "square" | "none";
  points: { x: number; y: number | null }[];
};

const seriesColor = (t: Series["tone"]) => (t === "baseline" ? COLORS.baseline : t === "gold" ? COLORS.gold : toneColor(t));

export function LineChart({
  series,
  xLabel,
  yLabel,
  xFormat,
  yFormat,
  xDomain,
  yDomain,
  xTicks,
  height = 280,
  referenceY,
  marker,
}: {
  series: Series[];
  xLabel: string;
  yLabel: string;
  xFormat: Fmt;
  yFormat: Fmt;
  xDomain?: [number, number];
  yDomain?: [number, number];
  xTicks?: number[];
  height?: number;
  referenceY?: { y: number; label: string };
  marker?: { x: number; y: number; label: string };
}) {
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
    <div className="space-y-2">
      <div ref={box}>
        <Deferred height={height}>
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
                <ReferenceLine
                  y={referenceY.y}
                  stroke={COLORS.gold}
                  strokeDasharray="5 4"
                  label={{ value: referenceY.label, position: "insideTopRight", fill: COLORS.muted, fontSize: 12 }}
                />
              ) : null}
              {series.map((s) => (
                <Line
                  key={s.name}
                  dataKey={s.name}
                  name={s.name}
                  type="linear"
                  stroke={seriesColor(s.tone)}
                  strokeWidth={2}
                  strokeDasharray={s.dashed ? "6 4" : undefined}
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
                  label={{ value: marker.label, position: "top", fill: COLORS.ink, fontSize: 12 }} />
              ) : null}
            </ComposedChart>
          </ResponsiveContainer>
        </Deferred>
      </div>
      <SeriesLegend series={series} />
    </div>
  );
}

/** Legend as real text: colour swatch plus line style, so series are distinguishable without colour. */
export function SeriesLegend({ series }: { series: Pick<Series, "name" | "tone" | "dashed">[] }) {
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground">
      {series.map((s) => (
        <li key={s.name} className="inline-flex items-center gap-2">
          <svg width="28" height="8" aria-hidden>
            <line x1="0" y1="4" x2="28" y2="4" stroke={seriesColor(s.tone)} strokeWidth="2.5" strokeDasharray={s.dashed ? "6 4" : undefined} />
          </svg>
          {s.name}
          {s.dashed ? " (dashed)" : ""}
        </li>
      ))}
    </ul>
  );
}

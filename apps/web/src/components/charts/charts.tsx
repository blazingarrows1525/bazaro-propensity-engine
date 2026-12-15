"use client";

/**
 * The interactive charts as pages use them. Pages (Server Components) pass plain data and a format key;
 * no functions cross the server/client boundary. This file stays light: each chart reserves its box,
 * shows its key as real text, and loads Recharts (plots.tsx) only when the box comes near the viewport,
 * so a page's first load does not pay for charts nobody has scrolled to yet (F-03).
 */
import dynamic from "next/dynamic";
import { COLORS } from "@/lib/tokens";
import { DOTS, seriesColor, type Fmt, type Reference, type Series, type Tone } from "./chart-format";
import { ChartGhost, ChartSlot } from "./chart-slot";
import type { LinePlotProps } from "./plots";

const ColumnPlot = dynamic(() => import("./plots").then((m) => m.ColumnPlot), { ssr: false, loading: ChartGhost });
const LinePlot = dynamic(() => import("./plots").then((m) => m.LinePlot), { ssr: false, loading: ChartGhost });

export function ColumnChart({
  reference,
  height = 260,
  ...plot
}: {
  data: { x: string; y: number }[];
  xLabel: string;
  yLabel: string;
  yFormat: Fmt;
  tone: Tone;
  reference?: Reference;
  height?: number;
}) {
  return (
    <div className="@container space-y-2">
      <ChartSlot height={height}>
        <ColumnPlot {...plot} referenceY={reference} height={height} />
      </ChartSlot>
      {reference ? <ChartKey series={[]} reference={reference} /> : null}
    </div>
  );
}

export function LineChart({ height = 280, ...plot }: Omit<LinePlotProps, "height"> & { height?: number }) {
  return (
    <div className="space-y-2">
      <ChartSlot height={height}>
        <LinePlot {...plot} height={height} />
      </ChartSlot>
      <ChartKey series={plot.series} reference={plot.referenceY} />
    </div>
  );
}

/**
 * The key as real text under the plot: colour plus line style, so series are told apart without colour,
 * and the reference level by name, so no label ever sits on a curve (V-19).
 */
export function ChartKey({ series, reference }: { series: Pick<Series, "name" | "tone" | "dotted">[]; reference?: Reference }) {
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground">
      {series.map((s) => (
        <li key={s.name} className="inline-flex items-center gap-2">
          <svg width="28" height="8" aria-hidden className="shrink-0">
            <line x1="2" y1="4" x2="26" y2="4" stroke={seriesColor(s.tone)} strokeWidth="2.5" strokeLinecap="round" strokeDasharray={s.dotted ? DOTS : undefined} />
          </svg>
          {s.name}
          {s.dotted ? " (dotted)" : ""}
        </li>
      ))}
      {reference ? (
        <li className="inline-flex items-center gap-2">
          <svg width="28" height="8" aria-hidden className="shrink-0">
            <line x1="2" y1="4" x2="26" y2="4" stroke={COLORS.ink} strokeOpacity="0.6" strokeWidth="1" />
          </svg>
          {reference.label}
        </li>
      ) : null}
    </ul>
  );
}

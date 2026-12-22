"use client";

/**
 * The charts of the model pages. Pages (Server Components) pass plain data and a format key; no functions cross
 * the server/client boundary. They are drawn on the server, so they are there without JavaScript, and the pointer,
 * a tap or the arrow keys read every value (plot.tsx).
 */
import { COLORS } from "@/lib/tokens";
import { DOTS, format, seriesColor, toneColor, type Fmt, type Reference, type Series, type Tone } from "./chart-format";
import { Column, Plot } from "./plot";
import { ticks } from "./scale";

/** Simulated values are hatched or dashed, everywhere on this site; nothing real is. */
const DASHES = "10 6";
const Hatch = () => (
  <defs>
    <pattern id="simulated" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
      <rect width="8" height="8" fill={COLORS.targetBTint} />
      <rect width="4" height="8" fill={COLORS.targetB} />
    </pattern>
  </defs>
);

const Level = ({ y, to }: { y: number; to: number }) => <line x2={to} y1={y} y2={y} stroke={COLORS.ink} strokeWidth={1.5} strokeOpacity={0.75} />;

/** Columns with their values on top; where they are too narrow for the labels, the pointer and the data table carry them (V-01). */
export function ColumnChart({
  data,
  xLabel,
  yLabel,
  yFormat,
  tone,
  reference,
  height = 300,
}: {
  data: { x: string; y: number }[];
  xLabel: string;
  yLabel: string;
  yFormat: Fmt;
  tone: Tone;
  reference?: Reference;
  height?: number;
}) {
  const steps = ticks(Math.max(...data.map((d) => d.y), reference?.y ?? 0));
  return (
    <div className="space-y-2">
      <Plot
        label={`${yLabel} by ${xLabel}`}
        height={height}
        n={data.length}
        yTicks={steps}
        yMax={steps.at(-1)!}
        yText={(v) => format(yFormat, v)}
        yTitle={yLabel}
        xTitle={xLabel}
        xTicks={data.map((d, i) => ({ i, text: d.x }))}
        topOf={(i) => data[i]!.y}
        read={(i) => ({ value: format(yFormat, data[i]!.y), note: `${xLabel.replace(/ \(.*/, "")} ${data[i]!.x}` })}
      >
        {({ inner, x, y, active }) => {
          const per = inner / data.length;
          const w = Math.min(64, per * 0.76);
          return (
            <>
              {tone === "b" ? <Hatch /> : null}
              {data.map((d, i) => (
                <Column key={d.x} x={x(i) - w / 2} w={w} from={y(0)} to={y(d.y)} fill={tone === "b" ? "url(#simulated)" : toneColor(tone)} opacity={active === null || active === i ? 1 : 0.4} />
              ))}
              {reference ? <Level y={y(reference.y)} to={inner} /> : null}
              {per > 42
                ? data.map((d, i) => (
                    <text key={d.x} x={x(i)} y={y(d.y) - 7} textAnchor="middle" className="fill-foreground text-[13px] font-semibold tabular" stroke={COLORS.surface} strokeWidth={4} paintOrder="stroke">
                      {format(yFormat, d.y)}
                    </text>
                  ))
                : null}
            </>
          );
        }}
      </Plot>
      {reference ? <ChartKey series={[]} reference={reference} /> : null}
    </div>
  );
}

export function LineChart({
  series,
  xLabel,
  yLabel,
  xFormat,
  yFormat,
  xDomain,
  yDomain,
  xTicks,
  referenceY,
  marker,
  onPick,
  height = 320,
}: {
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
  /** choose the value of x nearest to the pointer */
  onPick?: (x: number) => void;
  height?: number;
}) {
  // every x that some line has a point at is a place the cursor stops
  const xs = [...new Set(series.flatMap((s) => s.points.map((p) => p.x)))].sort((a, b) => a - b);
  const domain = xDomain ?? ([xs[0]!, xs.at(-1)!] as const);
  const [low, high] = yDomain ?? [0, Math.max(...series.flatMap((s) => s.points.map((p) => p.y ?? 0)))];
  const steps = ticks(high, 4, low);
  const at = (s: Series, x: number) => s.points.find((p) => p.x === x)?.y ?? null;
  const known = (x: number) => series.flatMap((s) => (at(s, x) === null ? [] : [{ name: s.name, y: at(s, x)! }]));
  return (
    <div className="space-y-2">
      <Plot
        label={`${yLabel} by ${xLabel}: ${series.map((s) => s.name).join(", ")}`}
        height={height}
        n={xs.length}
        at={{ values: xs, domain }}
        yTicks={steps}
        yMin={low}
        yMax={steps.at(-1)!}
        yText={(v) => format(yFormat, v)}
        yTitle={yLabel}
        xTitle={xLabel}
        xTicks={(xTicks ?? ticks(domain[1], 5, domain[0]).filter((t) => t >= domain[0] && t <= domain[1])).map((t) => ({ i: t, text: format(xFormat, t) }))}
        topOf={(i) => known(xs[i]!)[0]?.y ?? null}
        read={(i) => {
          const [first, ...rest] = known(xs[i]!);
          if (!first) return null;
          return { value: format(yFormat, first.y), note: `${first.name}, at ${format(xFormat, xs[i]!)}`, ...(rest.length ? { more: rest.map((r) => `${r.name}: ${format(yFormat, r.y)}`).join(", ") } : {}) };
        }}
        {...(onPick ? { onPick: (i: number) => onPick(xs[i]!) } : {})}
      >
        {({ inner, across, y, active }) => (
          <>
            {referenceY ? <Level y={y(referenceY.y)} to={inner} /> : null}
            {[...series].reverse().map((s) => {
              const points = s.points.filter((p): p is { x: number; y: number } => p.y !== null);
              const color = seriesColor(s.tone);
              return (
                <g key={s.name}>
                  <path
                    d={points.map((p, i) => `${i ? "L" : "M"}${across(p.x).toFixed(1)} ${y(p.y).toFixed(1)}`).join("")}
                    fill="none"
                    stroke={color}
                    strokeWidth={2.5}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeDasharray={s.dotted ? DOTS : s.tone === "b" ? DASHES : undefined}
                  />
                  {s.marker === "none"
                    ? null
                    : points.map((p) =>
                        s.marker === "square" ? (
                          <rect key={p.x} x={across(p.x) - 4} y={y(p.y) - 4} width={8} height={8} fill={color} stroke={COLORS.surface} strokeWidth={1.5} />
                        ) : (
                          <circle key={p.x} cx={across(p.x)} cy={y(p.y)} r={4.5} fill={color} stroke={COLORS.surface} strokeWidth={1.5} />
                        ),
                      )}
                </g>
              );
            })}
            {active !== null
              ? series.map((s) => {
                  const v = at(s, xs[active]!);
                  return v === null ? null : <circle key={s.name} cx={across(xs[active]!)} cy={y(v)} r={6.5} fill={seriesColor(s.tone)} stroke={COLORS.surface} strokeWidth={2.5} />;
                })
              : null}
            {marker ? (
              <g transform={`translate(${across(marker.x)} ${y(marker.y)})`}>
                <circle r={9} fill={COLORS.gold} stroke={COLORS.ink} strokeWidth={2.5} />
                <text y={-16} textAnchor="middle" className="fill-foreground text-[14px] font-bold" stroke={COLORS.surface} strokeWidth={4} paintOrder="stroke">
                  {marker.label}
                </text>
              </g>
            ) : null}
          </>
        )}
      </Plot>
      <ChartKey series={series} reference={referenceY} />
    </div>
  );
}

/**
 * The key as real text under the plot: colour plus line style, so series are told apart without colour,
 * and the reference level by name, so no label ever sits on a curve (V-19).
 */
export function ChartKey({ series, reference }: { series: Pick<Series, "name" | "tone" | "dotted">[]; reference?: Reference }) {
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-1 text-[0.9375rem]">
      {series.map((s) => (
        <li key={s.name} className="inline-flex items-center gap-2">
          <svg width="30" height="8" aria-hidden className="shrink-0">
            <line x1="2" y1="4" x2="28" y2="4" stroke={seriesColor(s.tone)} strokeWidth="3" strokeLinecap="round" strokeDasharray={s.dotted ? DOTS : s.tone === "b" ? "7 5" : undefined} />
          </svg>
          {s.name}
          {s.dotted ? " (dotted)" : ""}
        </li>
      ))}
      {reference ? (
        <li className="inline-flex items-center gap-2">
          <svg width="30" height="8" aria-hidden className="shrink-0">
            <line x1="2" y1="4" x2="28" y2="4" stroke={COLORS.ink} strokeOpacity="0.75" strokeWidth="1.5" />
          </svg>
          {reference.label}
        </li>
      ) : null}
    </ul>
  );
}

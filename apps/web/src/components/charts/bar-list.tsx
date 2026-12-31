import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";
import { format, toneColor, type Fmt, type Tone } from "./chart-format";

/**
 * Horizontal bars as server-rendered HTML. Every name is shown whole and every value is printed, so
 * there is nothing to cut off (V-02, N-03), no axis to step unevenly (V-20) and no chart code to
 * download (F-03). Lengths are shares of the largest value. The exact values are also in the
 * ChartFrame's data table.
 */
export function BarList({
  data,
  valueFormat,
  tone,
  code = true,
}: {
  data: { label: string; value: number }[];
  valueFormat: Fmt;
  tone: Tone;
  /** names are identifiers (features), set in the code face */
  code?: boolean;
}) {
  const max = Math.max(...data.map((d) => d.value), 0) || 1;
  // the longest value still fits beside the longest bar
  const room = `${Math.max(4, Math.max(0, ...data.map((d) => format(valueFormat, d.value).length)) * 0.6 + 0.6).toFixed(1)}rem`;
  return (
    <div className="@container">
      <ul data-bar-list className="space-y-px" style={{ "--room": room } as CSSProperties}>
        {data.map((d) => (
          <li
            key={d.label}
            className="grid items-center gap-x-4 gap-y-1 rounded-control px-1.5 py-1.5 transition-colors duration-[var(--motion-fast)] hover:bg-surface-sunken @min-[32rem]:grid-cols-[minmax(0,15rem)_minmax(0,1fr)] @min-[32rem]:py-1"
          >
            <span data-bar-label className={cn("min-w-0 text-foreground [overflow-wrap:anywhere]", code ? "font-mono text-[0.875rem]" : "")}>
              {d.label}
            </span>
            <span className="flex min-w-0 items-center gap-2 border-l border-border-control">
              <span
                aria-hidden
                data-bar
                className={cn("h-5 w-[calc((100%-var(--room))*var(--share))] shrink-0 rounded-r-md transition-[width] duration-[var(--motion-spring)] ease-[var(--ease-spring-soft)]", tone === "b" && "hatched")}
                style={{ "--share": (Math.max(0, d.value) / max).toFixed(4), ...(tone === "b" ? {} : { background: toneColor(tone) }) } as CSSProperties}
              />
              <span className="text-[0.9375rem] font-bold tabular">{format(valueFormat, d.value)}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

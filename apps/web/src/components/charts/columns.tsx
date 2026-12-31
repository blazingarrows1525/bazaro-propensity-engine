import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";

export type Column = {
  name: string;
  value: number;
  /** the value in words, over the column */ text: string;
  /** a second line under the name */ under?: string;
  /** the one the title talks about */ main?: boolean;
  /** a loss */ bad?: boolean;
};

/**
 * Plain columns, drawn on the server: every value is printed on its column, so there is nothing to point at, tap or
 * read off an axis. Values may be below zero. Simulated data is hatched.
 */
export function Columns({ label, data, synthetic = false, tall = false }: { label: string; data: readonly Column[]; synthetic?: boolean; tall?: boolean }) {
  const top = Math.max(0, ...data.map((d) => d.value));
  const low = Math.min(0, ...data.map((d) => d.value));
  const span = top - low || 1;
  const part = (v: number) => `${((Math.abs(v) / span) * 100).toFixed(2)}%`;
  const [some, many] = [data.length > 4, data.length > 7]; // narrower columns, smaller words on a phone
  return (
    <div role="img" aria-label={`${label}: ${data.map((d) => `${d.name} ${d.text}`).join(", ")}.`} className={cn("grid overflow-x-clip", many ? "gap-x-1 sm:gap-x-2.5" : "gap-x-2.5 sm:gap-x-5")} style={{ gridTemplateColumns: `repeat(${data.length}, minmax(0, 1fr))` } as CSSProperties}>
      {data.map((d) => (
        <div key={d.name} className="flex min-w-0 flex-col">
          {/* room for the value of the tallest column, and of the deepest one */}
          <div className={cn("relative mt-8", tall ? "h-64 sm:h-72" : "h-52 sm:h-60", low < 0 && "mb-8")}>
            <div
              data-column
              className={cn("absolute inset-x-0 mx-auto max-w-28", d.value < 0 ? "rounded-b-lg" : "rounded-t-lg", synthetic ? (d.main ? "hatched" : "border-2 border-dashed border-target-b bg-target-b-tint") : d.bad ? "bg-danger" : d.main ? "bg-gold" : "bg-target-a")}
              style={d.value < 0 ? { top: part(top), height: part(d.value) } : { bottom: part(low), height: part(d.value) }}
            />
            {low < 0 ? <span className="absolute -inset-x-1.5 h-0.5 bg-foreground/70 sm:-inset-x-2.5" style={{ top: part(top) }} /> : null}
            <span className={cn("absolute inset-x-0 whitespace-nowrap text-center font-extrabold leading-7 tabular", many ? "text-[0.75rem] sm:text-base" : some ? "text-[0.8125rem] sm:text-xl" : "text-lg sm:text-xl")} style={d.value < 0 ? { top: `calc(${part(top)} + ${part(d.value)})` } : { bottom: `calc(${part(low)} + ${part(d.value)})` }}>
              {d.text}
            </span>
          </div>
          <span className={cn("border-t-2 border-foreground/70 pt-2 text-center font-semibold leading-tight", many ? "text-[0.6875rem] sm:text-base" : some ? "text-[0.8125rem] sm:text-base" : "text-[0.9375rem] sm:text-base", low < 0 && "border-t-0")}>{d.name}</span>
          {d.under ? <span className="mt-0.5 text-center text-[0.875rem] leading-tight text-muted-foreground">{d.under}</span> : null}
        </div>
      ))}
    </div>
  );
}

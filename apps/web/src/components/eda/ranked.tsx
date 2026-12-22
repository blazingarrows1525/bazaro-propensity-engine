"use client";

import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/utils";

export type Row = { key: string; name: string; value: number | null; /** the same measure for comparison, drawn as an ink tick */ beside?: number | null };

/**
 * Named bars in order of size. When the measure changes the rows slide to their new places and the bars spring
 * to their new lengths. Every value is printed, so nothing depends on hovering.
 */
export function Ranked({ rows, max, text, order = false, narrow = "no data" }: { rows: readonly Row[]; max: number; text: (v: number) => ReactNode; order?: boolean; /** said in place of a withheld value */ narrow?: string }) {
  const place = new Map([...rows].sort((a, b) => (order ? (b.value ?? -1) - (a.value ?? -1) : 0)).map((r, i) => [r.key, i]));
  return (
    <div className="@container">
      <ul className="ranked" style={{ "--rows": rows.length, "--names": `${Math.min(21, Math.max(9, 0.52 * Math.max(...rows.map((r) => r.name.length)))).toFixed(1)}rem` } as CSSProperties}>
        {rows.map((r) => (
          <li key={r.key} style={{ "--place": place.get(r.key) } as CSSProperties}>
            <span className="min-w-0 truncate font-medium [grid-area:name]">{r.name}</span>
            <span className={cn("whitespace-nowrap text-right tabular [grid-area:value]", r.value === null ? "text-muted-foreground" : "font-bold")}>{r.value === null ? narrow : text(r.value)}</span>
            <span aria-hidden className="ranked-track [grid-area:bar]">
              <span className="ranked-bar" style={{ width: `${((r.value ?? 0) / max) * 100}%` }} />
              {r.beside == null ? null : <span className="ranked-beside" style={{ left: `${(r.beside / max) * 100}%` }} />}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

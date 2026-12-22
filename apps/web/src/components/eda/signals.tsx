"use client";

import { useState } from "react";
import { DataTable } from "@/components/tables/data-table";
import type { EdaDoc } from "@/lib/schemas/export";
import { cn } from "@/lib/utils";
import { Frame } from "./frame";
import { Ranked } from "./ranked";
import { count, onRamp, pct, ramp } from "@/components/charts/scale";

const LAST = { never: "never bought its own brand", "91+": "last bought its own brand over 90 days ago", "31-90": "last bought its own brand 31 to 90 days ago", "1-30": "bought its own brand in the last 30 days" } as Record<string, string>;
const ROW_NAMES = { never: "Never", "91+": "Over 90 days ago", "31-90": "31 to 90 days ago", "1-30": "Last 30 days" } as Record<string, string>;
const STRENGTH = { "0-10": "under 10%", "10-25": "10 to 25%", "25-50": "25 to 50%", "50+": "over half" } as Record<string, string>;

/** The strongest single signal: how recently the household last bought the category's own brand. */
export function HistoryBands({ history, training }: { history: EdaDoc["history"]; training: EdaDoc["training"] }) {
  return (
    <Frame
      title="The more recent the last purchase, the likelier the next"
      note={
        <>
          The rate climbs from 1% for households that never bought the category to <strong>57%</strong> for those that bought its own brand in the last week. The average is {pct(training.base_rate, 1)}, over {count(training.rows)} training offers.
        </>
      }
      meaning="recency features are among the model's strongest."
      table={
        <DataTable
          caption="Own-brand purchase rate by when the household last bought it"
          captionHidden
          dense
          rows={[...history]}
          rowKey={(h) => h.key}
          columns={[
            { key: "n", header: "Last own-brand purchase", cell: (h) => h.name },
            { key: "r", header: "Bought within 30 days", align: "right", cell: (h) => pct(h.rate, 1) },
            { key: "o", header: "Offers", align: "right", cell: (h) => count(h.n) },
          ]}
        />
      }
    >
      <Ranked rows={history.map((h) => ({ key: h.key, name: h.name, value: h.rate, beside: training.base_rate }))} max={0.6} text={(v) => pct(v, v < 0.1 ? 1 : 0)} />
      <p className="text-muted-foreground">The dark tick is the average, {pct(training.base_rate, 1)}.</p>
    </Frame>
  );
}

/** Habit and category together. Each tile can be pressed to read what it says in a sentence. */
export function HabitGrid({ grid, base }: { grid: EdaDoc["habit_grid"]; base: number }) {
  const [at, setAt] = useState({ r: 3, c: 3 });
  const rate = grid.rate[at.r]![at.c]!;
  const most = Math.max(...grid.rate.flat());
  return (
    <Frame
      title="Habit first, then the category"
      note={
        <>
          Press a tile. A household that <strong>{LAST[grid.rows[at.r]!]}</strong>, offered a category where own brand makes <strong>{STRENGTH[grid.columns[at.c]!]}</strong> of sales, bought it within 30 days <strong>{pct(rate, 1)}</strong> of the time: {(rate / base).toFixed(1)} times the average, over {count(grid.n[at.r]![at.c]!)} offers.
        </>
      }
      meaning="habit is the stronger signal and the category adds to it, so the model uses both."
      table={
        <DataTable
          caption="Own-brand purchase rate by habit and category"
          captionHidden
          dense
          rows={grid.rows.map((r, i) => ({ r, i }))}
          rowKey={(r) => r.r}
          columns={[
            { key: "r", header: "Last own-brand purchase", cell: (r) => ROW_NAMES[r.r] },
            ...grid.columns.map((c, k) => ({ key: c, header: `Own brand ${STRENGTH[c]} of category sales`, align: "right" as const, cell: (r: { i: number }) => `${pct(grid.rate[r.i]![k]!, 1)} (${count(grid.n[r.i]![k]!)})` })),
          ]}
        />
      }
    >
      <div className="grid grid-cols-[4.4rem_repeat(4,minmax(0,1fr))] items-center gap-x-2 gap-y-3 max-sm:text-[0.9375rem] sm:grid-cols-[10rem_repeat(4,minmax(0,1fr))] sm:gap-x-3">
        <span />
        <span className="col-span-4 text-center font-semibold leading-tight">Own brand&apos;s share of the category&apos;s sales</span>
        <span className="self-end pb-1 font-semibold leading-tight">Last bought own brand</span>
        {grid.columns.map((c) => (
          <span key={c} className="self-end pb-1 text-center leading-tight">
            {STRENGTH[c]}
          </span>
        ))}
        {grid.rows.map((name, r) => [
          <span key={name} className="leading-tight">
            {ROW_NAMES[name]}
          </span>,
          ...grid.columns.map((c, k) => {
            const v = grid.rate[r]![k]!;
            const on = at.r === r && at.c === k;
            return (
              <button
                key={c}
                type="button"
                aria-pressed={on}
                aria-label={`${ROW_NAMES[name]}, own brand ${STRENGTH[c]} of category sales: ${pct(v, v < 0.1 ? 1 : 0)}`}
                onClick={() => setAt({ r, c: k })}
                className={cn("tile h-16 whitespace-nowrap text-base font-extrabold tabular max-sm:[font-stretch:92%] sm:h-20 sm:text-2xl", on && "tile-on")}
                style={{ "--tile": ramp(v / most), color: onRamp(v / most) } as React.CSSProperties}
              >
                {pct(v, v < 0.1 ? 1 : 0)}
              </button>
            );
          }),
        ])}
      </div>
    </Frame>
  );
}

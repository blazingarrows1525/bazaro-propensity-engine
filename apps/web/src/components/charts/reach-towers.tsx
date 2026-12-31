"use client";

import { useMemo } from "react";
import { pct } from "./scale";
import { TowerChart } from "./tower-chart";
import type { TowerData } from "./towers";

const [GOLD, BLUE, GREY] = ["#ffb61e", "#1a5fd0", "#aab4d2"];
const ROWS = ["At random", "Our list"] as const;

/** Purchases reached by our list and by a random list of the same length, side by side in 3D or as a small table. */
export function ReachTowers({ steps }: { steps: readonly { share: number; list: number; random: number }[] }) {
  const names = steps.map((s) => `Send ${s.share}%`);
  const data = useMemo<TowerData>(() => {
    const values = [steps.map((s) => s.list), steps.map((s) => s.random)];
    return { values, top: 1, marks: values.map((r) => r.map((v) => pct(v))), colors: [steps.map((s) => (s.share === 20 ? GOLD : BLUE)), steps.map(() => GREY)] };
  }, [steps]);
  const rows = [ROWS[1], ROWS[0]];
  const label = `Purchases reached. ${steps.map((s) => `Send ${s.share}%: our list ${pct(s.list)}, at random ${pct(s.random)}`).join(". ")}.`;
  return (
    <TowerChart
      low
      ground="salmon"
      label={label}
      rows={rows}
      cols={names}
      data={data}
      text={(v) => pct(v)}
      read={({ row, col }) => ({ value: `${pct(data.values[row]![col]!)} of purchases reached`, note: `${rows[row]}, ${names[col]!.toLowerCase()} of the offers` })}
      flat={
        <div className="space-y-5">
          {steps.map((s) => (
            <div key={s.share} className="grid gap-x-5 gap-y-1 sm:grid-cols-[7rem_minmax(0,1fr)] sm:items-center">
              <p className="font-bold">Send {s.share}%</p>
              <div className="space-y-1.5">
                {([[ROWS[1], s.list, s.share === 20 ? "bg-gold" : "bg-target-a"], [ROWS[0], s.random, "bg-baseline"]] as const).map(([name, v, color]) => (
                  <p key={name} className="flex items-center gap-3">
                    <span className="w-24 shrink-0 text-[0.9375rem]">{name}</span>
                    <span aria-hidden className={`h-6 rounded-r-md ${color}`} style={{ width: `calc((100% - 10rem) * ${v})` }} />
                    <span className="font-bold tabular">{pct(v)}</span>
                  </p>
                ))}
              </div>
            </div>
          ))}
        </div>
      }
    />
  );
}

"use client";

import { useMemo } from "react";
import { count, pct } from "@/components/charts/scale";
import { TowerChart } from "@/components/charts/tower-chart";
import { DataTable } from "@/components/tables/data-table";
import { Concentration } from "./shoppers";
import { Topic } from "./topic";
import type { View } from "./view";

const NTH = ["Biggest", "2nd", "3rd", "4th", "5th", "6th", "7th", "8th", "9th", "Smallest"] as const;

/** Households in ten equal groups by what they spent: the share of sales each brings in. */
export function Value({ view }: { view: View }) {
  const { concentration: curve, totals } = view;
  const shares = useMemo(() => NTH.map((_, i) => curve[(i + 1) * 10]! - curve[i * 10]!), [curve]);
  const data = useMemo(() => ({ values: [shares], marks: [shares.map((v) => pct(v, v < 0.01 ? 1 : 0))] }), [shares]);
  const sales = view.all ? "sales" : `${view.low} sales`;
  const half = 1 - curve[50]!;
  return (
    <Topic
      id="value"
      title={`The biggest tenth of households bring in ${pct(shares[0]!)} of ${sales}`}
      text={
        <>
          Each tower is a tenth of the households, about {count(totals.households / 10)} of them, from the biggest spenders to the smallest. The smaller half together bring in <strong>{pct(half)}</strong>.
        </>
      }
      why="what a household spends is one of its inputs. Losing one household from the first tower costs far more than one from the last."
      table={
        <DataTable
          caption={`Share of ${sales} by tenth of households`}
          captionHidden
          dense
          rows={shares.map((v, i) => ({ v, i }))}
          rowKey={(r) => String(r.i)}
          columns={[
            { key: "t", header: "Tenth of households, by spend", cell: (r) => NTH[r.i]! },
            { key: "s", header: `Share of ${sales}`, align: "right", cell: (r) => pct(r.v, 1) },
            { key: "c", header: "Together with those above", align: "right", cell: (r) => pct(curve[(r.i + 1) * 10]!, 1) },
          ]}
        />
      }
      moreLabel="Ask for any share of households"
      more={
        <div className="wide min-w-0">
          <Concentration curve={curve} households={totals.households} />
        </div>
      }
    >
      <TowerChart
        low
        ground="salmon"
        label={`Share of ${sales} by tenth of households, biggest spenders first: ${shares.map((v) => pct(v, 1)).join(", ")}.`}
        rows={[""]}
        cols={NTH}
        colsTitle="Tenths of the households, by what they spent"
        data={data}
        read={(t) => ({ value: `${pct(shares[t.col]!, 1)} of ${sales}`, note: `${NTH[t.col]!} tenth, about ${count(totals.households / 10)} households` })}
        text={(v) => pct(v, v < 0.01 ? 1 : 0)}
      />
    </Topic>
  );
}

"use client";

import { useMemo, useState } from "react";
import type { Reading } from "@/components/charts/plot";
import { count, pct, usd } from "@/components/charts/scale";
import { TowerChart } from "@/components/charts/tower-chart";
import type { Tower } from "@/components/charts/towers";
import { DataTable } from "@/components/tables/data-table";
import { Choice } from "@/components/ui/choice";
import { Concentration, Spread } from "./shoppers";
import { Topic } from "./topic";
import type { View } from "./view";

type Measure = "sales_share" | "exposed_share" | "redeemed_share" | "own_brand_share";
const LABELS: Record<Measure, string> = { sales_share: "Share of sales", exposed_share: "Got a campaign", redeemed_share: "Used a coupon", own_brand_share: "Own brand" };
const WHO = { often_big: "frequent shoppers with big baskets", often_small: "frequent shoppers with small baskets", rare_big: "rare shoppers with big baskets", rare_small: "rare shoppers with small baskets" };
const FRONT = [4, 3, 2, 1, 0]; // the most frequent at the back, so their tall towers hide nobody

/** Households in five equal groups each way: how often they come and what a trip is worth. */
export function Shoppers({ view, minimum }: { view: View; minimum: number }) {
  const [measure, setMeasure] = useState<Measure>("sales_share");
  const g = view.groups;
  const of = Object.fromEntries(g.segments.map((s) => [s.key, s])) as Partial<Record<keyof typeof WHO, (typeof g.segments)[number]>>;
  const [best, least] = [of.often_big, of.rare_small];
  const own = [...g.segments].sort((a, b) => b.own_brand_share - a.own_brand_share);
  const says: Record<Measure, { title: string; text: string }> = {
    sales_share: {
      title: `The fifth who come most often bring in ${pct(g.by_trips[4]!)} of ${view.all ? "sales" : `${view.low} sales`}`,
      text: `The fifth who come least bring in ${pct(g.by_trips[0]!)}. Each row holds a fifth of the households, and so does each column.`,
    },
    exposed_share: {
      title: "Campaigns went to the people who already came often",
      text: best && least ? `${pct(best.exposed_share)} of ${WHO.often_big} got a campaign, and ${pct(least.exposed_share)} of ${WHO.rare_small}.` : "",
    },
    redeemed_share: {
      title: "The best customers use the coupons",
      text: best && least ? `${pct(best.redeemed_share)} of ${WHO.often_big} used at least one coupon, and ${pct(least.redeemed_share)} of ${WHO.rare_small}.` : "",
    },
    own_brand_share: {
      title: `Own brand is strongest with ${WHO[own[0]!.key]}`,
      text: `It makes ${pct(own[0]!.own_brand_share, 1)} of what they spend${view.all ? "" : ` on ${view.low}`}, and ${pct(own.at(-1)!.own_brand_share, 1)} with ${WHO[own.at(-1)!.key]}.`,
    },
  };
  const cell = (t: Tower) => ({ r: FRONT[t.row]!, c: t.col });
  const digits = measure === "sales_share" || measure === "own_brand_share" ? 1 : 0;
  const read = (t: Tower): Reading => {
    const { r, c } = cell(t);
    const [v, n] = [g[measure][r]![c], g.households[r]![c]];
    const note = `About ${count(g.trips[r]!)} trips, ${usd(g.basket[c]!)} each`;
    if (v == null) return { value: `Fewer than ${minimum} households`, note };
    return { value: { sales_share: `${pct(v, 1)} of sales`, exposed_share: `${pct(v)} got a campaign`, redeemed_share: `${pct(v)} used a coupon`, own_brand_share: `${pct(v, 1)} own brand` }[measure], note, more: `${count(n!)} households` };
  };
  const data = useMemo(() => ({ values: FRONT.map((r) => g[measure][r]!), ...(measure === "exposed_share" || measure === "redeemed_share" ? { top: 1 } : {}) }), [g, measure]);
  return (
    <Topic
      id="shoppers"
      title={says[measure].title}
      text={says[measure].text}
      why="how often a household comes and what it spends are among its inputs. A campaign list should not treat all households alike."
      controls={<Choice label="Show" hideLabel value={measure} onChange={setMeasure} options={(Object.keys(LABELS) as Measure[]).map((k) => ({ value: k, label: LABELS[k] }))} />}
      table={
        <DataTable
          caption={`${LABELS[measure]}, by trips in two years and dollars a trip, ${view.name}`}
          captionHidden
          dense
          rows={FRONT.map((r) => ({ r }))}
          rowKey={(q) => String(q.r)}
          columns={[
            { key: "t", header: "Trips in two years", cell: (q) => `about ${count(g.trips[q.r]!)}` },
            ...g.basket.map((b, c) => ({ key: String(c), header: `about ${usd(b)} a trip`, align: "right" as const, cell: (q: { r: number }) => (g[measure][q.r]![c] == null ? "withheld" : `${pct(g[measure][q.r]![c]!, digits)} (${count(g.households[q.r]![c]!)} households)`) })),
          ]}
        />
      }
      moreLabel="How households and baskets differ, and who makes the sales"
      more={
        <>
          <Spread distributions={view.distributions} minimum={minimum} />
          <Concentration curve={view.concentration} households={view.totals.households} />
        </>
      }
    >
      <TowerChart
        ground="lilac"
        label={`${LABELS[measure]} of 25 groups of households, by how often they come and what a trip is worth, ${view.low}. ${says[measure].title}. ${says[measure].text}`}
        rows={FRONT.map((r) => count(g.trips[r]!))}
        cols={g.basket.map((b) => usd(b))}
        rowsTitle="Trips in two years"
        colsTitle="Dollars a trip"
        data={data}
        read={read}
        text={(v) => pct(v, digits)}
      />
    </Topic>
  );
}

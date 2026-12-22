"use client";

import { useMemo } from "react";
import { count, money, pct } from "@/components/charts/scale";
import { TowerChart } from "@/components/charts/tower-chart";
import type { TowerData } from "@/components/charts/towers";
import { Finding } from "@/components/dashboard/finding";
import { Panel } from "@/components/dashboard/layout";
import { OfferLists } from "@/components/dashboard/offers";
import { DataTable } from "@/components/tables/data-table";
import { bestLists, type Offer } from "@/lib/offer-curve";
import type { Assumptions } from "@/lib/scenario";

const [GOLD, BLUE, PALE_GOLD, PALE_BLUE] = ["#ffb61e", "#2f72dc", "#ffe3a8", "#c3d9fb"];
const TENTHS = Array.from({ length: 10 }, (_, i) => i);

/**
 * All offers at once: each column is one offer, its ranked list cut into tenths, the best at the back. Gold is what
 * the list worth most under the reader's four values would contact, so the gold moves with those values.
 */
export function EveryOffer({ offers, assumed, chosen, onChoose }: { offers: readonly Offer[]; assumed: Assumptions; /** the offer being planned, or "all" */ chosen: string; onChoose: (key: string, share: number) => void }) {
  const best = useMemo(() => bestLists(offers, assumed), [offers, assumed]);
  const planned = offers.find((o) => o.key === chosen);
  const cells = useMemo(() => offers.map(({ curve }) => TENTHS.map((t) => {
    const [to, from] = [curve[t * 10 + 9]!, t ? curve[t * 10 - 1]! : { offers: 0, expected_purchases: 0 }];
    return { n: to.offers - from.offers, k: to.expected_purchases - from.expected_purchases };
  })), [offers]);
  const data = useMemo<TowerData>(() => ({
    top: 1,
    values: TENTHS.map((t) => cells.map((c) => c[t]!.k / (c[t]!.n || 1))),
    colors: TENTHS.map((t) => offers.map((o, i) => {
      const [inside, quiet] = [t * 10 < best.lists[i]!.share, chosen !== "all" && chosen !== o.key];
      return inside ? (quiet ? PALE_GOLD : GOLD) : quiet ? PALE_BLUE : BLUE;
    })),
  }), [cells, offers, best, chosen]);
  if (!offers.length) return null;
  const lists = <OfferLists lists={best.lists} chosen={chosen} onChoose={(l) => onChoose(l.key, l.share || 10)} />;
  return (
    <Finding
      id="offers"
      title="The best list for each offer"
      text={
        <p>
          Scenario-estimated under the same four values: <strong>gold is worth sending, blue is not</strong>. Planned one by one, these {offers.length} offers come to <strong>{money(best.each)}</strong>. One length for
          all of them{best.one.share ? `, the top ${best.one.share}%,` : ""} comes to {money(best.one.margin)}, contacting everyone to {money(best.blanket)}.
        </p>
      }
      why="the more people buy a product anyway, the less a ranked list gains over contacting everyone. Each length is picked and measured on the same past offers, so the total leans high."
      table={
        <DataTable
          caption="The best list for each offer, scenario-estimated"
          captionHidden
          dense
          rows={best.lists}
          rowKey={(l) => l.key}
          columns={[
            { key: "n", header: "Offer", cell: (l) => l.display },
            { key: "s", header: "Best list", align: "right", cell: (l) => (l.share ? `top ${l.share}%` : "nobody") },
            { key: "m", header: "Its margin", align: "right", cell: (l) => money(l.margin) },
            { key: "b", header: "Contacting everyone", align: "right", cell: (l) => money(l.blanket) },
          ]}
        />
      }
      moreLabel={`All ${offers.length} lists, with what each would earn`}
      more={<Panel className="wide">{lists}</Panel>}
    >
      <TowerChart
        ground="mint"
        slant
        label={`Share of offers that ended in a purchase, for ${offers.length} offers and each tenth of their ranked lists. ${best.lists.filter((l) => l.share).length} of them have a list worth sending under your values.`}
        rows={TENTHS.map((t) => (t === 0 ? "best tenth" : t === 9 ? "last tenth" : ""))}
        cols={offers.map((o) => o.display.split(/ & | \(/)[0]!)}
        data={data}
        text={(v) => pct(v)}
        read={({ row, col }) => {
          const [c, l] = [cells[col]![row]!, best.lists[col]!];
          return { value: `${pct(c.k / (c.n || 1))} bought it`, note: `${offers[col]!.display}, tenth ${row + 1} of its list (${count(c.n)} offers)`, more: l.share ? `best list: top ${l.share}%, ${money(l.margin)}` : "no list earns anything" };
        }}
        onPick={({ row, col }) => onChoose(offers[col]!.key, (row + 1) * 10)}
        hint="Tap a tower to plan that offer."
        flat={lists}
      />
      {planned ? (
        <p className="px-4 pt-4 sm:px-0">
          <a href="#scenario" className="key key-plain min-h-11 px-4">
            See {planned.display.toLowerCase()} in the planner
          </a>
        </p>
      ) : null}
    </Finding>
  );
}

"use client";

import { useMemo, useState } from "react";
import { OfferLists } from "@/components/dashboard/offers";
import { Frame } from "@/components/eda/frame";
import { linePath, Plot } from "@/components/charts/plot";
import { count, money, ticks, usdShort } from "@/components/charts/scale";
import { useSprings } from "@/components/charts/use-springs";
import { DataTable } from "@/components/tables/data-table";
import { Range } from "@/components/ui/range";
import { Wobbler } from "@/components/ui/wobbler";
import { bestLists, type Offer } from "@/lib/offer-curve";
import { bestCut, EXAMPLE, scenario, type Assumptions } from "@/lib/scenario";
import type { PlannerPoint } from "@/lib/schemas/export";
import { cn } from "@/lib/utils";

const KNOBS: readonly { key: keyof Assumptions; label: string; min: number; max: number; step: number; text: (v: number) => string }[] = [
  { key: "margin", label: "Profit on one extra purchase", min: 0, max: 12, step: 0.25, text: (v) => `$${v.toFixed(2)}` },
  { key: "added", label: "Purchases the offer really adds", min: 0, max: 1, step: 0.01, text: (v) => `${Math.round(v * 100)}%` },
  { key: "coupon", label: "Coupon given on each purchase", min: 0, max: 3, step: 0.05, text: (v) => `$${v.toFixed(2)}` },
  { key: "contact", label: "Cost of sending one offer", min: 0, max: 0.3, step: 0.005, text: (v) => `$${v.toFixed(3).replace(/0$/, "")}` },
];

/**
 * What a cut-off could be worth against today's blanket campaign, under assumptions the reader sets. The
 * purchases are measured; the four values are not, and the page says so before it shows a dollar.
 */
export function MarginScenario({
  curve,
  share,
  onShare,
  offers,
  offer,
  onOffer,
}: {
  curve: readonly PlannerPoint[];
  share: number;
  onShare: (share: number) => void;
  offers: readonly Offer[];
  /** the offer being planned: its key, or "all" */
  offer: string;
  onOffer: (key: string, share: number) => void;
}) {
  const [a, setA] = useState(EXAMPLE);
  const one = useMemo(() => bestLists(offers, a), [offers, a]);
  const planned = offers.find((o) => o.key === offer);
  const margins = useMemo(() => curve.map((p) => scenario(p, a).margin), [curve, a]);
  const best = bestCut(curve, a);
  const mine = scenario(curve[share - 1]!, a);
  const blanket = scenario(curve[99]!, a);
  const gap = Math.round(mine.margin) - Math.round(blanket.margin); // of the two amounts as shown

  // an axis with clean steps that always includes zero
  const [low, high] = [Math.min(0, ...margins), Math.max(0, ...margins)];
  const steps = ticks(high, 4, low).filter((t) => t >= low * 1.02 - 1 || t === ticks(high, 4, low)[0]);
  const [bottom, top] = [steps[0]!, steps.at(-1)!];
  const span = top - bottom || 1;
  const drawn = useSprings(useMemo(() => margins.map((m) => (m - bottom) / span), [margins, bottom, span]));

  const facts = [
    { label: `your list, the top ${share}%`, value: money(mine.margin), note: `${count(mine.extra)} extra purchases` },
    { label: "a blanket campaign", value: money(blanket.margin), note: `${count(blanket.extra)} extra purchases, everyone contacted` },
    { label: "the difference", value: money(gap), note: gap > 0 ? "in favour of your list" : gap < 0 ? "in favour of the blanket" : "no difference" },
  ];
  return (
    <div className="space-y-8">
      <div className="@container">
        <div aria-hidden className="rail" />
        <div data-figures className="grid gap-x-5 @2xl:grid-cols-3">
          {facts.map((f, i) => (
            <Wobbler key={i} list nudge={f.value} sign={cn("flex h-full flex-col px-6 pb-6 pt-4", i === 2 && "bg-gold")}>
              <dt className="order-2 text-lg font-semibold leading-snug">{f.label}</dt>
              <dd className="order-1 mb-1 whitespace-nowrap text-[2.6rem] font-extrabold leading-none tracking-[-0.04em] [font-stretch:120%] xl:text-[clamp(2.6rem,3.4vw,3.6rem)]">{f.value}</dd>
              <dd className={cn("order-3", i !== 2 && "text-muted-foreground")}>{f.note}</dd>
            </Wobbler>
          ))}
        </div>
        <p role="status" className="sr-only">
          Scenario: {facts.map((f) => `${f.label} ${f.value}`).join(", ")}.
        </p>
      </div>
      <Frame
        title="Scenario-estimated margin by length of the list"
        note={
          best ? (
            <>
              Under these assumptions the best list is the <strong>top {best.share_pct}%</strong>, at {money(scenario(best, a).margin)}. Contacting everyone comes to {money(blanket.margin)}.
            </>
          ) : (
            "Under these assumptions no list earns anything: the offer costs more than it adds."
          )
        }
        meaning="the purchases are measured on the test fold; the four values are yours. Only a randomised trial can tell how many purchases an offer really adds."
        controls={
          <div className="grid w-full gap-x-8 gap-y-4 sm:grid-cols-2 xl:grid-cols-4">
            {KNOBS.map((k) => (
              <label key={k.key} className="block">
                <span className="block font-semibold leading-snug">{k.label}</span>
                <span className="mt-0.5 block text-2xl font-extrabold tabular">{k.text(a[k.key])}</span>
                <Range className="w-full" min={k.min} max={k.max} step={k.step} value={a[k.key]} onValue={(v) => setA({ ...a, [k.key]: v })} aria-valuetext={k.text(a[k.key])} />
              </label>
            ))}
          </div>
        }
        table={
          <DataTable
            caption="Scenario-estimated margin by share of offers contacted"
            captionHidden
            dense
            rows={curve.filter((p) => p.share_pct % 10 === 0 || p.share_pct === share)}
            rowKey={(p) => String(p.share_pct)}
            columns={[
              { key: "s", header: "List", cell: (p) => `top ${p.share_pct}%` },
              { key: "o", header: "Offers sent", align: "right", cell: (p) => count(p.offers) },
              { key: "p", header: "Purchases reached (measured)", align: "right", cell: (p) => count(p.expected_purchases) },
              { key: "x", header: "Extra purchases (assumed)", align: "right", cell: (p) => count(scenario(p, a).extra) },
              { key: "m", header: "Scenario-estimated margin", align: "right", cell: (p) => money(scenario(p, a).margin) },
            ]}
          />
        }
      >
        <Plot
          label={`Scenario-estimated margin by share of offers contacted.${best ? ` Highest at the top ${best.share_pct} percent.` : ""}`}
          line
          height={320}
          n={curve.length}
          yTicks={steps}
          yMin={bottom}
          yMax={top}
          yText={(v) => `${v < 0 ? "−" : ""}${usdShort(Math.abs(v))}`}
          left={70}
          xTicks={[10, 25, 50, 75, 100].map((s) => ({ i: s - 1, text: s === 100 ? "everyone" : `top ${s}%` }))}
          topOf={(i) => margins[i]!}
          onPick={(i) => onShare(i + 1)}
          read={(i) => ({ value: money(margins[i]!), note: `top ${i + 1}% of the list`, more: `${count(curve[i]!.offers)} offers sent` })}
        >
          {({ inner, x, y }) => (
            <>
              <line x2={inner} y1={y(0)} y2={y(0)} stroke="var(--foreground)" strokeWidth={1.5} />
              <path d={linePath(drawn.map((v) => v! * span + bottom), x, y)} fill="none" stroke="var(--target-a)" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
              {best ? (
                <text x={x(best.share_pct - 1)} y={y(margins[best.share_pct - 1]!) - 18} textAnchor="middle" className="fill-foreground text-[14px] font-bold" stroke="var(--surface)" strokeWidth={4} paintOrder="stroke">
                  best
                </text>
              ) : null}
              <circle cx={x(share - 1)} cy={y(mine.margin)} r={9} fill="var(--accent-gold)" stroke="var(--foreground)" strokeWidth={2.5} />
            </>
          )}
        </Plot>
        <div className="flex flex-wrap gap-3">
          {best && best.share_pct !== share ? (
            <button type="button" className="key min-h-11 px-4" onClick={() => onShare(best.share_pct)}>
              Use the best list, top {best.share_pct}%
            </button>
          ) : null}
          <button type="button" className="key key-plain min-h-11 px-4" onClick={() => setA(EXAMPLE)} disabled={a === EXAMPLE}>
            Back to the example values
          </button>
        </div>
      </Frame>
      {offers.length ? (
        <Frame
          title="The best list for each offer"
          note={
            <>
              Scenario-estimated under the same four values. Planned one by one, these {offers.length} offers come to <strong>{money(one.each)}</strong>. One length for
              all of them{one.one.share ? `, the top ${one.one.share}%,` : ""} comes to {money(one.one.margin)}, and contacting everyone to {money(one.blanket)}. Each bar is as long
              as its offer’s best list; the amount is what that list would earn.
            </>
          }
          meaning="the more households buy a product anyway, the less a ranked list gains over contacting everyone. Each length is picked and measured on the same past offers, so the total leans high. Press an offer to plan it."
          table={
            <DataTable
              caption="The best list for each offer, scenario-estimated"
              captionHidden
              dense
              rows={one.lists}
              rowKey={(l) => l.key}
              columns={[
                { key: "n", header: "Offer", cell: (l) => l.display },
                { key: "s", header: "Best list", align: "right", cell: (l) => (l.share ? `top ${l.share}%` : "nobody") },
                { key: "m", header: "Its margin", align: "right", cell: (l) => money(l.margin) },
                { key: "b", header: "Contacting everyone", align: "right", cell: (l) => money(l.blanket) },
              ]}
            />
          }
        >
          <OfferLists lists={one.lists} chosen={offer} onChoose={(l) => onOffer(l.key, l.share || 10)} />
          {planned ? (
            <p>
              <a href="#scenario" className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">
                See {planned.display.toLowerCase()} in the planner
              </a>
            </p>
          ) : null}
        </Frame>
      ) : null}
    </div>
  );
}

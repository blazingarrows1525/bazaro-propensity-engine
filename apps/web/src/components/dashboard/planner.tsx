"use client";

import { RotateCcw } from "lucide-react";
import { useId, useMemo, useState, type CSSProperties, type ReactNode } from "react";
import { ChartFrame } from "@/components/charts/chart-frame";
import { LineChart } from "@/components/charts/charts";
import { TowerChart } from "@/components/charts/tower-chart";
import type { TowerData } from "@/components/charts/towers";
import { EveryOffer } from "@/components/dashboard/every-offer";
import { Fold } from "@/components/dashboard/finding";
import { Panel, Section } from "@/components/dashboard/layout";
import { MarginScenario } from "@/components/dashboard/margin";
import { DataTable } from "@/components/tables/data-table";
import { Button } from "@/components/ui/button";
import { Definition } from "@/components/ui/definition";
import { Range } from "@/components/ui/range";
import { DEFS } from "@/lib/definitions";
import { fmtCount, fmtPct, fmtRatio } from "@/lib/format";
import { curveOf } from "@/lib/offer-curve";
import { EXAMPLE } from "@/lib/scenario";
import type { PlannerDoc, PlannerPoint } from "@/lib/schemas/export";

const DEFAULT_SHARE = 10;
const GOLD = "#ffb61e";
const BLUE = "#5f97ea";
const short = (v: number) => fmtPct(v, v < 0.1 ? 1 : 0);

/** A whole number from 1 to 100, or null. */
export function parseShare(raw: string): number | null {
  if (!/^\s*\d{1,3}\s*$/.test(raw)) return null;
  const v = Number(raw);
  return v >= 1 && v <= 100 ? v : null;
}

/** The ten steps the curve is measured at: how many offers each holds, and how many ended in a purchase. */
const tenthsOf = (curve: readonly PlannerPoint[]) =>
  Array.from({ length: 10 }, (_, i) => {
    const [to, from] = [curve[i * 10 + 9]!, i ? curve[i * 10 - 1]! : { offers: 0, expected_purchases: 0 }];
    return [to.offers - from.offers, to.expected_purchases - from.expected_purchases] as const;
  });

/**
 * How far down a ranked list to go, for all offers together or for one of them. The curves are measured on the test
 * fold (scripts/export_web_data.py); the slider only selects a row.
 */
export function Planner({
  curve: together,
  totals: sums,
  offers,
}: {
  curve: PlannerPoint[];
  totals: { offers: number; purchases: number; base_rate: number };
  offers: PlannerDoc["offers"];
}) {
  const [offer, setOffer] = useState("all");
  const each = useMemo(() => offers.categories.map((c) => ({ key: c.key, display: c.display, curve: curveOf(c.tenths) })), [offers]);
  const one = offers.categories.find((c) => c.key === offer);
  const curve = one ? each.find((o) => o.key === offer)!.curve : together;
  const totals = one ?? sums;
  const [share, setShare] = useState(DEFAULT_SHARE);
  // What the user is typing. Kept separate from `share` so the field can be empty or half-typed
  // (e.g. "" then "2" then "25") without being forced to a clamped value on every keystroke.
  const [draft, setDraft] = useState<string | null>(null);
  // the outputs flash only after the visitor first changes the share, never on page load
  const [changed, setChanged] = useState(false);
  const [assumed, setAssumed] = useState(EXAMPLE);
  const id = useId();
  const p = curve[share - 1]!;
  const draftInvalid = draft !== null && draft.trim() !== "" && parseShare(draft) === null;

  const onType = (raw: string) => {
    setDraft(raw);
    const v = parseShare(raw);
    if (v !== null) {
      setShare(v);
      setChanged(true);
    }
  };
  const choose = (v: number) => {
    setDraft(null);
    setShare(v);
    setChanged(true);
  };
  const plan = (key: string, best: number) => {
    setOffer(key);
    choose(best);
  };
  const flash = changed ? share : undefined;

  const tenths = useMemo(() => one?.tenths ?? tenthsOf(together), [one, together]);
  const data = useMemo<TowerData>(() => {
    const rates = tenths.map(([n, k]) => (n ? k / n : 0));
    return {
      values: [rates],
      colors: [rates.map((_, i) => (i + 0.5 <= share / 10 ? GOLD : BLUE))],
      marks: [rates.map(short)],
      level: { at: totals.base_rate, text: `average ${short(totals.base_rate)}` },
      gate: { at: share / 10, text: `your list: top ${share}%` },
    };
  }, [tenths, totals.base_rate, share]);

  // the table behind the curve: every tenth share, and the chosen one
  const rows = curve.filter((c) => c.share_pct % 10 === 0 || c.share_pct === share);

  return (
    <>
      <Section id="scenario" title="How far down the list would you go?">
        <Panel tone="a" className="space-y-7">
          <div className="grid items-end gap-x-8 gap-y-3 md:grid-cols-[minmax(0,20rem)_minmax(0,1fr)]">
            <label className="block">
              <span className="mb-2 block text-lg font-semibold">Which offer?</span>
              <select value={offer} onChange={(e) => setOffer(e.target.value)} className="h-12 w-full rounded-control border border-border-control bg-surface px-3 text-lg font-semibold">
                <option value="all">All offers together</option>
                {offers.categories.map((c) => (
                  <option key={c.key} value={c.key}>
                    {c.display}
                  </option>
                ))}
              </select>
            </label>
            <p className="text-pretty">
              {one
                ? `${fmtCount(one.offers)} test offers to ${fmtCount(one.households)} households; ${fmtPct(one.base_rate)} ended in an own-brand purchase.`
                : "Every tower is a tenth of the list, best scores first. What stands before the gate gets the offer."}
            </p>
          </div>

          {/* one control: the slider, the field, Reset and the towers all set the same share. Gold is the cut-off's colour here as on the landing. */}
          <div role="group" aria-label="Cut-off" className="space-y-2 rounded-2xl bg-surface-sunken p-4 sm:p-6">
            <label htmlFor={`${id}-num`} className="block text-lg font-semibold">
              Share of test offers to target (top-scored first)
            </label>
            <div className="grid grid-cols-[minmax(0,1fr)] items-center gap-x-5 gap-y-2 sm:grid-cols-[minmax(0,1fr)_auto]">
              <div>
                <Range className="block w-full" min={1} max={100} value={share} onValue={choose} aria-label="Share of offers to target, in percent" aria-valuetext={`${share}% of offers`} />
                <p aria-hidden className="flex justify-between text-sm text-muted-foreground">
                  <span>1%, only the best scores</span>
                  <span>100%, everyone</span>
                </p>
              </div>
              <div className="flex items-center gap-2 sm:self-start">
                <input
                  id={`${id}-num`}
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={100}
                  step={1}
                  value={draft ?? String(share)}
                  onChange={(e) => onType(e.target.value)}
                  onBlur={() => setDraft(null)}
                  aria-invalid={draftInvalid || undefined}
                  aria-describedby={`${id}-hint`}
                  className="h-11 w-20 rounded-control border border-border-control bg-surface px-3 text-right tabular aria-[invalid=true]:border-danger"
                />
                <span className="text-sm text-muted-foreground">%</span>
                <Button variant="secondary" onClick={() => choose(DEFAULT_SHARE)}>
                  <RotateCcw aria-hidden className="size-4" /> Reset to 10%
                </Button>
              </div>
            </div>
            <p id={`${id}-hint`} className={draftInvalid ? "text-sm text-danger" : "text-sm text-muted-foreground"} aria-live="polite">
              {draftInvalid ? `Enter a whole number from 1 to 100. Still showing ${share}%.` : "Whole number from 1 to 100."}
            </p>
          </div>

          <div className="-mx-5 sm:mx-0">
            <TowerChart
              low
              ground="sky"
              label={`Share of offers that ended in a purchase in each tenth of the ranked list${one ? ` for ${one.display.toLowerCase()}` : ""}: ${short(data.values[0]![0]!)} in the best, ${short(data.values[0]![9]!)} in the last. Your list is the top ${share} percent.`}
              rows={[""]}
              cols={["best tenth", "2", "3", "4", "5", "6", "7", "8", "9", "last tenth"]}
              data={data}
              text={short}
              read={({ col }) => ({ value: `${fmtPct(data.values[0]![col])} bought it`, note: `Tenth ${col + 1} of the list`, more: `${fmtCount(tenths[col]![1])} of ${fmtCount(tenths[col]![0])} offers` })}
              onPick={({ col }) => choose((col + 1) * 10)}
              hint="Tap a tower to end your list there."
            />
          </div>

          {/* what the cut-off achieves, against a list of the same length drawn by chance */}
          <div className="grid gap-x-12 gap-y-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
            <div data-reach className="space-y-4">
              <h3 className="flex items-center text-xl font-extrabold">
                Share of all purchases reached
                <span className="ml-1"><Definition term="Share of all purchases reached">{DEFS.capture}</Definition></span>
              </h3>
              <Reached name="Your list" share={p.share_of_purchases} value={fmtPct(p.share_of_purchases)} flash={flash} gold note={`${fmtCount(p.expected_purchases)} of ${fmtCount(totals.purchases)} purchases, from ${fmtCount(p.offers)} offers`} />
              <Reached name="A random list as long" share={share / 100} value={`${share}%`} note={`${fmtCount(p.random_purchases)} purchases`} />
            </div>
            <p className="self-center text-pretty text-lg">
              <strong data-hit>{fmtPct(p.hit_rate)}</strong> of the offers on your list ended in a purchase, against {fmtPct(totals.base_rate)} on average. That is <strong data-lift>{fmtRatio(p.lift_vs_random)}</strong> as many.
            </p>
          </div>
          {/* one sentence for screen readers instead of every figure read again */}
          <p role="status" className="sr-only">
            {changed || one ? `${one ? `${one.display}: top` : "Top"} ${share}% of offers: ${fmtPct(p.share_of_purchases)} of purchases reached, hit rate ${fmtPct(p.hit_rate)}.` : ""}
          </p>
        </Panel>

        <Fold label="See it as a curve" big>
          <div className="mt-4">
            <ChartFrame
              title={`Purchases reached as the list gets longer${one ? `: ${one.display.toLowerCase()}` : ""}`}
              description="Best scores first. The gold point is your cut-off: click the curve to move it. The dotted line is random targeting."
              provenance="real"
              source={`reports/evaluation/${one ? "offers_by_category" : "model_evaluation"}.json (test fold)`}
              summary={`At ${share}% of offers, ${fmtPct(p.share_of_purchases)} of purchases are reached; random targeting reaches ${share}%.`}
              table={
                <DataTable
                  caption="Purchases reached by share of offers"
                  captionHidden
                  dense
                  rows={rows}
                  rowKey={(c) => String(c.share_pct)}
                  columns={[
                    { key: "s", header: "Share of offers", cell: (c) => `${c.share_pct}%${c.share_pct === share ? " (your cut-off)" : ""}` },
                    { key: "o", header: "Offers", align: "right", cell: (c) => fmtCount(c.offers) },
                    { key: "p", header: "Purchases among them", align: "right", cell: (c) => fmtCount(c.expected_purchases) },
                    { key: "r", header: "Share of purchases", align: "right", cell: (c) => fmtPct(c.share_of_purchases) },
                    { key: "h", header: "Hit rate", align: "right", cell: (c) => fmtPct(c.hit_rate) },
                    { key: "l", header: "Lift", align: "right", cell: (c) => fmtRatio(c.lift_vs_random) },
                  ]}
                />
              }
            >
              <LineChart
                series={[
                  { name: "Ranked by calibrated LightGBM", tone: "a", marker: "none", points: [{ x: 0, y: 0 }, ...curve.map((c) => ({ x: c.share_pct, y: c.share_of_purchases }))] },
                  { name: "Random targeting", tone: "baseline", dotted: true, marker: "none", points: [{ x: 0, y: 0 }, { x: 100, y: 1 }] },
                ]}
                xLabel="Share of offers targeted (%)"
                yLabel="Share of purchases reached"
                xFormat="count"
                yFormat="pct0"
                xDomain={[0, 100]}
                yDomain={[0, 1]}
                xTicks={[0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100]}
                marker={{ x: share, y: p.share_of_purchases, label: `${share}%` }}
                onPick={(x) => choose(Math.max(1, x))}
              />
            </ChartFrame>
          </div>
        </Fold>
      </Section>
      <Section id="margin" title="What could it be worth?" description="The data has no costs or margins, so you set four values and the measured list does the rest. The starting values are examples, not Bazaro's.">
        <MarginScenario curve={curve} share={share} onShare={choose} assumed={assumed} onAssume={setAssumed} />
      </Section>
      <EveryOffer offers={each} assumed={assumed} chosen={offer} onChoose={plan} />
    </>
  );
}

function Reached({ name, share, value, note, gold = false, flash }: { name: string; share: number; value: string; note: ReactNode; gold?: boolean; flash?: number | undefined }) {
  return (
    <div>
      <p className="flex items-baseline justify-between gap-4 font-semibold">
        {name}
        <span data-metric-value className={gold ? "text-[2.4rem] font-extrabold leading-none tracking-[-0.03em] [font-stretch:120%] sm:text-[3rem]" : "text-xl font-extrabold"}>
          {flash === undefined ? value : <span key={flash} className="value-flash -mx-1 rounded-md px-1">{value}</span>}
        </span>
      </p>
      <span aria-hidden className="mt-1.5 block h-7 overflow-hidden rounded-lg bg-surface-muted">
        <span
          className={`block h-full w-[calc(100%*var(--share))] rounded-lg transition-[width] duration-[var(--motion-spring)] ease-[var(--ease-spring-soft)] ${gold ? "bg-gold" : "bg-border-control"}`}
          style={{ "--share": share.toFixed(4) } as CSSProperties}
        />
      </span>
      <p className="mt-1 text-[0.9375rem] text-muted-foreground">{note}</p>
    </div>
  );
}

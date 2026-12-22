"use client";

import { RotateCcw } from "lucide-react";
import { useId, useMemo, useState } from "react";
import { ChartFrame } from "@/components/charts/chart-frame";
import { LineChart } from "@/components/charts/charts";
import { Metric, MetricGrid, Panel, Section } from "@/components/dashboard/layout";
import { MarginScenario } from "@/components/dashboard/margin";
import { DataTable } from "@/components/tables/data-table";
import { Button } from "@/components/ui/button";
import { Range } from "@/components/ui/range";
import { DEFS } from "@/lib/definitions";
import { fmtCount, fmtPct, fmtRatio } from "@/lib/format";
import { curveOf } from "@/lib/offer-curve";
import type { PlannerDoc, PlannerPoint } from "@/lib/schemas/export";

const DEFAULT_SHARE = 10;

/** A whole number from 1 to 100, or null. */
export function parseShare(raw: string): number | null {
  if (!/^\s*\d{1,3}\s*$/.test(raw)) return null;
  const v = Number(raw);
  return v >= 1 && v <= 100 ? v : null;
}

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
  const flash = changed ? share : undefined;

  // the table behind the chart: every tenth share, and the chosen one
  const rows = curve.filter((c) => c.share_pct % 10 === 0 || c.share_pct === share);

  return (
    <>
    <Section id="scenario" title="How far down the list would you go?">
      <Panel tone="a" className="space-y-7">
        {/* one control: the slider, the field and Reset all set the same share. Gold is the cut-off's colour here as on the landing. */}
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
          <p className="text-muted-foreground">
            {one
              ? `${fmtCount(one.offers)} test offers to ${fmtCount(one.households)} households; ${fmtPct(one.base_rate)} ended in an own-brand purchase. Inside this one offer the top tenth is ${fmtRatio(one.top_decile_lift)} the average.`
              : `The top tenth of all offers is ${fmtRatio(together[9]!.lift_vs_random)} the average, partly because the ranking knows which categories sell. Choose one offer to rank its own households.`}
          </p>
        </div>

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

        {/* what the cut-off achieves first, then the counts behind it */}
        <MetricGrid cols={3}>
          <Metric size="lg" tone="a" flashKey={flash} label="Share of all purchases reached" value={fmtPct(p.share_of_purchases)} note={`random: ${share}%`} definition={DEFS.capture} />
          <Metric size="lg" tone="a" flashKey={flash} label="Lift vs random" value={fmtRatio(p.lift_vs_random)} note="hit rate ÷ base rate" definition={DEFS.lift} />
          <Metric size="lg" tone="a" flashKey={flash} label="Hit rate" value={fmtPct(p.hit_rate)} note={`base rate ${fmtPct(totals.base_rate)}`} definition={DEFS.hitRate} />
          <Metric flashKey={flash} label="Offers selected" value={fmtCount(p.offers)} note={`of ${fmtCount(totals.offers)} test offers`} />
          <Metric flashKey={flash} label="Purchases among them" value={fmtCount(p.expected_purchases)} note={`random targeting: ${fmtCount(p.random_purchases)}`} />
          <Metric flashKey={flash} label="Random comparator" value={fmtCount(p.random_purchases)} note={`same ${fmtCount(p.offers)} offers at the base rate`} />
        </MetricGrid>
        {/* one sentence for screen readers instead of six re-read tiles */}
        <p role="status" className="sr-only">
          {changed || one ? `${one ? `${one.display}: top` : "Top"} ${share}% of offers: ${fmtPct(p.share_of_purchases)} of purchases reached, hit rate ${fmtPct(p.hit_rate)}.` : ""}
        </p>
      </Panel>

      <ChartFrame
        title={`Purchases reached as the list gets longer${one ? `: ${one.display.toLowerCase()}` : ""}`}
        description="Test offers in order of score, best first. The gold point is your cut-off: click the curve to move it. The dotted line is random targeting."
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
    </Section>
    <Section
      id="margin"
      title="What could it be worth?"
      description="Compare a targeted list with today's blanket campaign. The data has no costs or margins, so you set four values and the measured curve does the rest. The starting values are examples, not Bazaro's."
    >
      <MarginScenario
        curve={curve}
        share={share}
        onShare={choose}
        offers={each}
        offer={offer}
        onOffer={(key, best) => {
          setOffer(key);
          choose(best);
        }}
      />
    </Section>
    </>
  );
}

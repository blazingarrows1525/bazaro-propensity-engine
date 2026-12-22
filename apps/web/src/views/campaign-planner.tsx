/**
 * The full campaign planner page, rendered only when BAZARO_DATA_PUBLICATION is "full". In withheld
 * builds next.config.ts aliases this module to views/withheld.tsx, so the chart code it imports never
 * enters the public build (F-11).
 */
import { BarList } from "@/components/charts/bar-list";
import { ChartFrame } from "@/components/charts/chart-frame";
import { Fold } from "@/components/dashboard/finding";
import { PageHeader, Period, Section } from "@/components/dashboard/layout";
import { Planner } from "@/components/dashboard/planner";
import { Caveat, ProvenanceBadge } from "@/components/provenance/provenance";
import { DataTable } from "@/components/tables/data-table";
import { planner } from "@/lib/data";
import { fmtCount, fmtPct, fmtRatio } from "@/lib/format";

export default function PlannerView() {
  return (
    <div className="space-y-12">
      <PageHeader
        tone="a"
        eyebrow="Target A, own-brand offers"
        title="Plan a campaign"
        cast={["soda", "milk", "bread"]}
        badges={<ProvenanceBadge kind="real" detail="dunnhumby" />}
        description="Had only the best-scored offers been sent, how many of the real purchases would have been among them?"
        meta={<Period>{planner.meta.evaluation_period}</Period>}
      />

      <Caveat title="historical propensity scenario">
        {planner.caveat} No campaign is sent and no customer list is produced. The numbers are purchases observed among the
        selected offers, not purchases a coupon would add.
      </Caveat>

      <Planner curve={planner.curve} totals={planner.totals} offers={planner.offers} />

      <Section id="method" title="How sure is this?">
        <Caveat level="note" title="the margin is a scenario, not a measurement">
          Profit, costs and the share of purchases an offer adds are assumptions you set. Habitual buyers fill the top of the
          list and are the likeliest to buy anyway, so an offer may add less there than further down. Measuring that needs a
          randomised treatment and control design and real Bazaro cost inputs, which this project does not have.
        </Caveat>
        <Fold label="Plan with a range: how the lift moves, and how it is worked out" big always>
          <div className="mt-4 grid grid-cols-1 gap-6 xl:grid-cols-2">
            <ChartFrame
              title="Lift is not a constant"
              description="Top-decile lift of LightGBM in each campaign wave of the rolling-origin check."
              provenance="real"
              source="reports/evaluation/rolling_origin_target_a.json"
              summary={planner.waves.map((w) => `${w.wave}: ${fmtRatio(w.top_decile_lift)}`).join(", ")}
              table={
                <DataTable
                  caption="LightGBM top-decile lift by campaign wave"
                  captionHidden
                  dense
                  rows={planner.waves}
                  rowKey={(w) => `${w.origin}-${w.wave}`}
                  columns={[
                    { key: "w", header: "Wave", className: "min-w-[8.5rem]", cell: (w) => w.wave },
                    { key: "n", header: "Offers", align: "right", cell: (w) => fmtCount(w.n) },
                    { key: "b", header: "Base rate", align: "right", cell: (w) => fmtPct(w.base_rate) },
                    { key: "l", header: "Lift", align: "right", cell: (w) => fmtRatio(w.top_decile_lift) },
                  ]}
                />
              }
            >
              <BarList data={planner.waves.map((w) => ({ label: w.wave, value: w.top_decile_lift ?? 0 }))} valueFormat="ratio" tone="a" code={false} />
            </ChartFrame>
            <ChartFrame
              title="Habitual buyers fill the top"
              description="Share of test offers that ended in a purchase. Most purchases in the top tenths come from households that already buy the category's own brand."
              provenance="real"
              source="reports/evaluation/model_evaluation.json (test fold)"
              summary={planner.buyer_segments.map((s) => `${s.display}: ${fmtPct(s.base_rate)}`).join(", ")}
              table={
                <DataTable
                  caption="Base rate and lift for habitual and new private-label buyers"
                  captionHidden
                  dense
                  rows={planner.buyer_segments}
                  rowKey={(s) => s.key}
                  columns={[
                    { key: "s", header: "Segment", className: "min-w-[9rem]", cell: (s) => s.display },
                    { key: "n", header: "Offers", align: "right", cell: (s) => fmtCount(s.n) },
                    { key: "b", header: "Base rate", align: "right", cell: (s) => fmtPct(s.base_rate) },
                    { key: "l", header: "Lift", align: "right", cell: (s) => fmtRatio(s.top_decile_lift) },
                  ]}
                />
              }
            >
              <BarList data={planner.buyer_segments.map((s) => ({ label: s.display, value: s.base_rate ?? 0 }))} valueFormat="pct" tone="a" code={false} />
            </ChartFrame>
            <div className="prose-measure space-y-3 xl:col-span-2">
              <p>{planner.method}</p>
              <p>
                One offer means one promoted category. The {planner.offers.categories.length} categories with at least {planner.offers.min_purchases} purchases in the test
                fold can be planned alone; the other {planner.offers.left_out.categories} are too small for a curve of their own, or, like fuel and gift cards, not a grocery
                offer. Together they hold {fmtCount(planner.offers.left_out.purchases)} of the {fmtCount(planner.totals.purchases)} purchases.
              </p>
            </div>
          </div>
        </Fold>
      </Section>
    </div>
  );
}

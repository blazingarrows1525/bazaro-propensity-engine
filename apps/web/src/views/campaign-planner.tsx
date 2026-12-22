/**
 * The full campaign planner page, rendered only when BAZARO_DATA_PUBLICATION is "full". In withheld
 * builds next.config.ts aliases this module to views/withheld.tsx, so the chart code it imports never
 * enters the public build (F-11).
 */
import { Planner } from "@/components/dashboard/planner";
import { PageHeader, Period, Section } from "@/components/dashboard/layout";
import { Caveat, ProvenanceBadge } from "@/components/provenance/provenance";
import { DataTable } from "@/components/tables/data-table";
import { planner } from "@/lib/data";
import { fmtCount, fmtPct, fmtRatio } from "@/lib/format";

export default function PlannerView() {
  return (
    <div className="space-y-12">
      <PageHeader
        tone="a"
        eyebrow="Workspace · Target A"
        title="Campaign planner"
        cast={["soda", "milk", "bread"]}
        badges={<ProvenanceBadge kind="real" detail="dunnhumby" />}
        description="A historical scenario on the Target A test fold: if only the top-scored share of offers had been targeted, how many of the purchases that actually happened would have been among them?"
        meta={<Period>{planner.meta.evaluation_period}</Period>}
      />

      <Caveat title="historical propensity scenario">
        {planner.caveat} No campaign is sent and no customer list is produced. The numbers are purchases observed among the
        selected offers, not purchases a coupon would add.
      </Caveat>

      <Planner curve={planner.curve} totals={planner.totals} offers={planner.offers} />

      <Section id="method" title="How the estimate is made">
        <div className="prose-measure space-y-3 text-sm text-muted-foreground">
          <p>{planner.method}</p>
          <p>
            One offer means one promoted category. The {planner.offers.categories.length} categories with at least {planner.offers.min_purchases} purchases in the test
            fold can be planned alone; the other {planner.offers.left_out.categories} are too small for a curve of their own, or, like fuel and gift cards, not a grocery
            offer. Together they hold {fmtCount(planner.offers.left_out.purchases)} of the {fmtCount(planner.totals.purchases)} purchases.
          </p>
        </div>
      </Section>

      <div className="grid grid-cols-1 gap-8 xl:grid-cols-2">
        <Section id="waves" title="Variation between campaign waves" description="Top-decile lift of LightGBM in each wave of the rolling-origin check. Lift is not a constant: plan with a range.">
          <DataTable
            caption="LightGBM top-decile lift by campaign wave"
            rows={planner.waves}
            rowKey={(w) => `${w.origin}-${w.wave}`}
            columns={[
              { key: "w", header: "Wave", className: "min-w-[8.5rem]", cell: (w) => w.wave },
              { key: "n", header: "Offers", align: "right", cell: (w) => fmtCount(w.n) },
              { key: "b", header: "Base rate", align: "right", cell: (w) => fmtPct(w.base_rate) },
              { key: "l", header: "Lift", align: "right", cell: (w) => fmtRatio(w.top_decile_lift) },
            ]}
          />
        </Section>
        <Section id="buyers" title="Habitual versus new buyers" description="Test fold. Most purchases in the top deciles come from households that already buy private label in the category.">
          <DataTable
            caption="Base rate and lift for habitual and new private-label buyers"
            rows={planner.buyer_segments}
            rowKey={(s) => s.key}
            columns={[
              { key: "s", header: "Segment", className: "min-w-[9rem]", cell: (s) => s.display },
              { key: "n", header: "Offers", align: "right", cell: (s) => fmtCount(s.n) },
              { key: "b", header: "Base rate", align: "right", cell: (s) => fmtPct(s.base_rate) },
              { key: "l", header: "Lift", align: "right", cell: (s) => fmtRatio(s.top_decile_lift) },
            ]}
          />
        </Section>
      </div>

      <Caveat level="note" title="the margin is a scenario, not a measurement">
        Profit, costs and the share of purchases an offer adds are assumptions you set. Habitual buyers fill the top of the
        list and are the likeliest to buy anyway, so an offer may add less there than further down. Measuring that needs a
        randomised treatment and control design and real Bazaro cost inputs, which this project does not have.
      </Caveat>
    </div>
  );
}

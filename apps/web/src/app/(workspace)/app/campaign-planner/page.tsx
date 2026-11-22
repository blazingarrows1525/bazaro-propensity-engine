import type { Metadata } from "next";
import { Planner } from "@/components/dashboard/planner";
import { PageHeader, Panel, Period, Section } from "@/components/dashboard/layout";
import { Caveat, ProvenanceBadge } from "@/components/provenance/provenance";
import { WithheldPage } from "@/components/provenance/withheld";
import { DataTable } from "@/components/tables/data-table";
import { planner, WITHHELD } from "@/lib/data";
import { fmtCount, fmtPct, fmtRatio } from "@/lib/format";

export const metadata: Metadata = { title: "Campaign planner" };

export default function PlannerPage() {
  if (WITHHELD) {
    return (
      <WithheldPage
        eyebrow="Workspace · Target A"
        title="Campaign planner"
        badges={<ProvenanceBadge kind="real" detail="dunnhumby" />}
        description="A historical propensity scenario — not a causal estimate of coupon impact. It asks how many of the purchases that actually happened fell among the top-scored offers."
        contents={[
          "A slider over a curve precomputed in Python: offers selected, purchases among them, hit rate, share of purchases reached and lift against random targeting.",
          "Variation between campaign waves and between habitual and new buyers.",
          "No incremental purchases, margin or customer lists: those need a randomised experiment.",
        ]}
      />
    );
  }
  return (
    <div className="space-y-10">
      <PageHeader
        eyebrow="Workspace · Target A"
        title="Campaign planner"
        badges={<ProvenanceBadge kind="real" detail="dunnhumby" />}
        description="A historical scenario on the Target A test fold: if only the top-scored share of offers had been targeted, how many of the purchases that actually happened would have been among them?"
        meta={<Period>{planner.meta.evaluation_period}</Period>}
      />

      <Caveat title="historical propensity scenario">
        {planner.caveat} No campaign is sent and no customer list is produced. The numbers are purchases observed among the
        selected offers, not purchases a coupon would add.
      </Caveat>

      <Panel>
        <Planner curve={planner.curve} totals={planner.totals} />
      </Panel>

      <Section id="method" title="How the estimate is made">
        <p className="prose-measure text-sm text-muted-foreground">{planner.method}</p>
      </Section>

      <div className="grid grid-cols-1 gap-8 xl:grid-cols-2">
        <Section id="waves" title="Variation between campaign waves" description="Top-decile lift of LightGBM in each wave of the rolling-origin check. Lift is not a constant: plan with a range.">
          <DataTable
            caption="LightGBM top-decile lift by campaign wave"
            rows={planner.waves}
            rowKey={(w) => `${w.origin}-${w.wave}`}
            columns={[
              { key: "w", header: "Wave", cell: (w) => w.wave },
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
              { key: "s", header: "Segment", cell: (s) => s.display },
              { key: "n", header: "Offers", align: "right", cell: (s) => fmtCount(s.n) },
              { key: "b", header: "Base rate", align: "right", cell: (s) => fmtPct(s.base_rate) },
              { key: "l", header: "Lift", align: "right", cell: (s) => fmtRatio(s.top_decile_lift) },
            ]}
          />
        </Section>
      </div>

      <Caveat title="no margin estimate">
        This planner does not estimate revenue, margin or incremental purchases. That needs a randomised treatment and
        control design and real Bazaro cost and margin inputs, which this project does not have.
      </Caveat>
    </div>
  );
}

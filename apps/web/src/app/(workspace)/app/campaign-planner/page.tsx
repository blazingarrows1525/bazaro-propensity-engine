import type { Metadata } from "next";
import { ProvenanceBadge } from "@/components/provenance/provenance";
import { WithheldPage } from "@/components/provenance/withheld";
import { WITHHELD } from "@/lib/data";
import PlannerView from "@/views/campaign-planner";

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
  return <PlannerView />;
}

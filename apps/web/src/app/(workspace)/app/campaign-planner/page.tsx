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
          "The same for one offer at a time: every category with enough purchases in the test fold, ranked on its own.",
          "A margin scenario under four assumptions the reader sets, with the best list for each offer.",
          "Variation between campaign waves and between habitual and new buyers.",
          "No measured incremental purchases or margin, and no customer lists: those need a randomised experiment.",
        ]}
      />
    );
  }
  return <PlannerView />;
}

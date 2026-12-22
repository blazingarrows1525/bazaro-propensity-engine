import type { Metadata } from "next";
import { ProvenanceBadge } from "@/components/provenance/provenance";
import { HowTabs } from "@/components/shell/how-tabs";
import { WithheldPage } from "@/components/provenance/withheld";
import { WITHHELD } from "@/lib/data";
import ExplainabilityView from "@/views/explainability";

export const metadata: Metadata = { title: "What drives a score" };

export default function ExplainabilityPage() {
  if (WITHHELD) {
    return (
      <WithheldPage
        tabs={<HowTabs here="/app/explainability" />}
        eyebrow="How it works"
        title="What drives a score"
        badges={<ProvenanceBadge kind="real" detail="Target A" />}
        description="Per-score reasons are TreeSHAP contributions in the raw model's log-odds: a positive value raises the raw score, a negative one lowers it. They are not percentage points of the calibrated probability, and they explain the model, not customer behaviour."
        contents={[
          "Global importance (share of mean |SHAP|) and a beeswarm of direction of effect.",
          "An illustrative explanation of a demo feature vector built from aggregate medians — never a real household.",
          "Target B feature importance, labelled SYNTHETIC.",
        ]}
      />
    );
  }
  return <ExplainabilityView />;
}

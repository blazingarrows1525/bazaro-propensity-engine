import type { Metadata } from "next";
import { ProvenanceBadge } from "@/components/provenance/provenance";
import { WithheldPage } from "@/components/provenance/withheld";
import { WITHHELD } from "@/lib/data";
import DataExplorationView from "@/views/data-exploration";

export const metadata: Metadata = { title: "Data exploration (EDA)" };

export default function DataExplorationPage() {
  if (WITHHELD) {
    return (
      <WithheldPage
        eyebrow="Workspace"
        title="Data exploration"
        badges={<ProvenanceBadge kind="real" detail="aggregates only" />}
        description="The exploratory analysis (EDA) behind the modelling choices: who shops, what they buy, when, how campaigns were targeted and what predicts the next purchase."
        contents={[
          "An interactive dashboard of the real transactions: sales over time by department, and every hour of the week as a 3D city or a heatmap.",
          "Who shops, what they buy, how campaigns were targeted, and what predicts the next purchase, each with what it meant for the model.",
        ]}
      />
    );
  }
  return <DataExplorationView />;
}

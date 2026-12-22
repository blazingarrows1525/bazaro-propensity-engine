import type { Metadata } from "next";
import { ProvenanceBadge } from "@/components/provenance/provenance";
import { WithheldPage } from "@/components/provenance/withheld";
import { WITHHELD } from "@/lib/data";
import OverviewView from "@/views/overview";

export const metadata: Metadata = { title: "Overview" };

export default function OverviewPage() {
  if (WITHHELD) {
    return (
      <WithheldPage
        eyebrow="Workspace"
        title="Overview"
        description="Two separate prediction objectives: Target A is learned from real retail data (REAL); Target B is learned from a simulated membership programme (SYNTHETIC). Their results are never combined."
        badges={<><ProvenanceBadge kind="real" detail="Target A" /><ProvenanceBadge kind="synthetic" detail="Target B" /></>}
        contents={[
          "Target A (REAL, dunnhumby): out-of-time test metrics — PR-AUC over the base rate, top-decile lift, calibration error, base rate.",
          "Target B (SYNTHETIC): the same metrics on simulated membership labels, in a separate, labelled panel.",
          "Caveats: propensity is not uplift; US grocery data with relative days; one campaign type dominates the test; Target B is simulated.",
        ]}
      />
    );
  }
  return <OverviewView />;
}

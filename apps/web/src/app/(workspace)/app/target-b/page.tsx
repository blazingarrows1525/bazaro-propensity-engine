import type { Metadata } from "next";
import { ProvenanceBadge, SyntheticBanner } from "@/components/provenance/provenance";
import { WithheldPage } from "@/components/provenance/withheld";
import { WITHHELD } from "@/lib/data";
import TargetBView from "@/views/target-b";

export const metadata: Metadata = { title: "Target B — membership (SYNTHETIC)" };

export default function TargetBPage() {
  if (WITHHELD) {
    return (
      <WithheldPage
        eyebrow="Workspace · Target B · SYNTHETIC"
        title="Target B — membership (SYNTHETIC)"
        badges={<ProvenanceBadge kind="synthetic" />}
        description="Will an eligible non-member join Bazaro Plus within 90 days of a scoring day — in a simulated membership programme built on real dunnhumby households? Membership events and labels are SYNTHETIC; they are not evidence about real signups."
        extra={<SyntheticBanner />}
        contents={[
          "Why the labels are synthetic, and the provenance of each layer.",
          "The simulation design: eligibility, scoring every 28 days, 90-day horizon, synthetic offers, hidden household taste, fixed seed.",
          "Simulated membership status, signup rates by scoring day and models on the SYNTHETIC test fold with bootstrap intervals.",
          "Whether the model recovers the generator's drivers, 20 integrity checks and the limitations.",
        ]}
      />
    );
  }
  return <TargetBView />;
}

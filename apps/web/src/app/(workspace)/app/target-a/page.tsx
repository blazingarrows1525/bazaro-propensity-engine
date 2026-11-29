import type { Metadata } from "next";
import { ProvenanceBadge } from "@/components/provenance/provenance";
import { WithheldPage } from "@/components/provenance/withheld";
import { WITHHELD } from "@/lib/data";
import TargetAView from "@/views/target-a";

export const metadata: Metadata = { title: "Target A — premium trade-up" };

export default function TargetAPage() {
  if (WITHHELD) {
    return (
      <WithheldPage
        eyebrow="Workspace · Target A"
        title="Target A — premium trade-up"
        badges={<ProvenanceBadge kind="real" detail="dunnhumby" />}
        description="Will a household buy a private-label product in the promoted category in the 30 days [C, C+30) after coupon exposure? Private label is a proxy for premium; the official premium definition is still an open decision (D-23)."
        contents={[
          "Definition, observation counts, censoring and the purged chronological split.",
          "Dummy, logistic regression and LightGBM compared on the out-of-time test fold.",
          "Lift by decile, cumulative capture, precision–recall curve and calibration, each with a data table.",
          "Habitual versus new private-label buyers, campaign waves and a rolling-origin check over three origins.",
          "Premium-definition sensitivity (validation fold only) and the TypeA campaign-concentration caveat.",
        ]}
      />
    );
  }
  return <TargetAView />;
}

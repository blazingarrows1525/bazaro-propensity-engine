import type { Metadata } from "next";
import { ProvenanceBadge } from "@/components/provenance/provenance";
import { WithheldPage } from "@/components/provenance/withheld";
import { WITHHELD } from "@/lib/data";
import TargetAView from "@/views/target-a";

export const metadata: Metadata = { title: "Coupon model" };

export default function TargetAPage() {
  if (WITHHELD) return <WithheldPage title="Coupon model" ground="sky" cast={["milk", "cheese", "bread"]} badge={<ProvenanceBadge kind="real" detail="data" />} description="Who will buy our own brand in the next 30 days? The model gives every household a chance and puts the best ones first." />;
  return <TargetAView />;
}

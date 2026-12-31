import type { Metadata } from "next";
import { ProvenanceBadge, SyntheticBanner } from "@/components/provenance/provenance";
import { WithheldPage } from "@/components/provenance/withheld";
import { WITHHELD } from "@/lib/data";
import TargetBView from "@/views/target-b";

export const metadata: Metadata = { title: "Membership test (SYNTHETIC)" };

export default function TargetBPage() {
  if (WITHHELD) return <WithheldPage title="Membership test" synthetic ground="rose" cast={["cereal", "juice", "ice-cream"]} badge={<ProvenanceBadge kind="synthetic" />} description="Who would join a Bazaro club? The shop has no club yet, so we simulated one." extra={<SyntheticBanner />} />;
  return <TargetBView />;
}

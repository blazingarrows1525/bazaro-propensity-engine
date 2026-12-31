import type { Metadata } from "next";
import { ProvenanceBadge } from "@/components/provenance/provenance";
import { WithheldPage } from "@/components/provenance/withheld";
import { WITHHELD } from "@/lib/data";
import PlannerView from "@/views/campaign-planner";

export const metadata: Metadata = { title: "Plan a campaign" };

export default function PlannerPage() {
  if (WITHHELD) return <WithheldPage title="Plan a campaign" ground="salmon" cast={["soda", "milk", "bread"]} badge={<ProvenanceBadge kind="real" detail="data" />} description="How many offers should we send? Fewer than you think." />;
  return <PlannerView />;
}

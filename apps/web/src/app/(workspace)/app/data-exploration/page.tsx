import type { Metadata } from "next";
import { ProvenanceBadge } from "@/components/provenance/provenance";
import { WithheldPage } from "@/components/provenance/withheld";
import { WITHHELD } from "@/lib/data";
import DataExplorationView from "@/views/data-exploration";

export const metadata: Metadata = { title: "Shopping data" };

export default function DataExplorationPage() {
  if (WITHHELD) return <WithheldPage title="Shopping data" ground="mint" cast={["eggs", "potatoes", "soda"]} badge={<ProvenanceBadge kind="real" detail="data" />} description="What shoppers buy, who brings the money, and which coupons work." />;
  return <DataExplorationView />;
}

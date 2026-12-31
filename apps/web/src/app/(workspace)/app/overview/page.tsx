import type { Metadata } from "next";
import { ProvenanceBadge } from "@/components/provenance/provenance";
import { WithheldPage } from "@/components/provenance/withheld";
import { WITHHELD } from "@/lib/data";
import OverviewView from "@/views/overview";

export const metadata: Metadata = { title: "Overview" };

export default function OverviewPage() {
  if (WITHHELD) return <WithheldPage title="The shop on one page" ground="leaf" cast={["milk", "cheese", "bread"]} badge={<ProvenanceBadge kind="real" detail="data" />} description="Two years of real shopping by US households." />;
  return <OverviewView />;
}

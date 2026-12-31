import type { Metadata } from "next";
import { ProvenanceBadge } from "@/components/provenance/provenance";
import { WithheldPage } from "@/components/provenance/withheld";
import { WITHHELD } from "@/lib/data";
import DataExplorationView from "@/views/data-exploration";

export const metadata: Metadata = { title: "Shopping data (EDA)" };

export default function DataExplorationPage() {
  if (WITHHELD) return <WithheldPage title="Shopping data (EDA)" ground="mint" cast={["eggs", "potatoes", "soda"]} badge={<ProvenanceBadge kind="real" detail="data" />} description="Five questions to the data before we built the model." />;
  return <DataExplorationView />;
}

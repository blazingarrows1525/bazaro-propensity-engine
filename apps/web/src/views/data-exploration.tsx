/**
 * The full shopping data page (the EDA), rendered only when BAZARO_DATA_PUBLICATION is "full". In withheld builds
 * next.config.ts aliases this module to views/withheld.tsx, so the chart code it imports never enters the public
 * build (F-11).
 */
import { PageHeader } from "@/components/dashboard/layout";
import { EdaDashboard } from "@/components/eda/dashboard";
import { ProvenanceBadge } from "@/components/provenance/provenance";
import { eda } from "@/lib/data";

export default function DataExplorationView() {
  return (
    <div className="space-y-6">
      <PageHeader title="Shopping data (EDA)" ground="mint" cast={["eggs", "potatoes", "soda"]} badge={<ProvenanceBadge kind="real" detail="data" />} description="Five questions to the data before we built the model. Choose a department, and the charts follow." />
      <EdaDashboard eda={eda} />
    </div>
  );
}

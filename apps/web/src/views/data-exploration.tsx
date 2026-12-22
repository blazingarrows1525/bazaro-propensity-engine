/**
 * The interactive EDA, rendered only when BAZARO_DATA_PUBLICATION is "full"; withheld builds alias this module
 * and its data to stubs (next.config.ts). Every number comes from eda.json: aggregates over many households that
 * src/bazaro/eda_cube.py computes from the raw tables (tests/analysis/test_eda_cube.py holds them to the
 * published findings in docs/analysis/EDA_FINDINGS.md).
 */
import { PageHeader, Period } from "@/components/dashboard/layout";
import { EdaDashboard } from "@/components/eda/dashboard";
import { Caveat, ProvenanceBadge } from "@/components/provenance/provenance";
import { eda } from "@/lib/data";

export default function DataExplorationView() {
  return (
    <div className="space-y-10">
      <PageHeader
        eyebrow="Workspace"
        title="Shopping data"
        ground="mint"
        cast={["eggs", "potatoes", "soda"]}
        badges={<ProvenanceBadge kind="real" detail="aggregates only" />}
        description="Two years of real receipts. Choose a department and every chart follows."
        meta={<Period>Relative days 1–711 (102 weeks), US dollars</Period>}
      />
      <div className="grid gap-4 lg:grid-cols-2">
        <Caveat title="patterns, not causes">No chart here shows that a campaign, or an earlier purchase, caused the next one.</Caveat>
        <Caveat level="note" title="weekdays are inferred">
          dunnhumby does not state dates or weekdays. They are worked out from the two holiday seasons in the data, and the year is not known.
        </Caveat>
      </div>
      <EdaDashboard eda={eda} />
    </div>
  );
}

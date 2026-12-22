import type { Metadata } from "next";
import { LineageDiagram } from "@/components/diagrams/lineage";
import { WithheldPage } from "@/components/provenance/withheld";
import { HowTabs } from "@/components/shell/how-tabs";
import { WITHHELD } from "@/lib/data";
import DataQualityView from "@/views/data-quality";

export const metadata: Metadata = { title: "Data checks" };

export default function DataQualityPage() {
  if (WITHHELD) {
    return (
      <WithheldPage
        tabs={<HowTabs here="/app/data-quality" />}
        eyebrow="How it works"
        title="Data checks"
        description="Aggregate evidence about the source data and the canonical layer. No raw rows or household records are part of this site in any build."
        extra={<LineageDiagram />}
        contents={[
          "Source dataset context: a US grocer, relative day numbers, US dollars.",
          "Canonical tables with row counts, keys, duplicate keys and empty cells, and 23 integrity checks.",
          "Cleaning decisions and feature missingness.",
        ]}
      />
    );
  }
  return <DataQualityView />;
}

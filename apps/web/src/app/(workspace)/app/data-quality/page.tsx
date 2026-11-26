import type { Metadata } from "next";
import { CheckCircle2, CircleX } from "lucide-react";
import { Metric, MetricGrid, PageHeader, Panel, Period, Section } from "@/components/dashboard/layout";
import { LineageDiagram } from "@/components/diagrams/lineage";
import { ProvenanceBadge } from "@/components/provenance/provenance";
import { WithheldPage } from "@/components/provenance/withheld";
import { DataTable } from "@/components/tables/data-table";
import { dataQuality, WITHHELD } from "@/lib/data";
import { fmtCount, fmtPct } from "@/lib/format";

export const metadata: Metadata = { title: "Data quality" };

export default function DataQualityPage() {
  if (WITHHELD) {
    return (
      <WithheldPage
        eyebrow="Trust & operations"
        title="Data quality and provenance"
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
  const d = dataQuality;
  const totalRows = d.tables.reduce((s, t) => s + (t.rows ?? 0), 0);
  return (
    <div className="space-y-12">
      <PageHeader
        eyebrow="Trust & operations"
        title="Data quality and provenance"
        badges={<ProvenanceBadge kind="real" detail="aggregates only" />}
        description="Aggregate evidence about the source data and the canonical layer. No raw rows or household records are shown or shipped with this site."
        meta={<Period>{d.dataset.days}</Period>}
      />

      <Section id="source" title="Source dataset">
        <Panel className="text-sm">
          <dl className="grid gap-x-4 gap-y-2 sm:grid-cols-[10rem_1fr]">
            <dt className="font-medium">Dataset</dt><dd>{d.dataset.name}</dd>
            <dt className="font-medium">Geography</dt><dd>{d.dataset.geography}</dd>
            <dt className="font-medium">Currency</dt><dd>{d.dataset.currency} (source-data context, not Bazaro or INR economics)</dd>
            <dt className="font-medium">Time</dt><dd>{d.dataset.days}</dd>
            <dt className="font-medium">Licence</dt><dd>{d.dataset.licence_note}</dd>
          </dl>
        </Panel>
        <MetricGrid>
          <Metric label="Canonical tables" value={fmtCount(d.summary.total_canonical_tables)} />
          <Metric label="Rows across tables" value={fmtCount(totalRows)} />
          <Metric label="Integrity checks" value={`${d.summary.checks_run - d.summary.checks_failed} / ${d.summary.checks_run}`} note={d.summary.all_passed ? "all passed" : "failures present"} />
          <Metric label="Leakage audit" value={d.leakage_audit.all_invariant ? "Invariant" : "Changed"} note={`cutoffs ${d.leakage_audit.cutoffs.join(", ")}`} />
        </MetricGrid>
      </Section>

      <Section id="lineage" title="Lineage">
        <LineageDiagram />
      </Section>

      <Section id="tables" title="Canonical tables" description="Row counts, primary keys, duplicate keys and empty cells from the build's cleaning report.">
        <DataTable
          caption="Canonical layer: tables and key checks"
          rows={d.tables}
          rowKey={(t) => t.table}
          columns={[
            { key: "t", header: "Table", cell: (t) => <code>{t.table}</code> },
            { key: "r", header: "Rows", align: "right", cell: (t) => fmtCount(t.rows) },
            { key: "c", header: "Columns", align: "right", cell: (t) => t.columns },
            { key: "k", header: "Primary key", cell: (t) => (t.primary_key ? <code>{t.primary_key}</code> : "—") },
            { key: "d", header: "Duplicate keys", align: "right", cell: (t) => fmtCount(t.duplicate_keys) },
            { key: "n", header: "Empty cells", align: "right", cell: (t) => fmtCount(t.null_cells) },
          ]}
        />
      </Section>

      <Section id="checks" title={`Integrity checks (${d.checks.filter((c) => c.passed).length} of ${d.checks.length} passed)`}>
        <ul className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
          {d.checks.map((c) => (
            <li key={c.check} className="flex gap-2">
              {c.passed ? <CheckCircle2 aria-hidden className="mt-0.5 size-4 shrink-0 text-success" /> : <CircleX aria-hidden className="mt-0.5 size-4 shrink-0 text-danger" />}
              <span className="min-w-0 [overflow-wrap:anywhere]">
                <span className="sr-only">{c.passed ? "Passed: " : "Failed: "}</span>
                {c.check}
                {c.detail ? <span className="text-muted-foreground"> — {c.detail}</span> : null}
              </span>
            </li>
          ))}
        </ul>
      </Section>

      <Section id="cleaning" title="Cleaning decisions">
        <DataTable
          caption="Observations kept verbatim, with the reason"
          rows={d.observations}
          rowKey={(o) => o.observation}
          columns={[
            { key: "o", header: "Observation", cell: (o) => o.observation },
            { key: "n", header: "Rows", align: "right", cell: (o) => fmtCount(o.count) },
            { key: "p", header: "Share of lines", align: "right", cell: (o) => `${o.pct}%` },
            { key: "d", header: "Decision", cell: (o) => o.note },
          ]}
        />
      </Section>

      <Section
        id="missing"
        title="Feature missingness (Target A)"
        description={`Missing values are informative, not errors: ${fmtPct(d.feature_missingness.no_commodity_history_rate)} of observations have no history in the target category, so ratios there are missing rather than zero.`}
      >
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <DataTable
            caption="Missing-value rate by feature family"
            rows={d.feature_missingness.by_family}
            rowKey={(f) => f.family}
            columns={[
              { key: "f", header: "Family", cell: (f) => <code>{f.family}_</code> },
              { key: "n", header: "Features", align: "right", cell: (f) => f.features },
              { key: "m", header: "Mean missing", align: "right", cell: (f) => fmtPct(f.mean_null_rate) },
              { key: "x", header: "Max missing", align: "right", cell: (f) => fmtPct(f.max_null_rate) },
            ]}
          />
          <DataTable
            caption="Features with the highest missing-value rate"
            rows={d.feature_missingness.highest}
            rowKey={(f) => f.feature}
            columns={[
              { key: "f", header: "Feature", cell: (f) => <code>{f.feature}</code> },
              { key: "m", header: "Missing", align: "right", cell: (f) => fmtPct(f.null_rate) },
            ]}
          />
        </div>
      </Section>
    </div>
  );
}

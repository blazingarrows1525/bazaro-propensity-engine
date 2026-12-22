/**
 * The full data checks page, rendered only when BAZARO_DATA_PUBLICATION is "full". In withheld builds
 * next.config.ts aliases this module to views/withheld.tsx, so the chart code it imports never enters the
 * public build (F-11).
 */
import { Check, X } from "lucide-react";
import { BarList } from "@/components/charts/bar-list";
import { ValueTowers } from "@/components/charts/value-towers";
import { CheckList } from "@/components/dashboard/check-list";
import { Finding, Fold } from "@/components/dashboard/finding";
import { PageHeader, Panel, Period, Section } from "@/components/dashboard/layout";
import { LineageDiagram } from "@/components/diagrams/lineage";
import { ProvenanceBadge } from "@/components/provenance/provenance";
import { HowTabs } from "@/components/shell/how-tabs";
import { DataTable } from "@/components/tables/data-table";
import { dataQuality } from "@/lib/data";
import { FAMILY_NAMES as FAMILIES, featureName } from "@/lib/feature-names";
import { fmtCount, fmtPct } from "@/lib/format";

const TABLES: Record<string, string> = {
  dim_product: "Products", dim_customer: "Households", dim_store: "Stores", dim_calendar: "Days", dim_campaign: "Campaigns", dim_coupon: "Coupons",
  fact_transaction_line: "Receipt lines", fact_campaign_exposure: "Campaigns received", bridge_coupon_product: "Coupons and their products", fact_coupon_redemption: "Coupons used", fact_membership: "Memberships (none in the source)", fact_promotion: "Weekly promotions",
};

export default function DataQualityView() {
  const d = dataQuality;
  const rows = d.tables.reduce((s, t) => s + (t.rows ?? 0), 0);
  const passed = d.checks.filter((c) => c.passed).length;
  const gaps = d.feature_missingness;
  return (
    <div className="space-y-14">
      <HowTabs here="/app/data-quality" />
      <PageHeader
        eyebrow="How it works"
        title="Data checks"
        ground="mint"
        cast={["peas", "cereal", "potatoes"]}
        badges={<ProvenanceBadge kind="real" detail="aggregates only" />}
        description="Where the numbers come from, and what was checked before a model saw them. No raw rows or household records are shown or shipped with this site."
        meta={<Period>{d.dataset.days}</Period>}
      />

      <Section id="lineage" title="Where every number comes from">
        <LineageDiagram />
      </Section>

      <Section id="checks" title={`${passed} of ${d.checks.length} integrity checks passed`}>
        <Panel className="space-y-5">
          <p aria-hidden className="flex flex-wrap gap-2">
            {d.checks.map((c) => (
              <span key={c.check} title={c.check} className={c.passed ? "grid size-9 place-items-center rounded-lg bg-success-tint text-success" : "grid size-9 place-items-center rounded-lg bg-danger-tint text-danger"}>
                {c.passed ? <Check strokeWidth={3} className="size-5" /> : <X strokeWidth={3} className="size-5" />}
              </span>
            ))}
          </p>
          <p className="max-w-3xl text-pretty">
            <strong>Nothing leaks from the future:</strong> when every row on or after the cutoff was altered, the features {d.leakage_audit.all_invariant ? "did not change" : "CHANGED"} (cutoffs {d.leakage_audit.cutoffs.join(", ")}).
          </p>
          <Fold label="Read all of them" always>
            <div className="mt-3">
              <CheckList checks={d.checks} />
            </div>
          </Fold>
        </Panel>
      </Section>

      <Finding
        id="missing"
        title={`A gap says something: ${fmtPct(gaps.no_commodity_history_rate, 0)} had never bought the category`}
        text={<p>How much is missing in each kind of model input. Without a first purchase there is no ratio to compute, so it stays missing rather than zero.</p>}
        badge={<ProvenanceBadge kind="real" detail="Target A" />}
        table={
          <>
            <DataTable
              caption="Missing-value rate by feature family"
              dense
              rows={gaps.by_family}
              rowKey={(f) => f.family}
              columns={[
                { key: "f", header: "Family", cell: (f) => <>{FAMILIES[f.family] ?? f.family} <code>{f.family}_</code></> },
                { key: "n", header: "Features", align: "right", cell: (f) => f.features },
                { key: "m", header: "Mean missing", align: "right", cell: (f) => fmtPct(f.mean_null_rate) },
                { key: "x", header: "Max missing", align: "right", cell: (f) => fmtPct(f.max_null_rate) },
              ]}
            />
            <DataTable
              caption="Features with the highest missing-value rate"
              dense
              rows={gaps.highest}
              rowKey={(f) => f.feature}
              columns={[
                { key: "n", header: "Input", cell: (f) => featureName(f.feature) },
                { key: "f", header: "Name in the code", cell: (f) => <code>{f.feature}</code> },
                { key: "m", header: "Missing", align: "right", cell: (f) => fmtPct(f.null_rate) },
              ]}
            />
          </>
        }
      >
        <ValueTowers
          low
          ground="salmon"
          label={`Share of missing values by kind of model input, on average and for the worst input: ${gaps.by_family.map((f) => `${FAMILIES[f.family] ?? f.family} ${fmtPct(f.mean_null_rate, 0)} and ${fmtPct(f.max_null_rate, 0)}`).join(", ")}.`}
          rows={["Worst input", "Average"]}
          cols={gaps.by_family.map((f) => FAMILIES[f.family] ?? f.family)}
          values={[gaps.by_family.map((f) => f.max_null_rate), gaps.by_family.map((f) => f.mean_null_rate)]}
          unit="pct0"
          top={1}
          notes={["worst input", "on average"].map((k) => gaps.by_family.map((f) => `missing, ${FAMILIES[f.family] ?? f.family}, ${k}`))}
          more={[0, 1].map(() => gaps.by_family.map((f) => `${f.features} inputs`))}
        />
      </Finding>

      <Section id="tables" title={`${(rows / 1e6).toFixed(1)} million rows in ${d.summary.total_canonical_tables} clean tables`}>
        <Panel className="space-y-5">
          <BarList data={[...d.tables].sort((x, y) => (y.rows ?? 0) - (x.rows ?? 0)).map((t) => ({ label: TABLES[t.table] ?? t.table, value: t.rows ?? 0 }))} valueFormat="count" tone="a" code={false} />
          <Fold label="Keys and empty cells" always>
            <div className="mt-3">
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
            </div>
          </Fold>
        </Panel>
        <Fold label="About the source, and what was left as it is" big always>
          <div className="mt-4 space-y-5">
            <Panel>
              <dl className="grid gap-x-6 gap-y-2.5 sm:grid-cols-[10rem_1fr]">
                <dt className="font-semibold">Dataset</dt><dd>{d.dataset.name}</dd>
                <dt className="font-semibold">Geography</dt><dd>{d.dataset.geography}</dd>
                <dt className="font-semibold">Currency</dt><dd>{d.dataset.currency} (source-data context, not Bazaro or INR economics)</dd>
                <dt className="font-semibold">Time</dt><dd>{d.dataset.days}</dd>
                <dt className="font-semibold">Licence</dt><dd>{d.dataset.licence_note}</dd>
              </dl>
            </Panel>
            <DataTable
              caption="Observations kept verbatim, with the reason"
              rows={d.observations}
              rowKey={(o) => o.observation}
              columns={[
                { key: "o", header: "Observation", cell: (o) => o.observation },
                { key: "n", header: "Rows", align: "right", cell: (o) => fmtCount(o.count) },
                { key: "p", header: "Share of lines", align: "right", cell: (o) => `${o.pct}%` },
                { key: "d", header: "Decision", className: "min-w-[18rem]", cell: (o) => o.note },
              ]}
            />
          </div>
        </Fold>
      </Section>
    </div>
  );
}

import type { Metadata } from "next";
import { PageHeader, Panel, Section } from "@/components/dashboard/layout";
import { ModelStatusPanel } from "@/components/system/model-status";
import { DataTable } from "@/components/tables/data-table";
import { exportIndex } from "@/lib/data";
import { fmtTimestamp } from "@/lib/format";
import pkg from "../../../../../package.json";

export const metadata: Metadata = { title: "System health" };

export default function SystemPage() {
  const docs = Object.entries(exportIndex.documents);
  return (
    <div className="space-y-12">
      <PageHeader
        eyebrow="Trust & operations"
        title="System health"
        description="What is running, which models the API has loaded, and which versions they are. Versions appear only when the API has checked the bundle against the artifact manifest."
      />

      <Section id="api" title="Scoring API (live)" description="Checked through the web service's server-side BFF; the browser never talks to the API directly.">
        <Panel>
          <ModelStatusPanel detailed />
        </Panel>
      </Section>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
        <Section id="web" title="Web application">
          <Panel className="text-sm">
            <dl className="grid gap-x-4 gap-y-2 sm:grid-cols-[11rem_1fr]">
              <dt className="font-medium">Frontend</dt>
              <dd>{pkg.name} {pkg.version} · Next.js {pkg.dependencies.next}</dd>
              <dt className="font-medium">Built</dt>
              <dd>{fmtTimestamp(process.env.BAZARO_WEB_BUILT_AT)}</dd>
              <dt className="font-medium">Runtime</dt>
              <dd>Docker (local) is the official v1 runtime; the API URL is configured on the server only.</dd>
            </dl>
          </Panel>
        </Section>
        <Section id="export" title="Aggregate report export">
          <Panel className="space-y-3 text-sm">
            <p>
              Generated {fmtTimestamp(exportIndex.meta.generated_at)} by <code>scripts/export_web_data.py</code>. Model versions recorded in
              the export: Target A v{exportIndex.models.target_a?.version ?? "—"}, Target B v{exportIndex.models.target_b?.version ?? "—"}.
            </p>
            <DataTable
              caption="Documents in the export"
              dense
              rows={docs}
              rowKey={([k]) => k}
              columns={[
                { key: "d", header: "Document", cell: ([k]) => <code>{k}</code> },
                { key: "p", header: "Provenance", cell: ([, v]) => v },
              ]}
            />
          </Panel>
        </Section>
      </div>

      <Section id="help" title="If something is not working">
        <ul className="list-disc space-y-1.5 pl-5 text-sm">
          <li><strong>API unreachable:</strong> run <code>docker compose ps</code> and check that <code>api</code> is healthy; <code>docker compose logs api</code> shows why a model did not load.</li>
          <li><strong>Degraded:</strong> a model bundle is missing, or it does not match <code>artifacts/models/MANIFEST.json</code>. Rebuild it with the pipeline, or restore the matching bundle.</li>
          <li><strong>Analytics-only build:</strong> no API is configured on purpose. Every analytics page still works; live scoring needs the local Docker build.</li>
        </ul>
      </Section>
    </div>
  );
}

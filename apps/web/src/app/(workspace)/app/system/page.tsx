import type { Metadata } from "next";
import { PageHeader, Panel, Section } from "@/components/dashboard/layout";
import { ModelStatusPanel } from "@/components/system/model-status";
import { TryApi } from "@/components/system/try-api";
import { DataTable } from "@/components/tables/data-table";
import { NotConfiguredState } from "@/components/feedback/states";
import { exportIndex, WITHHELD } from "@/lib/data";
import { LIVE_DEPLOYMENT, PUBLIC_DEPLOYMENT } from "@/lib/deployment";
import { fmtTimestamp } from "@/lib/format";
import pkg from "../../../../../package.json";

export const metadata: Metadata = { title: "System health" };

export default function SystemPage() {
  if (PUBLIC_DEPLOYMENT) return <PublicSystem />;
  const docs = Object.entries(exportIndex.documents);
  return (
    <div className="space-y-14">
      <PageHeader
        eyebrow="Trust & operations"
        title="System health"
        ground="lilac"
        cast={["juice", "wrap", "peas"]}
        description="What is running, which models the API has loaded, and which versions they are. Versions appear only when the API has checked the bundle against the artifact manifest."
      />

      <Section
        id="api"
        title="Scoring API (live)"
        description={
          LIVE_DEPLOYMENT
            ? "On this public site the scoring API is the web service itself: it runs a sealed copy of both models on the server. The browser reaches it only through the server-side routes."
            : "Checked through the web service's server-side BFF; the browser never talks to the API directly."
        }
      >
        <Panel>
          <ModelStatusPanel detailed />
        </Panel>
      </Section>

      <Section id="call" title="Call it yourself" description="Three addresses, no key needed. Each answer names its model version and says whether the data behind it is real or simulated.">
        <TryApi />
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
              <dd>
                {LIVE_DEPLOYMENT
                  ? "Public deployment with live scoring. The models ship encrypted and are opened on the server with a key held only in the hosting environment; their answers were checked against the FastAPI service on real rows before release. Docker (local) remains the official v1 runtime."
                  : "Docker (local) is the official v1 runtime; the API URL is configured on the server only."}
              </dd>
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
        {LIVE_DEPLOYMENT ? (
          <ul className="list-disc space-y-1.5 pl-5 text-sm">
            <li><strong>Degraded:</strong> the server could not open the sealed model file, usually because the model key is missing or does not match the file. No score is produced until it is fixed.</li>
            <li><strong>Analytics-only:</strong> this build has no model key. Every analytics page still works.</li>
            <li>The same scores come from the local Docker build, where the FastAPI service holds the models.</li>
          </ul>
        ) : (
        <ul className="list-disc space-y-1.5 pl-5 text-sm">
          <li><strong>API unreachable:</strong> run <code>docker compose ps</code> and check that <code>api</code> is healthy; <code>docker compose logs api</code> shows why a model did not load.</li>
          <li><strong>Degraded:</strong> a model bundle is missing, or it does not match <code>artifacts/models/MANIFEST.json</code>. Rebuild it with the pipeline, or restore the matching bundle.</li>
          <li><strong>Analytics-only build:</strong> no API is configured on purpose. Every analytics page still works; live scoring needs the local Docker build.</li>
        </ul>
        )}
      </Section>
    </div>
  );
}

function PublicSystem() {
  return (
    <div className="space-y-12">
      <PageHeader
        eyebrow="Trust & operations"
        title="System health"
        description="Public analytics-only deployment — live model scoring is disabled."
      />
      <NotConfiguredState>
        This site is the public build of a research prototype. It has no connection to the FastAPI scoring service, contains no
        model files and makes no API calls. Model status and versions are shown only in the local Docker build.
      </NotConfiguredState>
      <Section id="web" title="Web application">
        <Panel className="text-sm">
          <dl className="grid gap-x-4 gap-y-2 sm:grid-cols-[11rem_1fr]">
            <dt className="font-medium">Frontend</dt>
            <dd>{pkg.name} {pkg.version} · Next.js {pkg.dependencies.next}</dd>
            <dt className="font-medium">Built</dt>
            <dd>{fmtTimestamp(process.env.BAZARO_WEB_BUILT_AT)}</dd>
            <dt className="font-medium">Mode</dt>
            <dd>Public deployment; live scoring disabled</dd>
            <dt className="font-medium">Dataset-derived results</dt>
            <dd>{WITHHELD ? "Withheld in this build pending the data owner's permission" : "Included (aggregate export)"}</dd>
          </dl>
        </Panel>
      </Section>
    </div>
  );
}

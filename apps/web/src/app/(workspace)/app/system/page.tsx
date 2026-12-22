import type { Metadata } from "next";
import { Fold } from "@/components/dashboard/finding";
import { PageHeader, Panel, Section } from "@/components/dashboard/layout";
import { HowTabs } from "@/components/shell/how-tabs";
import { ModelStatusPanel } from "@/components/system/model-status";
import { TryApi } from "@/components/system/try-api";
import { DataTable } from "@/components/tables/data-table";
import { NotConfiguredState } from "@/components/feedback/states";
import { exportIndex, WITHHELD } from "@/lib/data";
import { LIVE_DEPLOYMENT, PUBLIC_DEPLOYMENT } from "@/lib/deployment";
import { fmtTimestamp } from "@/lib/format";
import pkg from "../../../../../package.json";

export const metadata: Metadata = { title: "System" };

export default function SystemPage() {
  if (PUBLIC_DEPLOYMENT) return <PublicSystem />;
  const docs = Object.entries(exportIndex.documents);
  return (
    <div className="space-y-14">
      <HowTabs here="/app/system" />
      <PageHeader
        eyebrow="How it works"
        title="System"
        ground="sky"
        cast={["juice", "wrap", "peas"]}
        description="What is running, which models it holds, and how to call them."
      />

      <Section
        id="api"
        title="Is scoring up?"
        description={
          LIVE_DEPLOYMENT
            ? "On this public site the web service itself runs a sealed copy of both models. The browser reaches it only through the server-side routes."
            : "The state of the local FastAPI service, checked through the web service. The browser never talks to it directly."
        }
      >
        <Panel>
          <ModelStatusPanel detailed />
        </Panel>
      </Section>

      <Section id="call" title="Call it yourself" description="Three addresses, no key needed. Each answer names its model version and says whether the data behind it is real or simulated.">
        <TryApi />
      </Section>

      <Section id="web" title="Behind the scenes">
        <Fold label="Versions of the site and its data" big always>
          <Panel className="mt-4 space-y-5">
            <dl className="grid gap-x-6 gap-y-2.5 sm:grid-cols-[10rem_1fr]">
              <dt className="font-semibold">Front end</dt>
              <dd>{pkg.name} {pkg.version}, Next.js {pkg.dependencies.next}, built {fmtTimestamp(process.env.BAZARO_WEB_BUILT_AT)}</dd>
              <dt className="font-semibold">Runtime</dt>
              <dd>
                {LIVE_DEPLOYMENT
                  ? "Public deployment with live scoring. The models ship encrypted and are opened on the server with a key held only in the hosting environment; their answers were checked against the FastAPI service on real rows before release. Docker (local) remains the official v1 runtime."
                  : "Docker (local) is the official v1 runtime; the API URL is configured on the server only."}
              </dd>
              <dt className="font-semibold">Data export</dt>
              <dd>
                Generated {fmtTimestamp(exportIndex.meta.generated_at)} by <code>scripts/export_web_data.py</code>. Models recorded in it: Target A v{exportIndex.models.target_a?.version ?? "—"}, Target B v{exportIndex.models.target_b?.version ?? "—"}.
              </dd>
            </dl>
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
        </Fold>
        <Fold label="If something is not working" big always>
          {LIVE_DEPLOYMENT ? (
            <ul className="mt-4 max-w-3xl list-disc space-y-1.5 pl-5">
              <li><strong>Degraded:</strong> the server could not open the sealed model file, usually because the model key is missing or does not match the file. No score is produced until it is fixed.</li>
              <li><strong>Analytics-only:</strong> this build has no model key. Every analytics page still works.</li>
              <li>The same scores come from the local Docker build, where the FastAPI service holds the models.</li>
            </ul>
          ) : (
            <ul className="mt-4 max-w-3xl list-disc space-y-1.5 pl-5">
              <li><strong>API unreachable:</strong> run <code>docker compose ps</code> and check that <code>api</code> is healthy; <code>docker compose logs api</code> shows why a model did not load.</li>
              <li><strong>Degraded:</strong> a model bundle is missing, or it does not match <code>artifacts/models/MANIFEST.json</code>. Rebuild it with the pipeline, or restore the matching bundle.</li>
              <li><strong>Analytics-only build:</strong> no API is configured on purpose. Every analytics page still works; live scoring needs the local Docker build.</li>
            </ul>
          )}
        </Fold>
      </Section>
    </div>
  );
}

function PublicSystem() {
  return (
    <div className="space-y-12">
      <HowTabs here="/app/system" />
      <PageHeader
        eyebrow="How it works"
        title="System"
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

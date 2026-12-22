"use client";

import { CheckCircle2, CircleDashed, CircleX, RefreshCw } from "lucide-react";
import { describeHealth, useHealth } from "@/components/shell/api-status";
import { NotConfiguredState, Skeleton, UnreachableState } from "@/components/feedback/states";
import { ScrollRegion } from "@/components/tables/scroll-region";
import { Button } from "@/components/ui/button";
import { LIVE_DEPLOYMENT, PUBLIC_DEPLOYMENT } from "@/lib/deployment";
import { fmtTimestamp } from "@/lib/format";
import type { ModelState } from "@/lib/schemas/api";
import { cn } from "@/lib/utils";

const TARGET_LABEL: Record<string, { name: string; kind: string }> = {
  target_a: { name: "Own-brand model", kind: "Target A, REAL" },
  target_b: { name: "Membership model", kind: "Target B, SYNTHETIC" },
};

type Verdict = { ok: boolean; text: string };
const loaded = (m: ModelState): Verdict => ({ ok: m.loaded, text: m.loaded ? "loaded" : "not loaded" });
const version = (m: ModelState): Verdict => ({
  ok: Boolean(m.version) && m.version_status === "verified",
  text: m.version ? `model v${m.version} (${m.version_status === "verified" ? "verified against the artifact manifest" : m.version_status})` : "version not confirmed",
});
/** This service answered and holds the model: that is what a score needs. */
const scoring = (m: ModelState): Verdict => ({ ok: m.loaded, text: m.loaded ? "on" : "off" });

function Mark({ ok, text }: Verdict) {
  const Icon = ok ? CheckCircle2 : CircleX;
  return (
    <span className="inline-flex items-start gap-1.5 sm:gap-2">
      <Icon aria-hidden className={cn("mt-0.5 size-4 shrink-0", ok ? "text-success" : "text-danger")} />
      <span className="min-w-0">{text}</span>
    </span>
  );
}

/**
 * Four checks kept apart, because each can fail alone: the service answers, a model is loaded, its
 * version matches the manifest, and so whether it can score. "Healthy" is never inferred from one of them.
 */
function Checks({ models, checkedAt }: { models: Record<string, ModelState>; checkedAt: string }) {
  const entries = Object.entries(models);
  const rows: [string, (m: ModelState) => Verdict][] = [
    ["Model loaded", loaded],
    ["Version verified", version],
    ["Scoring enabled", scoring],
  ];
  const errors = entries.filter(([, m]) => m.error);
  return (
    <div className="space-y-3">
      <ScrollRegion label="Scoring checks by model">
        <table className="w-full border-collapse text-left text-sm max-sm:min-w-[19.5rem] max-sm:table-fixed max-sm:text-[0.8125rem] [&_:is(td,th)]:max-sm:px-2">
          <caption className="sr-only">Scoring checks by model</caption>
          <thead className="bg-surface-muted">
            <tr>
              <th scope="col" className="px-3 py-2 font-semibold">Check</th>
              {entries.map(([t]) => (
                <th key={t} scope="col" className="px-3 py-2 font-semibold">
                  {TARGET_LABEL[t]?.name ?? t} <span className="text-sm font-medium text-muted-foreground">({TARGET_LABEL[t]?.kind ?? "unlabelled"})</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr className="border-b border-border-subtle">
              <th scope="row" className="px-3 py-2.5 align-top font-medium sm:whitespace-nowrap">Service answered</th>
              <td colSpan={entries.length} className="px-3 py-2.5 align-top">
                <Mark ok text={`yes, checked ${fmtTimestamp(checkedAt)}`} />
              </td>
            </tr>
            {rows.map(([name, verdict]) => (
              <tr key={name} className="border-b border-border-subtle last:border-0">
                <th scope="row" className="px-3 py-2.5 align-top font-medium sm:whitespace-nowrap">{name}</th>
                {entries.map(([t, m]) => (
                  <td key={t} className="px-3 py-2.5 align-top">
                    <Mark {...verdict(m)} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </ScrollRegion>
      {errors.length ? (
        <ul className="space-y-1 text-sm">
          {errors.map(([t, m]) => (
            <li key={t}>
              <span className="font-medium">{TARGET_LABEL[t]?.name ?? t}:</span> {m.error}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

/** Public builds have no API: say so without making any request, as the header status does. */
export function ModelStatusPanel({ detailed = false }: { detailed?: boolean }) {
  return PUBLIC_DEPLOYMENT ? <PublicModelStatus /> : <LiveModelStatus detailed={detailed} />;
}

function PublicModelStatus() {
  return (
    <div className="flex items-start gap-2 text-sm">
      <CircleDashed aria-hidden className="mt-0.5 size-4 shrink-0 text-baseline" />
      <p className="text-muted-foreground">
        Public demo: live scoring is disabled and no model is served here. The scoring API, both models and their
        checksummed versions run in the local Docker build.
      </p>
    </div>
  );
}

/** Live API and per-model state. */
function LiveModelStatus({ detailed }: { detailed: boolean }) {
  const { loading, result, refresh } = useHealth(detailed ? 30000 : 60000);
  const d = describeHealth(result);

  if (!result) {
    return (
      <div className="min-h-[19.5rem] space-y-3" aria-busy="true" aria-label="Checking the API">
        <Skeleton className="h-5 w-72" />
        <Skeleton className="h-52 w-full" />
        <Skeleton className="h-9 w-32" />
      </div>
    );
  }
  return (
    <div className="min-h-[19.5rem] space-y-3">
      {result.ok ? (
        <>
          <p className="text-sm">
            <span className="font-semibold">API health endpoint responded</span>{" "}
            <span className="text-muted-foreground">· overall state: {result.data.state === "healthy" ? "all models loaded" : "degraded (at least one model not loaded)"}</span>
          </p>
          <Checks models={result.data.models} checkedAt={result.data.checked_at} />
        </>
      ) : result.code === "not_configured" ? (
        <NotConfiguredState />
      ) : (
        <UnreachableState>
          <p className="font-semibold">{d.label}</p>
          <p>{result.message}</p>
          {detailed && !LIVE_DEPLOYMENT ? (
            <p className="mt-1 text-muted-foreground">
              In local Docker, check that the <code>api</code> service is running and healthy:{" "}
              <code>docker compose ps</code>. Analytics pages keep working without it.
            </p>
          ) : null}
        </UnreachableState>
      )}
      <Button variant="secondary" size="sm" onClick={() => void refresh()} busy={loading}>
        {loading ? null : <RefreshCw aria-hidden className="size-4" />} {loading ? "Checking…" : "Check again"}
      </Button>
    </div>
  );
}

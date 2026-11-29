"use client";

import { CheckCircle2, CircleDashed, CircleX } from "lucide-react";
import { describeHealth, useHealth } from "@/components/shell/api-status";
import { NotConfiguredState, Skeleton, UnreachableState } from "@/components/feedback/states";
import { Button } from "@/components/ui/button";
import { LIVE_DEPLOYMENT, PUBLIC_DEPLOYMENT } from "@/lib/deployment";
import { fmtTimestamp } from "@/lib/format";
import type { ModelState } from "@/lib/schemas/api";

const TARGET_LABEL: Record<string, string> = {
  target_a: "Target A — trade-up (REAL)",
  target_b: "Target B — membership (SYNTHETIC)",
};

function ModelLine({ target, m }: { target: string; m: ModelState }) {
  const Icon = m.loaded ? CheckCircle2 : CircleX;
  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
      <Icon aria-hidden className={m.loaded ? "size-4 text-success" : "size-4 text-danger"} />
      <span className="font-medium">{TARGET_LABEL[target] ?? target}</span>
      <span className="text-muted-foreground">
        {m.loaded ? "loaded" : "not loaded"}
        {" · "}
        {m.version ? `model v${m.version} (${m.version_status === "verified" ? "verified against the artifact manifest" : m.version_status})` : "version not confirmed"}
        {m.error ? ` · ${m.error}` : ""}
      </span>
    </li>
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

/** Live API + per-model state. "The health endpoint answered" and "all models loaded" are shown separately. */
function LiveModelStatus({ detailed }: { detailed: boolean }) {
  const { loading, result, refresh } = useHealth(detailed ? 30000 : 60000);
  const d = describeHealth(result);

  if (!result) {
    return (
      <div className="min-h-44 space-y-3" aria-busy="true" aria-label="Checking the API">
        <Skeleton className="h-5 w-72" />
        <Skeleton className="h-5 w-full max-w-xl" />
        <Skeleton className="h-5 w-full max-w-lg" />
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-9 w-32" />
      </div>
    );
  }
  return (
    <div className="min-h-44 space-y-3">
      {result.ok ? (
        <>
          <p className="flex items-center gap-2 text-sm">
            <span className="font-semibold">API health endpoint responded</span>
            <span className="text-muted-foreground">· overall state: {result.data.state === "healthy" ? "all models loaded" : "degraded (at least one model not loaded)"}</span>
          </p>
          <ul className="space-y-1.5">
            {Object.entries(result.data.models).map(([t, m]) => (
              <ModelLine key={t} target={t} m={m} />
            ))}
          </ul>
          <p className="text-xs text-muted-foreground">Checked {fmtTimestamp(result.data.checked_at)}</p>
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
        {loading ? null : <CircleDashed aria-hidden className="size-4" />} {loading ? "Checking…" : "Check again"}
      </Button>
    </div>
  );
}

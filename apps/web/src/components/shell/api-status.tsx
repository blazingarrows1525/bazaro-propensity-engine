"use client";

import { RefreshCw } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { PUBLIC_DEPLOYMENT } from "@/lib/deployment";
import type { BffResult, HealthView } from "@/lib/schemas/api";
import { cn } from "@/lib/utils";

export type HealthState = { loading: boolean; result: BffResult<HealthView> | null };

async function fetchHealth(fresh: boolean): Promise<BffResult<HealthView>> {
  try {
    const r = await fetch(`/api/health${fresh ? "?fresh=1" : ""}`, { cache: "no-store" });
    return (await r.json()) as BffResult<HealthView>;
  } catch {
    return { ok: false, code: "unreachable", message: "The web service did not answer." };
  }
}

export function useHealth(intervalMs = 60000) {
  const [state, setState] = useState<HealthState>({ loading: true, result: null });
  useEffect(() => {
    let active = true;
    const tick = () => fetchHealth(false).then((result) => active && setState({ loading: false, result }));
    void tick();
    const id = window.setInterval(() => void tick(), intervalMs);
    return () => {
      active = false;
      window.clearInterval(id);
    };
  }, [intervalMs]);
  const refresh = useCallback(async () => {
    setState((s) => ({ ...s, loading: true }));
    setState({ loading: false, result: await fetchHealth(true) });
  }, []);
  return { ...state, refresh };
}

type Described = { label: string; short: string; tone: "ok" | "warn" | "neutral" | "bad" };

export function describeHealth(result: BffResult<HealthView> | null): Described {
  if (!result) return { label: "Checking API…", short: "Checking API…", tone: "neutral" };
  if (result.ok) {
    const models = Object.values(result.data.models);
    const loaded = models.filter((m) => m.loaded).length;
    return result.data.state === "healthy"
      ? { label: `API healthy · ${loaded}/${models.length} models loaded`, short: "API healthy", tone: "ok" }
      : { label: `API degraded · ${loaded}/${models.length} models loaded`, short: "API degraded", tone: "warn" };
  }
  switch (result.code) {
    case "not_configured":
      return { label: "Analytics-only build · no API", short: "Analytics only", tone: "neutral" };
    case "waking":
      return { label: "API not answering · may be starting", short: "API starting?", tone: "warn" };
    default:
      return { label: "API unreachable", short: "API unreachable", tone: "bad" };
  }
}

const dot = { ok: "bg-success", warn: "bg-warning", neutral: "bg-baseline", bad: "bg-danger" } as const;

/** Public builds have no API: say so without making any request. */
export function ApiStatus() {
  return PUBLIC_DEPLOYMENT ? <PublicStatus /> : <LiveApiStatus />;
}

function PublicStatus() {
  return (
    <span className="inline-flex min-w-[8.5rem] items-center gap-1.5 whitespace-nowrap rounded-control border border-border-control px-2 py-1 text-xs">
      <span aria-hidden className="size-2 shrink-0 rounded-full bg-baseline" />
      <span className="xl:hidden">Scoring off</span>
      <span className="hidden xl:inline">Public demo · live scoring disabled</span>
    </span>
  );
}

function LiveApiStatus() {
  const { loading, result, refresh } = useHealth();
  const d = describeHealth(result);
  return (
    <div className="inline-flex items-center gap-1 rounded-control border border-border-control pl-2 text-xs">
      <span className="inline-flex min-w-[8.5rem] items-center gap-1.5 whitespace-nowrap" role="status" aria-live="polite">
        <span aria-hidden className={cn("size-2 shrink-0 rounded-full", dot[d.tone])} />
        <span className="xl:hidden" title={d.label}>{d.short}</span>
        <span className="hidden xl:inline">{d.label}</span>
      </span>
      <button
        type="button"
        onClick={() => void refresh()}
        disabled={loading}
        aria-label="Refresh API status"
        className="inline-flex size-8 items-center justify-center rounded-control text-muted-foreground hover:bg-surface-muted hover:text-foreground"
      >
        <RefreshCw aria-hidden className={cn("size-3.5", loading && "animate-spin")} />
      </button>
    </div>
  );
}

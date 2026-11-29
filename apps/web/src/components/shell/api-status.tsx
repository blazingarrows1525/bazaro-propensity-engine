"use client";

import { RefreshCw } from "lucide-react";
import { useEffect, useSyncExternalStore } from "react";
import { PUBLIC_DEPLOYMENT } from "@/lib/deployment";
import type { BffResult, HealthView } from "@/lib/schemas/api";
import { cn } from "@/lib/utils";
import { useKeepFocusWhileBusy } from "@/components/ui/use-keep-focus";

export type HealthState = { loading: boolean; result: BffResult<HealthView> | null };

export const OFFLINE = { ok: false, code: "offline", message: "This browser is offline, so the API status is not known." } as const;
const isOffline = () => typeof navigator !== "undefined" && navigator.onLine === false;

async function fetchHealth(fresh: boolean): Promise<BffResult<HealthView>> {
  if (isOffline()) return OFFLINE;
  try {
    const r = await fetch(`/api/health${fresh ? "?fresh=1" : ""}`, { cache: "no-store" });
    return (await r.json()) as BffResult<HealthView>;
  } catch {
    return isOffline() ? OFFLINE : { ok: false, code: "unreachable", message: "The web service did not answer." };
  }
}

/*
 * One health store per page, shared by every widget (header status, overview and system panels):
 * one request on load and one timer at the shortest interval any mounted widget asks for. A
 * sequence number makes sure a slow, older response never replaces a newer one.
 */
const INITIAL: HealthState = { loading: true, result: null };
const store = {
  state: INITIAL,
  at: 0,
  seq: 0,
  inflight: false,
  listeners: new Set<() => void>(),
  intervals: new Map<symbol, number>(),
  timer: 0,
  timerMs: 0,
};

function emit(next: HealthState) {
  store.state = next;
  store.listeners.forEach((l) => l());
}

async function load(fresh: boolean) {
  const id = ++store.seq;
  store.inflight = true;
  if (fresh) emit({ ...store.state, loading: true });
  const result = await fetchHealth(fresh);
  if (id !== store.seq) return; // superseded by a newer request
  store.inflight = false;
  store.at = Date.now();
  emit({ loading: false, result });
}

/** Ask the API again now, bypassing the web server's 15 s cache ("Check again" buttons). */
export function refreshHealth() {
  return load(true);
}

function reschedule() {
  const ms = store.intervals.size ? Math.min(...store.intervals.values()) : 0;
  if (ms === store.timerMs) return;
  window.clearInterval(store.timer);
  store.timerMs = ms;
  store.timer = ms ? window.setInterval(() => void load(false), ms) : 0;
}

const onOnline = () => void load(true);

function subscribe(listener: () => void) {
  store.listeners.add(listener);
  if (store.listeners.size === 1) window.addEventListener("online", onOnline);
  return () => {
    store.listeners.delete(listener);
    if (store.listeners.size === 0) window.removeEventListener("online", onOnline);
  };
}

export function useHealth(intervalMs = 60000) {
  const state = useSyncExternalStore(subscribe, () => store.state, () => INITIAL);
  useEffect(() => {
    const key = Symbol("health");
    store.intervals.set(key, intervalMs);
    reschedule();
    const stale = !store.state.result || Date.now() - store.at > Math.min(...store.intervals.values());
    if (stale && !store.inflight) void load(false);
    return () => {
      store.intervals.delete(key);
      reschedule();
    };
  }, [intervalMs]);
  return { ...state, refresh: refreshHealth };
}

/** Test hook: forget the shared state and timers. */
export function _resetHealthStore() {
  if (typeof window !== "undefined") window.clearInterval(store.timer);
  Object.assign(store, { state: INITIAL, at: 0, seq: 0, inflight: false, timer: 0, timerMs: 0 });
  store.listeners.clear();
  store.intervals.clear();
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
    case "offline":
      return { label: "Browser offline · API status unknown", short: "Offline", tone: "warn" };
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
  const refreshRef = useKeepFocusWhileBusy<HTMLButtonElement>(loading);
  const d = describeHealth(result);
  return (
    <div className="inline-flex items-center gap-1 rounded-control border border-border-control pl-2 text-xs">
      <span className="inline-flex min-w-[8.5rem] items-center gap-1.5 whitespace-nowrap" role="status" aria-live="polite">
        <span aria-hidden className={cn("size-2 shrink-0 rounded-full", dot[d.tone])} />
        <span className="xl:hidden" title={d.label}>{d.short}</span>
        <span className="hidden xl:inline">{d.label}</span>
      </span>
      <button
        ref={refreshRef}
        type="button"
        onClick={() => void refresh()}
        disabled={loading}
        aria-busy={loading || undefined}
        aria-label="Refresh API status"
        className="inline-flex size-8 items-center justify-center rounded-control text-muted-foreground hover:bg-surface-muted hover:text-foreground"
      >
        <RefreshCw aria-hidden className={cn("size-3.5", loading && "animate-spin")} />
      </button>
    </div>
  );
}

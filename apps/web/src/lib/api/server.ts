/**
 * Server-side BFF core. The only module that knows the FastAPI origin. Fixed upstream paths only:
 * user input never becomes part of a URL except a target that has passed the allowlist. Without an
 * origin, the live public build answers from its own copy of the models (embedded.ts) through the
 * same validation and error mapping.
 */
import "server-only";

import { embeddedFetch } from "./embedded";
import {
  type BffError,
  type BffResult,
  type HealthView,
  type ModelView,
  type ScoreRequest,
  type ScoreResponse,
  type Target,
  TARGETS,
  UpstreamHealth,
  UpstreamModels,
  UpstreamScore,
} from "@/lib/schemas/api";

export const HEALTH_TIMEOUT_MS = 3000;
export const SCORE_TIMEOUT_MS = 10000;
const HEALTH_TTL_MS = 15000;
const MODELS_TTL_MS = 60000;

export function apiOrigin(): string | null {
  const v = process.env.BAZARO_API_ORIGIN?.trim();
  if (!v) return null;
  try {
    const u = new URL(v);
    if (u.protocol !== "http:" && u.protocol !== "https:") return null;
    return u.origin;
  } catch {
    return null;
  }
}

const err = (code: BffError["code"], message: string, details?: string[]): BffError => ({
  ok: false,
  code,
  message,
  ...(details ? { details } : {}),
});

export const NOT_CONFIGURED = err(
  "not_configured",
  "Live scoring is available in the local Docker build. This build serves aggregate analytics only.",
);

type Fetcher = typeof fetch;

async function call(path: string, init: RequestInit, timeoutMs: number, fetcher: Fetcher): Promise<Response | BffError> {
  const origin = apiOrigin();
  if (!origin) {
    // The live public site has no FastAPI service: its own copy of the models answers the same paths
    // with the same bodies (embedded.ts). Anywhere else this is the analytics-only build.
    const embedded = embeddedFetch();
    if (!embedded) return NOT_CONFIGURED;
    try {
      return await embedded(path, init);
    } catch {
      return err("upstream_error", "The scorer could not answer this request.");
    }
  }
  try {
    return await fetcher(`${origin}${path}`, { ...init, cache: "no-store", signal: AbortSignal.timeout(timeoutMs) });
  } catch (e) {
    const name = (e as { name?: string })?.name;
    if (name === "TimeoutError" || name === "AbortError") {
      return err("waking", "The scoring API did not answer in time. It may be starting up; try again in a moment.");
    }
    return err("unreachable", "The scoring API is not reachable from the web service.");
  }
}

/**
 * HTTP status for a BFF error, shared by every route so the same condition always has the same
 * status. A degraded but answering API is not an error: /api/health returns 200 with
 * state "degraded" in the body, and the UI never calls that state healthy.
 */
export function httpStatusFor(code: BffError["code"]): number {
  switch (code) {
    case "unknown_target":
      return 404;
    case "payload_too_large":
      return 413;
    case "invalid_input":
      return 422;
    case "not_configured":
    case "model_unavailable":
      return 503;
    case "waking":
      return 504;
    default:
      return 502; // unreachable, upstream_error (and "offline", which only the browser sets)
  }
}

/** Short, generic, path-free text for an upstream status (FastAPI detail strings are not forwarded blindly). */
export function translateStatus(status: number, detail: unknown): BffError {
  if (status === 404) return err("unknown_target", "Unknown scoring target.");
  if (status === 503) return err("model_unavailable", "This model is not loaded in the API right now (see System, under How it works).");
  if (status === 422) {
    // ScoringError messages are short and name the offending feature; Pydantic errors are lists.
    const details =
      typeof detail === "string"
        ? [sanitise(detail)]
        : Array.isArray(detail)
          ? detail.slice(0, 5).map((d) => sanitise(String((d as { msg?: string })?.msg ?? "invalid value")))
          : undefined;
    return err("invalid_input", "The API rejected the input.", details);
  }
  return err("upstream_error", `The scoring API returned an unexpected response (HTTP ${status}).`);
}

/** Strip anything path-like or long from upstream text before it reaches the browser. */
export function sanitise(s: string): string {
  return s
    .replace(/([A-Za-z]:)?[\\/][^\s'"]+/g, "[path]")
    .replace(/\s+/g, " ")
    .slice(0, 200);
}

/* ---------------------------------------------------------------- health */
let healthCache: { at: number; value: BffResult<HealthView> } | null = null;

export async function getHealth(fresh = false, fetcher: Fetcher = fetch): Promise<BffResult<HealthView>> {
  if (!fresh && healthCache && Date.now() - healthCache.at < HEALTH_TTL_MS) return healthCache.value;
  const res = await call("/health", { method: "GET" }, HEALTH_TIMEOUT_MS, fetcher);
  let value: BffResult<HealthView>;
  if (!(res instanceof Response)) {
    value = res;
  } else if (!res.ok) {
    value = translateStatus(res.status, null);
  } else {
    const parsed = UpstreamHealth.safeParse(await res.json().catch(() => null));
    value = parsed.success
      ? {
          ok: true,
          data: {
            state: parsed.data.status === "ok" ? "healthy" : "degraded",
            checked_at: new Date().toISOString(),
            models: Object.fromEntries(
              Object.entries(parsed.data.models).map(([t, m]) => [
                t,
                { loaded: m.loaded, version: m.version, version_status: m.version_status, provenance: m.provenance,
                  error: m.error ? sanitise(m.error) : null },
              ]),
            ),
          },
        }
      : err("upstream_error", "The API health response did not match the expected contract.");
  }
  if (value.ok || value.code !== "not_configured") healthCache = { at: Date.now(), value };
  return value;
}

/* ---------------------------------------------------------------- models */
let modelsCache: { at: number; value: BffResult<ModelView[]> } | null = null;

export async function getModels(fresh = false, fetcher: Fetcher = fetch): Promise<BffResult<ModelView[]>> {
  if (!fresh && modelsCache && Date.now() - modelsCache.at < MODELS_TTL_MS) return modelsCache.value;
  const res = await call("/models", { method: "GET" }, HEALTH_TIMEOUT_MS, fetcher);
  let value: BffResult<ModelView[]>;
  if (!(res instanceof Response)) {
    value = res;
  } else if (!res.ok) {
    value = translateStatus(res.status, null);
  } else {
    const parsed = UpstreamModels.safeParse(await res.json().catch(() => null));
    value = parsed.success
      ? {
          ok: true,
          data: TARGETS.filter((t) => t in parsed.data).map((t) => {
            const m = parsed.data[t]!;
            // model_card (a repository path) is deliberately not forwarded to the browser
            return {
              target: t, version: m.version, version_status: m.version_status,
              artifact_sha256_prefix: m.artifact_sha256_prefix, question: m.question, provenance: m.provenance,
              disclaimer: m.disclaimer, features: m.features, categorical_features: m.categorical_features,
              test_metrics: m.test_metrics,
            };
          }),
        }
      : err("upstream_error", "The API model metadata did not match the expected contract.");
  }
  // Only a success is cached; any failure drops the cache, so a stale "available" answer is never
  // served after the API was found down (the next request asks the API again).
  modelsCache = value.ok ? { at: Date.now(), value } : null;
  return value;
}

/* ---------------------------------------------------------------- score */
export async function score(target: Target, body: ScoreRequest, fetcher: Fetcher = fetch): Promise<BffResult<ScoreResponse>> {
  const res = await call(
    `/score/${target}`,
    { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) },
    SCORE_TIMEOUT_MS,
    fetcher,
  );
  if (!(res instanceof Response)) return res;
  if (!res.ok) {
    const detail = await res.json().then((j: { detail?: unknown }) => j?.detail).catch(() => null);
    return translateStatus(res.status, detail);
  }
  const parsed = UpstreamScore.safeParse(await res.json().catch(() => null));
  if (!parsed.success) return err("upstream_error", "The API score response did not match the expected contract.");
  if (parsed.data.target !== target) return err("upstream_error", "The API answered for a different target.");
  return { ok: true, data: parsed.data };
}

/** Test hook: clear the short-lived caches. */
export function _resetCaches() {
  healthCache = null;
  modelsCache = null;
}

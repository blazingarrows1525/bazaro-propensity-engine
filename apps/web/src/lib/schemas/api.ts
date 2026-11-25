/**
 * Contract between the browser, the Next.js BFF (src/app/api/*) and FastAPI (src/bazaro/api/app.py).
 *
 * Upstream schemas mirror the Pydantic response models HealthResponse, ModelMetadata and
 * ScoreResponse; src/types/api.gen.ts is generated from FastAPI's /openapi.json and
 * src/lib/schemas/api.contract.test.ts checks these schemas against it.
 */
import { z } from "zod";

export const TARGETS = ["target_a", "target_b"] as const;
export const Target = z.enum(TARGETS);
export type Target = z.infer<typeof Target>;

/* ---------------------------------------------------------------- upstream (FastAPI) */
export const UpstreamModelHealth = z.object({
  loaded: z.boolean(),
  version: z.string().nullable(),
  version_status: z.enum(["verified", "unverified", "unavailable"]),
  provenance: z.string(),
  error: z.string().nullable().optional(),
});

export const UpstreamHealth = z.object({
  status: z.enum(["ok", "degraded"]),
  models: z.record(z.string(), UpstreamModelHealth),
});
export type UpstreamHealth = z.infer<typeof UpstreamHealth>;

export const UpstreamModelMetadata = z.object({
  version: z.string().nullable(),
  version_status: z.enum(["verified", "unverified"]),
  artifact_sha256_prefix: z.string().nullable(),
  question: z.string(),
  provenance: z.string(),
  disclaimer: z.string(),
  model_card: z.string(),
  features: z.array(z.string()),
  categorical_features: z.record(z.string(), z.array(z.string())),
  test_metrics: z.object({
    n: z.number().nullable().optional(),
    base_rate: z.number().nullable().optional(),
    pr_auc: z.number().nullable().optional(),
    pr_auc_over_base_rate: z.number().nullable().optional(),
    roc_auc: z.number().nullable().optional(),
    top_decile_lift: z.number().nullable().optional(),
    ece: z.number().nullable().optional(),
  }),
});
export const UpstreamModels = z.record(z.string(), UpstreamModelMetadata);

export const Reason = z.object({
  feature: z.string(),
  value: z.union([z.number(), z.string()]).nullable(),
  contribution_log_odds: z.number(),
  direction: z.enum(["raises", "lowers"]),
});
export type Reason = z.infer<typeof Reason>;

export const ScoreResult = z.object({
  probability: z.number().min(0).max(1),
  raw_log_odds: z.number(),
  base_log_odds: z.number(),
  reasons: z.array(Reason),
  missing_features: z.array(z.string()),
  warnings: z.array(z.string()),
});
export type ScoreResult = z.infer<typeof ScoreResult>;

export const UpstreamScore = z.object({
  target: Target,
  model_version: z.string().nullable(),
  provenance: z.string(),
  disclaimer: z.string(),
  n: z.number().int(),
  results: z.array(ScoreResult),
});
export type ScoreResponse = z.infer<typeof UpstreamScore>;

/* ---------------------------------------------------------------- BFF request limits */
export const MAX_RECORDS = 5;
export const MAX_TOP_K = 10;
export const MAX_BODY_BYTES = 64 * 1024;

const FeatureName = z.string().min(1).max(64).regex(/^[a-z][a-z0-9_]*$/, "feature names are lower_snake_case");
const FeatureValue = z.union([z.number().finite(), z.string().max(64), z.boolean(), z.null()]);

export const ScoreRequest = z.object({
  records: z.array(z.record(FeatureName, FeatureValue)).min(1).max(MAX_RECORDS),
  top_k: z.number().int().min(0).max(MAX_TOP_K).default(8),
});
export type ScoreRequest = z.infer<typeof ScoreRequest>;

/* ---------------------------------------------------------------- BFF responses (to the browser) */
export const ErrorCode = z.enum([
  "not_configured", // no BAZARO_API_ORIGIN in this build: analytics-only mode
  "unreachable",
  "waking", // timed out: the API may be starting (cold start)
  "unknown_target",
  "invalid_input",
  "model_unavailable",
  "payload_too_large",
  "upstream_error",
  "offline", // set in the browser only: the device has no network, so the API state is unknown
]);
export type ErrorCode = z.infer<typeof ErrorCode>;

export type BffError = { ok: false; code: ErrorCode; message: string; details?: string[] };
export type BffOk<T> = { ok: true; data: T };
export type BffResult<T> = BffOk<T> | BffError;

export type ModelState = {
  loaded: boolean;
  version: string | null;
  version_status: "verified" | "unverified" | "unavailable";
  provenance: string;
  error: string | null;
};

export type HealthView = {
  state: "healthy" | "degraded";
  checked_at: string;
  models: Record<string, ModelState>;
};

export type ModelView = {
  target: Target;
  version: string | null;
  version_status: "verified" | "unverified";
  artifact_sha256_prefix: string | null;
  question: string;
  provenance: string;
  disclaimer: string;
  features: string[];
  categorical_features: Record<string, string[]>;
  test_metrics: z.infer<typeof UpstreamModelMetadata>["test_metrics"];
};

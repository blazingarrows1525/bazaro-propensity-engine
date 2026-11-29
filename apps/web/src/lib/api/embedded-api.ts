/**
 * The website's own scoring API: /health, /models and /score/{target} answered from the exported models
 * with the bodies and status codes of FastAPI (src/bazaro/api/app.py), so server.ts handles it exactly
 * as it handles the Python service: same schemas, same error mapping, same limits in front of it.
 *
 *   404  {"detail": "unknown target 'x'; use one of ['target_a', 'target_b']"}
 *   503  {"detail": reason}     the model is not in the file, or the file could not be opened
 *   422  {"detail": message}    input the model cannot score (the scorer's ScoringError text)
 *   422  {"detail": [{msg}]}    a body that breaks the request contract (FastAPI's validation errors)
 *
 * The open() callback runs once, on first use; a failure is reported as "could not be opened" and never
 * with the underlying error (it could name a path or the cause of a wrong key).
 */
import { TARGETS, type Target } from "@/lib/schemas/api";
import { createScorer, ScoringError, type ExportedModel } from "./embedded-scorer";

export type EmbeddedFetch = (path: string, init?: RequestInit) => Promise<Response>;
type Scorer = ReturnType<typeof createScorer>;

/** What FastAPI reports for a model it could not load (MODEL_SPECS provenance). */
const PROVENANCE: Record<Target, string> = { target_a: "real", target_b: "SYNTHETIC" };
const MAX_RECORDS = 1000; // FastAPI's own ceilings; the BFF in front allows far less (5 records, top_k 10)
const MAX_TOP_K = 20;

const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
const detail = (status: number, d: unknown) => reply({ detail: d }, status);

type Meta = { version?: string | null; version_status?: string; provenance?: string; disclaimer?: string };
const metaOf = (s: Scorer) => s.meta as Meta;

/** FastAPI's ScoreRequest: records (1..1000 objects of null/bool/number/string), top_k 0..20 (default 5). */
function parseRequest(text: string): { records: Record<string, unknown>[]; topK: number } | { msg: string }[] {
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return [{ msg: "JSON decode error" }];
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) return [{ msg: "Input should be a valid dictionary" }];
  const { records, top_k: topK = 5 } = body as { records?: unknown; top_k?: unknown };
  const problems: { msg: string }[] = [];
  if (!Array.isArray(records)) problems.push({ msg: "records: Field required (a list of records)" });
  else if (records.length < 1 || records.length > MAX_RECORDS) problems.push({ msg: `records: List should have 1 to ${MAX_RECORDS} items` });
  else {
    records.forEach((r, i) => {
      if (!r || typeof r !== "object" || Array.isArray(r)) return problems.push({ msg: `records.${i}: Input should be a valid dictionary` });
      for (const [k, v] of Object.entries(r)) {
        const scalar = v === null || typeof v === "boolean" || typeof v === "string" || (typeof v === "number" && Number.isFinite(v));
        if (!scalar) problems.push({ msg: `records.${i}.${k}: Input should be a number, string, boolean or null` });
      }
    });
  }
  if (typeof topK !== "number" || !Number.isInteger(topK) || topK < 0 || topK > MAX_TOP_K) {
    problems.push({ msg: `top_k: Input should be an integer from 0 to ${MAX_TOP_K}` });
  }
  return problems.length ? problems.slice(0, 5) : { records: records as Record<string, unknown>[], topK: topK as number };
}

export function createEmbeddedApi(open: () => Record<string, ExportedModel>): EmbeddedFetch {
  let state: { scorers: Map<Target, Scorer>; reason: string } | null = null;
  const load = () => {
    if (state) return state;
    try {
      const models = open();
      state = {
        scorers: new Map(TARGETS.filter((t) => models[t]).map((t) => [t, createScorer(models[t]!)] as const)),
        reason: "model file not found",
      };
    } catch {
      state = { scorers: new Map(), reason: "model file could not be opened" };
    }
    return state;
  };

  return async (path, init = {}) => {
    const method = (init.method ?? "GET").toUpperCase();
    const { scorers, reason } = load();

    if (path === "/health" || path === "/models") {
      if (method !== "GET") return detail(405, "Method Not Allowed");
      if (path === "/models") return reply(Object.fromEntries([...scorers].map(([t, s]) => [t, s.meta])));
      return reply({
        status: scorers.size === TARGETS.length ? "ok" : "degraded",
        models: Object.fromEntries(
          TARGETS.map((t) => {
            const s = scorers.get(t);
            const m = s ? metaOf(s) : null;
            return [
              t,
              m
                ? { loaded: true, version: m.version ?? null, version_status: m.version_status ?? "unverified", provenance: m.provenance ?? PROVENANCE[t], error: null }
                : { loaded: false, version: null, version_status: "unavailable", provenance: PROVENANCE[t], error: reason },
            ];
          }),
        ),
      });
    }

    const match = /^\/score\/([^/]+)$/.exec(path);
    if (!match) return detail(404, "Not Found");
    if (method !== "POST") return detail(405, "Method Not Allowed");
    const target = decodeURIComponent(match[1]!);
    if (!(TARGETS as readonly string[]).includes(target)) {
      return detail(404, `unknown target '${target}'; use one of [${TARGETS.map((t) => `'${t}'`).join(", ")}]`);
    }
    const scorer = scorers.get(target as Target);
    if (!scorer) return detail(503, reason);
    const req = parseRequest(typeof init.body === "string" ? init.body : "");
    if (Array.isArray(req)) return detail(422, req);
    try {
      const results = scorer.score(req.records, req.topK);
      const m = metaOf(scorer);
      return reply({ target, model_version: m.version ?? null, provenance: m.provenance ?? PROVENANCE[target as Target],
        disclaimer: m.disclaimer ?? "", n: results.length, results });
    } catch (e) {
      if (e instanceof ScoringError) return detail(422, e.message);
      throw e;
    }
  };
}

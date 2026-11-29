/**
 * The website's own scoring API (embedded-api.ts) answers /health, /models and /score/{target} with the
 * bodies and status codes FastAPI uses (src/bazaro/api/app.py), so the BFF in server.ts treats it exactly
 * like the Python service. Models: the fixture ones from scripts/make_scorer_fixture.py.
 */
import { describe, expect, it } from "vitest";
import fixture from "./__fixtures__/scorer-fixture.json";
import { UpstreamHealth, UpstreamModels, UpstreamScore } from "@/lib/schemas/api";
import { createEmbeddedApi } from "./embedded-api";
import { createScorer, type ExportedModel } from "./embedded-scorer";

const base = fixture.models as unknown as Record<string, ExportedModel>;
const meta = (m: ExportedModel, provenance: string, disclaimer: string) => ({
  version: "2.0", version_status: "verified", artifact_sha256_prefix: "adef9fcd1ace", question: "q", provenance, disclaimer,
  model_card: "docs/model_card/MODEL_CARD.md", features: m.features,
  categorical_features: Object.fromEntries(m.cat_cols.map((c) => [c, m.categories[c] ?? []])), test_metrics: { n: 10, pr_auc: 0.5 },
});
const MODELS: Record<string, ExportedModel> = {
  target_a: { ...base.nan_rules!, meta: meta(base.nan_rules!, "real", "Propensity, not uplift.") },
  target_b: { ...base.zero_rules!, meta: meta(base.zero_rules!, "SYNTHETIC", "Trained on SYNTHETIC membership labels.") },
};
const RECORDS = [
  { spend_90: 120.5, visits_90: 8, share_private: 0.4, days_since: 12, segment: "A" },
  { visits_90: 3, segment: "Z" },
];
const post = (body: unknown) => ({ method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

describe("embedded scoring API, answering like FastAPI", () => {
  it("GET /health: ok, both models loaded with their version and provenance", async () => {
    const res = await createEmbeddedApi(() => MODELS)("/health", { method: "GET" });
    expect(res.status).toBe(200);
    const body = UpstreamHealth.parse(await res.json());
    expect(body).toEqual({
      status: "ok",
      models: {
        target_a: { loaded: true, version: "2.0", version_status: "verified", provenance: "real", error: null },
        target_b: { loaded: true, version: "2.0", version_status: "verified", provenance: "SYNTHETIC", error: null },
      },
    });
  });

  it("GET /models: each model's metadata, exactly as exported", async () => {
    const res = await createEmbeddedApi(() => MODELS)("/models", { method: "GET" });
    expect(res.status).toBe(200);
    expect(UpstreamModels.parse(await res.json())).toEqual({ target_a: MODELS.target_a!.meta, target_b: MODELS.target_b!.meta });
  });

  it("POST /score/{target}: the scorer's results with the model's version, provenance and disclaimer", async () => {
    const res = await createEmbeddedApi(() => MODELS)("/score/target_b", post({ records: RECORDS, top_k: 3 }));
    expect(res.status).toBe(200);
    const body = UpstreamScore.parse(await res.json());
    expect(body).toEqual({
      target: "target_b", model_version: "2.0", provenance: "SYNTHETIC", disclaimer: "Trained on SYNTHETIC membership labels.",
      n: 2, results: createScorer(MODELS.target_b!).score(RECORDS, 3),
    });
    expect(body.results[1]!.warnings).toEqual(["segment: unseen category 'Z' scored as unknown"]);
  });

  it("uses FastAPI's default of five reasons when top_k is not sent", async () => {
    const res = await createEmbeddedApi(() => MODELS)("/score/target_a", post({ records: [RECORDS[0]] }));
    expect((await res.json()).results[0].reasons).toHaveLength(5);
  });

  it("422 with the scorer's message for input the model cannot score", async () => {
    const res = await createEmbeddedApi(() => MODELS)("/score/target_a", post({ records: [{ spend_90: "lots" }] }));
    expect(res.status).toBe(422);
    expect(await res.json()).toEqual({ detail: "feature 'spend_90' must be numeric or null; got 'lots'" });
    const unknown = await createEmbeddedApi(() => MODELS)("/score/target_a", post({ records: [{ nope: 1 }] }));
    expect(await unknown.json()).toEqual({ detail: "unknown feature(s): nope" });
  });

  it("422 with a list of problems for a body that breaks the request contract", async () => {
    for (const body of [{}, { records: [] }, { records: [1] }, { records: [{ a: {} }] }, { records: [{}], top_k: 21 }, { records: [{}], top_k: 1.5 }]) {
      const res = await createEmbeddedApi(() => MODELS)("/score/target_a", post(body));
      expect(res.status, JSON.stringify(body)).toBe(422);
      expect(Array.isArray((await res.json()).detail), JSON.stringify(body)).toBe(true);
    }
    const res = await createEmbeddedApi(() => MODELS)("/score/target_a", { method: "POST", body: "{not json" });
    expect(res.status).toBe(422);
  });

  it("404 for a target it does not know, with FastAPI's message", async () => {
    const res = await createEmbeddedApi(() => MODELS)("/score/target_c", post({ records: [{}] }));
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ detail: "unknown target 'target_c'; use one of ['target_a', 'target_b']" });
  });

  it("a model missing from the file: degraded health, 503 on scoring it, the other still scores", async () => {
    const api = createEmbeddedApi(() => ({ target_a: MODELS.target_a! }));
    const health = UpstreamHealth.parse(await (await api("/health", { method: "GET" })).json());
    expect(health.status).toBe("degraded");
    expect(health.models.target_b).toEqual({ loaded: false, version: null, version_status: "unavailable", provenance: "SYNTHETIC", error: "model file not found" });
    const b = await api("/score/target_b", post({ records: [{}] }));
    expect(b.status).toBe(503);
    expect(await b.json()).toEqual({ detail: "model file not found" });
    expect((await api("/score/target_a", post({ records: [{}] }))).status).toBe(200);
    expect(Object.keys(await (await api("/models", { method: "GET" })).json())).toEqual(["target_a"]);
  });

  it("a model file that cannot be opened: nothing loaded, no score, and the reason names no key or path", async () => {
    const api = createEmbeddedApi(() => {
      throw new Error("Unsupported state or unable to authenticate data /var/task/key");
    });
    const health = UpstreamHealth.parse(await (await api("/health", { method: "GET" })).json());
    expect(health.status).toBe("degraded");
    for (const t of ["target_a", "target_b"]) {
      expect(health.models[t]).toMatchObject({ loaded: false, version: null, version_status: "unavailable", error: "model file could not be opened" });
    }
    const res = await api("/score/target_a", post({ records: [{}] }));
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({ detail: "model file could not be opened" });
  });

  it("opens the model file once, on first use", async () => {
    let opened = 0;
    const api = createEmbeddedApi(() => {
      opened += 1;
      return MODELS;
    });
    expect(opened).toBe(0);
    await api("/health", { method: "GET" });
    await api("/score/target_a", post({ records: [{}] }));
    await api("/models", { method: "GET" });
    expect(opened).toBe(1);
  });

  it("answers 404 or 405 for any other path or method", async () => {
    const api = createEmbeddedApi(() => MODELS);
    expect((await api("/openapi.json", { method: "GET" })).status).toBe(404);
    expect((await api("/score/target_a", { method: "GET" })).status).toBe(405);
    expect((await api("/health", { method: "POST" })).status).toBe(405);
  });
});

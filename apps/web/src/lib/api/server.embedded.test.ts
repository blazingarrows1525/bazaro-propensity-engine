/**
 * The BFF with no API origin but with the website's own scorer (the live public site): every route
 * answers from embedded-api.ts through the same validation and error mapping as for FastAPI. When an
 * API origin is set it always wins, so the local Docker build keeps scoring through the Python service.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import fixture from "./__fixtures__/scorer-fixture.json";
import { createEmbeddedApi } from "./embedded-api";
import type { ExportedModel } from "./embedded-scorer";

const base = fixture.models as unknown as Record<string, ExportedModel>;
const meta = (m: ExportedModel, provenance: string) => ({
  version: "2.0", version_status: "verified", artifact_sha256_prefix: "adef9fcd1ace", question: "q", provenance,
  disclaimer: `${provenance} disclaimer`, model_card: "docs/model_card/MODEL_CARD.md", features: m.features,
  categorical_features: Object.fromEntries(m.cat_cols.map((c) => [c, m.categories[c] ?? []])), test_metrics: { n: 10 },
});
const MODELS: Record<string, ExportedModel> = {
  target_a: { ...base.nan_rules!, meta: meta(base.nan_rules!, "real") },
  target_b: { ...base.zero_rules!, meta: meta(base.zero_rules!, "SYNTHETIC") },
};

const embedded = vi.hoisted(() => ({ current: null as null | ((path: string, init?: RequestInit) => Promise<Response>) }));
vi.mock("./embedded", () => ({ embeddedFetch: () => embedded.current }));

const { _resetCaches, getHealth, getModels, score } = await import("./server");

beforeEach(() => {
  _resetCaches();
  vi.stubEnv("BAZARO_API_ORIGIN", "");
  embedded.current = createEmbeddedApi(() => MODELS);
});
afterEach(() => vi.unstubAllEnvs());

describe("BFF on the website's own scorer", () => {
  it("health: healthy, both models loaded, with no network call", async () => {
    const f = vi.fn();
    const r = await getHealth(true, f);
    expect(f).not.toHaveBeenCalled();
    expect(r.ok && r.data.state).toBe("healthy");
    expect(r.ok && r.data.models.target_b).toMatchObject({ loaded: true, version: "2.0", provenance: "SYNTHETIC" });
  });

  it("models: both, without the model card path", async () => {
    const r = await getModels(true);
    expect(r.ok && r.data.map((m) => m.target)).toEqual(["target_a", "target_b"]);
    expect(r.ok && "model_card" in r.data[0]!).toBe(false);
  });

  it("score: a validated result carrying the target's provenance and disclaimer", async () => {
    const r = await score("target_b", { records: [{ spend_90: 10, segment: "B" }], top_k: 2 });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.data).toMatchObject({ target: "target_b", provenance: "SYNTHETIC", disclaimer: "SYNTHETIC disclaimer", n: 1 });
    expect(r.data.results[0]!.reasons).toHaveLength(2);
  });

  it("score: input the model cannot score is invalid_input with the scorer's message", async () => {
    const r = await score("target_a", { records: [{ spend_90: "lots" }], top_k: 5 });
    expect(r).toEqual({ ok: false, code: "invalid_input", message: "The API rejected the input.", details: ["feature 'spend_90' must be numeric or null; got 'lots'"] });
  });

  it("score: a model that cannot be opened is model_unavailable, never a made-up score", async () => {
    embedded.current = createEmbeddedApi(() => {
      throw new Error("bad key");
    });
    expect(await score("target_a", { records: [{}], top_k: 5 })).toMatchObject({ ok: false, code: "model_unavailable" });
    const h = await getHealth(true);
    expect(h.ok && h.data.state).toBe("degraded");
  });

  it("an unexpected failure inside the scorer is an upstream_error, not a crash", async () => {
    embedded.current = async () => {
      throw new Error("boom");
    };
    expect(await score("target_a", { records: [{}], top_k: 5 })).toMatchObject({ ok: false, code: "upstream_error" });
  });

  it("without the scorer (no key, or not the live build) it is analytics-only, as before", async () => {
    embedded.current = null;
    expect(await getHealth(true)).toMatchObject({ ok: false, code: "not_configured" });
    expect(await score("target_a", { records: [{}], top_k: 5 })).toMatchObject({ ok: false, code: "not_configured" });
  });

  it("an API origin always wins: the local Docker build scores through FastAPI", async () => {
    vi.stubEnv("BAZARO_API_ORIGIN", "http://api:8000");
    const f = vi.fn(async () => new Response(JSON.stringify({ status: "ok", models: {} }), { status: 200 }));
    await getHealth(true, f as unknown as typeof fetch);
    expect(f).toHaveBeenCalledWith("http://api:8000/health", expect.anything());
  });
});

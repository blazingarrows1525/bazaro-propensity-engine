import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { _resetCaches, apiOrigin, getHealth, getModels, sanitise, score, translateStatus } from "./server";

const ok = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
const HEALTH = {
  status: "degraded",
  models: {
    target_a: { loaded: true, version: "2.0", version_status: "verified", provenance: "real", error: null },
    target_b: { loaded: false, version: null, version_status: "unavailable", provenance: "SYNTHETIC", error: "model file not found" },
  },
};
const META = {
  version: "2.0", version_status: "verified", artifact_sha256_prefix: "adef9fcd1ace", question: "q", provenance: "real",
  disclaimer: "Propensity, not uplift", model_card: "docs/model_card/MODEL_CARD_TARGET_A.md", features: ["a", "b"],
  categorical_features: {}, test_metrics: { n: 10 },
};
const SCORE = {
  target: "target_b", model_version: "2.0", provenance: "SYNTHETIC", disclaimer: "Trained on SYNTHETIC membership labels", n: 1,
  results: [{ probability: 0.1, raw_log_odds: -2, base_log_odds: -2.5, reasons: [], missing_features: [], warnings: [] }],
};

beforeEach(() => {
  _resetCaches();
  vi.stubEnv("BAZARO_API_ORIGIN", "http://api:8000");
});
afterEach(() => vi.unstubAllEnvs());

describe("configuration", () => {
  it("reports not_configured when no API origin is set (analytics-only build) and makes no call", async () => {
    vi.stubEnv("BAZARO_API_ORIGIN", "");
    const f = vi.fn();
    const r = await getHealth(true, f);
    expect(r).toMatchObject({ ok: false, code: "not_configured" });
    expect(f).not.toHaveBeenCalled();
  });
  it("only accepts http(s) origins and drops any path", () => {
    vi.stubEnv("BAZARO_API_ORIGIN", "http://api:8000/some/path?x=1");
    expect(apiOrigin()).toBe("http://api:8000");
    vi.stubEnv("BAZARO_API_ORIGIN", "file:///etc/passwd");
    expect(apiOrigin()).toBeNull();
  });
});

describe("health", () => {
  it("maps HTTP 200 + degraded to 'degraded', not healthy", async () => {
    const r = await getHealth(true, vi.fn().mockResolvedValue(ok(HEALTH)));
    expect(r.ok && r.data.state).toBe("degraded");
    expect(r.ok && r.data.models.target_b?.loaded).toBe(false);
  });
  it("maps a network failure to unreachable and a timeout to waking", async () => {
    expect(await getHealth(true, vi.fn().mockRejectedValue(new TypeError("fetch failed")))).toMatchObject({ code: "unreachable" });
    const timeout = Object.assign(new Error("timeout"), { name: "TimeoutError" });
    expect(await getHealth(true, vi.fn().mockRejectedValue(timeout))).toMatchObject({ code: "waking" });
  });
  it("rejects a response that breaks the contract", async () => {
    expect(await getHealth(true, vi.fn().mockResolvedValue(ok({ status: "great" })))).toMatchObject({ code: "upstream_error" });
  });
  it("calls only the fixed upstream path", async () => {
    const f = vi.fn().mockResolvedValue(ok(HEALTH));
    await getHealth(true, f);
    expect(f.mock.calls[0]?.[0]).toBe("http://api:8000/health");
    expect(f.mock.calls[0]?.[1]).toMatchObject({ cache: "no-store" });
  });
});

describe("models", () => {
  it("does not forward the internal model-card path to the browser", async () => {
    const r = await getModels(true, vi.fn().mockResolvedValue(ok({ target_a: META })));
    expect(r.ok).toBe(true);
    expect(JSON.stringify(r)).not.toContain("model_card");
    expect(JSON.stringify(r)).not.toContain("docs/");
  });

  // BUG-12 (audit 2026-11-26): a failed check must not leave stale "available" metadata cached
  it("after a failed fresh check, the next request does not return the old cached success", async () => {
    expect((await getModels(false, vi.fn().mockResolvedValue(ok({ target_a: META })))).ok).toBe(true);
    const down = vi.fn().mockRejectedValue(new TypeError("fetch failed"));
    expect(await getModels(true, down)).toMatchObject({ ok: false, code: "unreachable" });
    expect(await getModels(false, down)).toMatchObject({ ok: false, code: "unreachable" });
  });
});

describe("score", () => {
  it("passes provenance and disclaimer through exactly", async () => {
    const r = await score("target_b", { records: [{ a: 1 }], top_k: 3 }, vi.fn().mockResolvedValue(ok(SCORE)));
    expect(r.ok && r.data.provenance).toBe("SYNTHETIC");
    expect(r.ok && r.data.disclaimer).toBe(SCORE.disclaimer);
  });
  it("refuses an answer for a different target", async () => {
    const r = await score("target_a", { records: [{ a: 1 }], top_k: 3 }, vi.fn().mockResolvedValue(ok(SCORE)));
    expect(r).toMatchObject({ ok: false, code: "upstream_error" });
  });
  it.each([
    [404, "unknown_target"],
    [503, "model_unavailable"],
    [422, "invalid_input"],
    [500, "upstream_error"],
  ])("translates HTTP %s to %s", async (status, code) => {
    const r = await score("target_a", { records: [{ a: 1 }], top_k: 3 }, vi.fn().mockResolvedValue(ok({ detail: "x" }, status)));
    expect(r).toMatchObject({ ok: false, code });
  });
});

describe("error text is public-safe", () => {
  it("removes paths and truncates", () => {
    expect(sanitise("model file not found in /app/artifacts/models")).toBe("model file not found in [path]");
    expect(sanitise("C:\\Users\\someone\\x.joblib missing")).not.toContain("Users");
    expect(sanitise("x".repeat(500)).length).toBe(200);
  });
  it("keeps the API's short 422 message but strips paths", () => {
    const e = translateStatus(422, "unknown feature(s): not_a_feature");
    expect(e.details).toEqual(["unknown feature(s): not_a_feature"]);
    const p = translateStatus(422, [{ msg: "bad /app/src/x.py" }]);
    expect(p.details?.[0]).toBe("bad [path]");
  });
});

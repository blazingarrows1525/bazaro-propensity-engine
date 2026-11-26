/**
 * BUG-05 (status codes of the read endpoints) and BUG-06 (bounded body reading), from the
 * 2026-11-26 frontend audit. Both failed on the baseline commit 08238bf.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { _resetCaches } from "@/lib/api/server";
import { GET as health } from "./health/route";
import { GET as models } from "./models/route";
import { POST as score } from "./score/[target]/route";

beforeEach(() => {
  _resetCaches();
  vi.stubEnv("BAZARO_API_ORIGIN", "");
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("BUG-05 read endpoints use the same status codes as /api/score", () => {
  it("not configured (public build) → 503 with the error body, never cached", async () => {
    for (const handler of [health, models]) {
      const r = await handler(new Request("http://web/api/x"));
      expect(r.status).toBe(503);
      expect(await r.json()).toMatchObject({ ok: false, code: "not_configured" });
      expect(r.headers.get("Cache-Control")).toBe("no-store");
    }
  });

  it("API unreachable → 502, API timeout → 504", async () => {
    vi.stubEnv("BAZARO_API_ORIGIN", "http://api:8000");
    vi.stubGlobal("fetch", vi.fn(async () => {
      throw new TypeError("fetch failed");
    }));
    expect((await health(new Request("http://web/api/health?fresh=1"))).status).toBe(502);
    vi.stubGlobal("fetch", vi.fn(async () => {
      throw Object.assign(new Error("t"), { name: "TimeoutError" });
    }));
    expect((await models(new Request("http://web/api/models?fresh=1"))).status).toBe(504);
  });

  it("a degraded but answering API stays 200: the state is in the body", async () => {
    vi.stubEnv("BAZARO_API_ORIGIN", "http://api:8000");
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({
      status: "degraded",
      models: { target_a: { loaded: false, version: null, version_status: "unavailable", provenance: "real", error: "missing" } },
    }), { status: 200 })));
    const r = await health(new Request("http://web/api/health?fresh=1"));
    expect(r.status).toBe(200);
    expect(await r.json()).toMatchObject({ ok: true, data: { state: "degraded" } });
  });
});

describe("BUG-06 /api/score stops reading a streamed body at the 64 KB cap", () => {
  it("answers 413 without consuming a 1 MB chunked upload", async () => {
    let pulled = 0;
    const chunk = new Uint8Array(16 * 1024).fill(97);
    const body = new ReadableStream<Uint8Array>({
      pull(c) {
        if (pulled >= 1024 * 1024) return c.close();
        pulled += chunk.byteLength;
        c.enqueue(chunk);
      },
    });
    const req = new Request("http://web/api/score/target_a", {
      method: "POST", body, headers: { "Content-Type": "application/json" }, duplex: "half",
    } as RequestInit & { duplex: "half" });
    const r = await score(req, { params: Promise.resolve({ target: "target_a" }) });
    expect(r.status).toBe(413);
    expect(pulled).toBeLessThanOrEqual(64 * 1024 + 2 * chunk.byteLength);
  });
});

describe("upstream failure injection through /api/score (RESILIENCE_TEST_REPORT.md)", () => {
  const post = () =>
    score(new Request("http://web/api/score/target_a", { method: "POST", body: JSON.stringify({ records: [{ cust_a: 1 }] }) }), {
      params: Promise.resolve({ target: "target_a" }),
    });
  const upstream = (status: number, body: string) => vi.fn(async () => new Response(body, { status, headers: { "Content-Type": "application/json" } }));

  beforeEach(() => vi.stubEnv("BAZARO_API_ORIGIN", "http://api:8000"));

  it.each([
    [500, '{"detail":"Traceback at /app/src/bazaro/api/scoring.py line 1"}', 502, "upstream_error"],
    [502, "<html>bad gateway</html>", 502, "upstream_error"],
    [503, '{"detail":"model not loaded"}', 503, "model_unavailable"],
    [504, "", 502, "upstream_error"],
    [200, "{not json", 502, "upstream_error"],
    [200, JSON.stringify({ target: "target_b", model_version: "2.0", provenance: "SYNTHETIC", disclaimer: "d", n: 1, results: [] }), 502, "upstream_error"],
  ])("upstream %i %s → %i %s, with no internal detail", async (status, body, want, code) => {
    vi.stubGlobal("fetch", upstream(status, body));
    const r = await post();
    expect(r.status).toBe(want);
    const text = await r.text();
    expect(JSON.parse(text)).toMatchObject({ ok: false, code });
    expect(text).not.toMatch(/Traceback|\/app\/src|scoring\.py|<html>/);
  });

  it("a 422 detail with a file path is passed on without the path", async () => {
    vi.stubGlobal("fetch", upstream(422, JSON.stringify({ detail: "unknown feature x in C:\\Users\\me\\model.joblib and /app/artifacts/models/x.joblib" })));
    const r = await post();
    expect(r.status).toBe(422);
    const j = await r.json();
    expect(j.details[0]).toContain("[path]");
    expect(JSON.stringify(j)).not.toContain("Users");
  });
});

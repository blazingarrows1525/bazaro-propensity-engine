import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "./route";

const call = (target: string, body: string, headers: Record<string, string> = {}) =>
  POST(new Request(`http://web/api/score/${target}`, { method: "POST", body, headers: { "Content-Type": "application/json", ...headers } }), {
    params: Promise.resolve({ target }),
  });

beforeEach(() => vi.stubEnv("BAZARO_API_ORIGIN", ""));
afterEach(() => vi.unstubAllEnvs());

describe("POST /api/score/[target]", () => {
  it("rejects targets outside the allowlist without calling anything", async () => {
    const r = await call("target_c", "{}");
    expect(r.status).toBe(404);
    expect(await r.json()).toMatchObject({ ok: false, code: "unknown_target" });
  });
  it("rejects path tricks in the target", async () => {
    expect((await call("..%2Fhealth", "{}")).status).toBe(404);
    expect((await call("target_a/../../x", "{}")).status).toBe(404);
  });
  it("rejects bodies over 64 KB", async () => {
    const big = JSON.stringify({ records: [{ a: "x".repeat(70 * 1024) }] });
    const r = await call("target_a", big);
    expect(r.status).toBe(413);
  });
  it("rejects invalid JSON and contract violations with 400", async () => {
    expect((await call("target_a", "{not json")).status).toBe(400);
    const r = await call("target_a", JSON.stringify({ records: Array(6).fill({ a: 1 }) }));
    expect(r.status).toBe(400);
    expect(await r.json()).toMatchObject({ code: "invalid_input" });
  });
  it("says scoring is unavailable in an analytics-only build instead of simulating a score", async () => {
    const r = await call("target_a", JSON.stringify({ records: [{ a: 1 }] }));
    expect(r.status).toBe(503);
    const body = await r.json();
    expect(body).toMatchObject({ ok: false, code: "not_configured" });
    expect(JSON.stringify(body)).not.toContain("probability");
  });
  it("is never cached", async () => {
    const r = await call("target_a", JSON.stringify({ records: [{ a: 1 }] }));
    expect(r.headers.get("Cache-Control")).toBe("no-store");
  });
});

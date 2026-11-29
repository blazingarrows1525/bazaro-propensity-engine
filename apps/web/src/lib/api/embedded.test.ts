/**
 * When the website scores by itself (embedded.ts): only in the live build, only with a well-formed key,
 * and a key that does not open the committed file gives a degraded API rather than an error or a score.
 * (The real key is never in tests; the release check opens the file with it.)
 */
import { randomBytes } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

async function load(env: Record<string, string>) {
  for (const [k, v] of Object.entries(env)) vi.stubEnv(k, v);
  vi.resetModules();
  return import("./embedded");
}
const KEY = randomBytes(32).toString("base64");

describe("embedded scorer switch", () => {
  it("is off in the local Docker build, even with a key", async () => {
    const m = await load({ NEXT_PUBLIC_BAZARO_DEPLOYMENT: "local", BAZARO_MODEL_KEY: KEY });
    expect(m.embeddedFetch()).toBeNull();
  });
  it("is off in the public analytics-only build, even with a key", async () => {
    const m = await load({ NEXT_PUBLIC_BAZARO_DEPLOYMENT: "public", BAZARO_MODEL_KEY: KEY });
    expect(m.embeddedFetch()).toBeNull();
  });
  it("is off in the live build without a key, or with a key that is not 32 bytes", async () => {
    expect((await load({ NEXT_PUBLIC_BAZARO_DEPLOYMENT: "live", BAZARO_MODEL_KEY: "" })).embeddedFetch()).toBeNull();
    expect((await load({ NEXT_PUBLIC_BAZARO_DEPLOYMENT: "live", BAZARO_MODEL_KEY: "short" })).embeddedFetch()).toBeNull();
  });
  it("a key that does not open the committed file: degraded, nothing loaded, the same function each call", async () => {
    const m = await load({ NEXT_PUBLIC_BAZARO_DEPLOYMENT: "live", BAZARO_MODEL_KEY: KEY });
    const api = m.embeddedFetch();
    expect(api).not.toBeNull();
    expect(m.embeddedFetch()).toBe(api);
    const health = await (await api!("/health", { method: "GET" })).json();
    expect(health.status).toBe("degraded");
    expect(health.models.target_a).toMatchObject({ loaded: false, error: "model file could not be opened" });
  });
});

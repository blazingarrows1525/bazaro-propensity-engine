import { expect, test } from "@playwright/test";

test.describe("local Docker build: live API", () => {
  test("the BFF enforces its allowlist, caps and no-store", async ({ request }) => {
    expect((await request.post("/api/score/target_c", { data: { records: [{}] } })).status()).toBe(404);
    expect((await request.post("/api/score/target_a", { data: { records: Array(6).fill({ a: 1 }) } })).status()).toBe(400);
    const big = await request.post("/api/score/target_a", { data: { records: [{ a: "x".repeat(70_000) }] } });
    expect(big.status()).toBe(413);
    const unknown = await request.post("/api/score/target_a", { data: { records: [{ not_a_feature: 1 }] } });
    expect(unknown.status()).toBe(422);
    expect(await unknown.json()).toMatchObject({ ok: false, code: "invalid_input" });
    expect(unknown.headers()["cache-control"]).toBe("no-store");
  });

  test("security headers are set and the API origin never reaches the browser", async ({ page, request }) => {
    const res = await request.get("/");
    const h = res.headers();
    expect(h["content-security-policy"]).toContain("frame-ancestors 'none'");
    expect(h["content-security-policy"]).not.toContain("unsafe-eval");
    expect(h["x-content-type-options"]).toBe("nosniff");
    expect(h["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    expect(h["x-powered-by"]).toBeUndefined();
    expect((await request.get("/app/overview")).headers()["x-robots-tag"]).toContain("noindex");

    const scripts: string[] = [];
    page.on("response", async (r) => {
      if (r.url().endsWith(".js")) scripts.push(await r.text());
    });
    await page.goto("/app/target-a");
    await page.waitForLoadState("networkidle");
    const all = (await page.content()) + scripts.join("\n");
    expect(all).not.toContain("api:8000");
    expect(all).not.toContain("BAZARO_API_ORIGIN");
  });
});

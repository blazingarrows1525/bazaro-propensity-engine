import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

async function load(env: Record<string, string | undefined>) {
  for (const [k, v] of Object.entries(env)) vi.stubEnv(k, v ?? "");
  vi.resetModules();
  return import("./deployment");
}

describe("deployment mode is fail-closed", () => {
  it("withholds data and disables scoring when nothing is set (the Vercel default)", async () => {
    const m = await load({ BAZARO_DATA_PUBLICATION: undefined, NEXT_PUBLIC_BAZARO_DEPLOYMENT: undefined });
    expect(m.PUBLICATION).toBe("withheld");
    expect(m.DEPLOYMENT).toBe("public");
  });
  it.each(["FULL", "yes", "true", "1", " full"])("only the exact value 'full' publishes data (%s does not)", async (v) => {
    expect((await load({ BAZARO_DATA_PUBLICATION: v })).WITHHELD).toBe(true);
  });
  it("the local Docker build opts in explicitly", async () => {
    const m = await load({ BAZARO_DATA_PUBLICATION: "full", NEXT_PUBLIC_BAZARO_DEPLOYMENT: "local" });
    expect(m.WITHHELD).toBe(false);
    expect(m.PUBLIC_DEPLOYMENT).toBe(false);
  });
});

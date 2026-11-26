import { describe, expect, it } from "vitest";
import { CAVEAT, ILLUSTRATIVE_NOTE, STOPS } from "./stops";

describe("observatory stops", () => {
  it("has the five stops in story order", () => {
    expect(STOPS.map((s) => s.label)).toEqual(["Observe", "Validate", "Understand", "Estimate", "Decide"]);
    expect(STOPS.map((s) => s.id)).toEqual(["observe", "validate", "understand", "estimate", "decide"]);
  });

  it("every camera stands well back from what it looks at", () => {
    for (const s of STOPS) {
      const d = Math.hypot(...s.camera.position.map((v, i) => v - s.camera.target[i]!));
      expect(d).toBeGreaterThan(1.5);
    }
  });

  it("copy carries no data values", () => {
    const texts = [...STOPS.flatMap((s) => [s.heading, s.body]), CAVEAT, ILLUSTRATIVE_NOTE];
    for (const t of texts) for (const m of t.match(/\d+/g) ?? []) expect(["30", "90"]).toContain(m);
  });

  it("keeps the propensity caveat verbatim", () => {
    expect(CAVEAT).toBe("Propensity is not uplift: this ranks who is likely to act, it does not show that a coupon causes it.");
  });
});

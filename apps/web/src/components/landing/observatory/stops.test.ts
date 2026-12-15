import { describe, expect, it } from "vitest";
import { CAVEAT, HOME_VIEW, ILLUSTRATIVE_NOTE, OPEN_VIEW, STOPS, type View } from "./stops";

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

  it("the views are clearly different: at least 25 degrees or a third of the distance apart", () => {
    const polar = ({ position: p, target: t }: View) => {
      const v = p.map((x, i) => x - t[i]!);
      const r = Math.hypot(...v);
      return { r, v: v.map((x) => x / r) };
    };
    const views = [HOME_VIEW, ...STOPS.map((s) => s.camera)].map(polar);
    for (let i = 0; i < views.length; i++)
      for (let j = i + 1; j < views.length; j++) {
        const [a, b] = [views[i]!, views[j]!];
        const deg = (Math.acos(Math.min(1, a.v.reduce((n, x, k) => n + x * b.v[k]!, 0))) * 180) / Math.PI;
        const nearer = 1 - Math.min(a.r, b.r) / Math.max(a.r, b.r);
        expect(deg >= 25 || nearer >= 0.33, `views ${i} and ${j}: ${deg.toFixed(0)} degrees, ${(nearer * 100).toFixed(0)}% nearer`).toBe(true);
      }
    expect(polar(OPEN_VIEW).r).toBeGreaterThan(polar(HOME_VIEW).r);
  });

  it("every stop names its part, for the open view", () => {
    expect(new Set(STOPS.map((s) => s.part)).size).toBe(5);
  });

  it("copy carries no data values", () => {
    const texts = [...STOPS.flatMap((s) => [s.heading, s.body, s.part]), CAVEAT, ILLUSTRATIVE_NOTE];
    for (const t of texts) for (const m of t.match(/\d+/g) ?? []) expect(["30", "90"]).toContain(m);
  });

  it("keeps the propensity caveat verbatim", () => {
    expect(CAVEAT).toBe("Propensity is not uplift: this ranks who is likely to act, it does not show that a coupon causes it.");
  });
});

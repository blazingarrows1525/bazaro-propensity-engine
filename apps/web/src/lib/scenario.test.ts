import { describe, expect, it } from "vitest";
import planner from "@/data/generated/planner.json";
import { curveOf } from "./offer-curve";
import { bestCut, EXAMPLE, scenario } from "./scenario";

const point = (share: number) => planner.curve[share - 1]!;

describe("scenario margin", () => {
  it("adds only the purchases the offer is assumed to cause, and charges the coupon on all of them", () => {
    const s = scenario({ offers: 1000, expected_purchases: 200 }, { margin: 5, contact: 0.1, coupon: 0.5, added: 0.25 });
    expect(s).toEqual({ extra: 50, earned: 250, coupons: 100, contacts: 100, margin: 50 });
  });

  it("is zero-sum without an effect: an offer that adds nothing only costs money", () => {
    const none = { ...EXAMPLE, added: 0 };
    for (const share of [1, 10, 50, 100]) expect(scenario(point(share), none).margin).toBeLessThan(0);
    expect(bestCut(planner.curve, none)).toBeNull();
  });

  it("finds the cut-off with the highest margin, and none does better", () => {
    const best = bestCut(planner.curve, EXAMPLE)!;
    const top = scenario(best, EXAMPLE).margin;
    planner.curve.filter((p) => p.share_pct % 10 === 0).forEach((p) => expect(scenario(p, EXAMPLE).margin).toBeLessThanOrEqual(top + 1e-9));
  });

  it("only stops where the data was measured: at a whole tenth of the list", () => {
    for (const contact of [0.01, 0.03, 0.05, 0.08, 0.12]) {
      for (const c of planner.offers.categories) {
        const best = bestCut(curveOf(c.tenths as [number, number][]), { ...EXAMPLE, contact });
        expect((best?.share_pct ?? 0) % 10, `${c.display} at ${contact}`).toBe(0);
      }
    }
  });

  it("goes further down the list as contacts get cheaper", () => {
    const cheap = bestCut(planner.curve, { ...EXAMPLE, contact: 0.005 })!;
    const dear = bestCut(planner.curve, { ...EXAMPLE, contact: 0.15 })!;
    expect(cheap.share_pct).toBeGreaterThan(dear.share_pct);
  });

  it("the example shows a targeted list and a blanket campaign apart", () => {
    expect(scenario(point(10), EXAMPLE).margin).toBeGreaterThan(scenario(point(100), EXAMPLE).margin);
  });
});

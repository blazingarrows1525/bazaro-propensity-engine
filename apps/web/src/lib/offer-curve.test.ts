import { describe, expect, it } from "vitest";
import planner from "@/data/generated/planner.json";
import targetA from "@/data/generated/target_a.json";
import { bestLists, curveOf } from "./offer-curve";
import { EXAMPLE, scenario } from "./scenario";

const tenths = (t: number[][]) => t as [number, number][];

describe("the curve of one offer", () => {
  it("follows the rule of the Python export: the published tenths give the published curve", () => {
    const mine = curveOf(targetA.deciles.map((d) => [d.n, d.positives] as const));
    planner.curve.forEach((theirs, i) => {
      expect(mine[i]!.offers).toBe(theirs.offers);
      expect(mine[i]!.expected_purchases).toBeCloseTo(theirs.expected_purchases, 0);
      expect(mine[i]!.share_of_purchases).toBeCloseTo(theirs.share_of_purchases, 4);
      expect(mine[i]!.hit_rate).toBeCloseTo(theirs.hit_rate, 4);
      expect(mine[i]!.lift_vs_random).toBeCloseTo(theirs.lift_vs_random, 3);
    });
  });

  it("reaches every purchase of its own category at the end of the list", () => {
    for (const c of planner.offers.categories) {
      const end = curveOf(tenths(c.tenths))[99]!;
      expect(end.offers).toBe(c.offers);
      expect(end.expected_purchases).toBeCloseTo(c.purchases, 6);
      expect(end.lift_vs_random).toBeCloseTo(1, 6);
    }
  });
});

describe("the best list for each offer", () => {
  const offers = planner.offers.categories.map((c) => ({ key: c.key, display: c.display, curve: curveOf(tenths(c.tenths)) }));
  const best = bestLists(offers, EXAMPLE);

  it("is never worse than contacting everyone, and together never worse than one length for all", () => {
    best.lists.forEach((l) => expect(l.margin).toBeGreaterThanOrEqual(l.blanket - 1e-9));
    expect(best.each).toBeCloseTo(best.lists.reduce((s, l) => s + l.margin, 0), 6);
    expect(best.each).toBeGreaterThanOrEqual(best.one.margin);
    expect(best.one.margin).toBeGreaterThanOrEqual(best.blanket);
  });

  it("differs by offer: nearly everyone for milk, a short list for beef", () => {
    const share = (name: string) => best.lists.find((l) => l.display === name)!.share;
    expect(share("Milk")).toBeGreaterThan(80);
    expect(share("Beef")).toBeLessThan(50);
  });

  it("sends nothing where no list earns anything", () => {
    const none = bestLists(offers, { margin: 0, contact: 0.3, coupon: 1, added: 0 });
    none.lists.forEach((l) => expect(l).toMatchObject({ share: 0, margin: 0 }));
    expect(none.one).toEqual({ share: 0, margin: 0 });
    expect(none.blanket).toBeCloseTo(offers.reduce((s, o) => s + scenario(o.curve[99]!, { margin: 0, contact: 0.3, coupon: 1, added: 0 }).margin, 0), 6);
  });
});

import type { PlannerPoint } from "@/lib/schemas/export";
import { bestCut, MEASURED, scenario, type Assumptions } from "./scenario";

type Tenth = readonly [offers: number, purchases: number];

/** To the nearest whole number, and from exactly halfway to the even one, as Python does. */
const whole = (v: number) => (v % 1 === 0.5 && Math.floor(v) % 2 === 0 ? Math.floor(v) : Math.round(v));

/**
 * The planner's curve from a table of tenths, best scores first. Inside a partly taken tenth, offers convert at that
 * tenth's rate: the rule of budget_plan in src/bazaro/dashboard/data.py, and a test holds the two equal.
 */
export function curveOf(tenths: readonly Tenth[]): PlannerPoint[] {
  const offers = tenths.reduce((s, [n]) => s + n, 0);
  const purchases = tenths.reduce((s, [, k]) => s + k, 0);
  const base = purchases / offers;
  return Array.from({ length: 100 }, (_, i) => {
    const want = ((i + 1) / 100) * offers;
    let [taken, reached] = [0, 0];
    for (const [n, k] of tenths) {
      const take = Math.min(n, want - taken);
      if (take <= 0) break;
      taken += take;
      reached += (k * take) / n;
    }
    const hit = reached / taken;
    return {
      share_pct: i + 1, offers: whole(taken), expected_purchases: reached, share_of_purchases: reached / purchases,
      hit_rate: hit, random_purchases: base * taken, lift_vs_random: hit / base,
    };
  });
}

export type Offer = { key: string; display: string; curve: readonly PlannerPoint[] };
export type BestList = { key: string; display: string; /** percent of the offer's households, 0 for nobody */ share: number; margin: number; /** contacting everyone instead */ blanket: number };

/** The list that earns most for each offer, against one length for all of them and against contacting everyone. */
export function bestLists(offers: readonly Offer[], a: Assumptions) {
  const lists: BestList[] = offers.map(({ key, display, curve }) => {
    const best = bestCut(curve, a);
    return { key, display, share: best?.share_pct ?? 0, margin: best ? scenario(best, a).margin : 0, blanket: scenario(curve[99]!, a).margin };
  });
  const together = (share: number) => offers.reduce((s, o) => s + scenario(o.curve[share - 1]!, a).margin, 0);
  const one = MEASURED.map((share) => ({ share: share as number, margin: together(share) })).reduce((x, l) => (l.margin > x.margin ? l : x), { share: 0, margin: 0 });
  return { lists, each: lists.reduce((s, l) => s + l.margin, 0), one, blanket: together(100) };
}

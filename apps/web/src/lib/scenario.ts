/**
 * The planner's margin scenario: the measured curve of past purchases, combined with assumptions the reader sets.
 * The data holds no costs, no margins and no experiment, so nothing here is a measured effect; the page calls it
 * "scenario-estimated" wherever it appears.
 */
export type Assumptions = {
  /** dollars earned on one extra own-brand purchase */ margin: number;
  /** dollars to send one offer */ contact: number;
  /** dollars given away on every purchase in the list, also on those that would have happened anyway */ coupon: number;
  /** share of the purchases in the list that the offer caused, 0 to 1 */ added: number;
};

/** Round numbers to start from. They are examples, not data. */
export const EXAMPLE: Assumptions = { margin: 4, contact: 0.05, coupon: 0.5, added: 0.25 };

type Point = { offers: number; expected_purchases: number };

/** The curve is measured at every tenth of the list. Between two of them it is a straight line, so a "best" list there would only look precise. */
export const MEASURED = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100] as const;

export function scenario(p: Point, a: Assumptions) {
  const extra = p.expected_purchases * a.added;
  const earned = extra * a.margin;
  const coupons = p.expected_purchases * a.coupon;
  const contacts = p.offers * a.contact;
  return { extra, earned, coupons, contacts, margin: earned - coupons - contacts };
}

/** The measured cut-off with the highest margin, or null when none earns anything. */
export function bestCut<P extends Point>(curve: readonly P[], a: Assumptions): P | null {
  const best = MEASURED.map((share) => curve[share - 1]!).reduce((x, p) => (scenario(p, a).margin > scenario(x, a).margin ? p : x));
  return scenario(best, a).margin > 0 ? best : null;
}

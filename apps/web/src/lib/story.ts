/**
 * The few numbers the website tells its story with, all worked out from the aggregate export. They are the same
 * numbers as on the "Business summary" page of the Power BI report. Functions, not constants: a withheld build has
 * no data, and its pages never call them.
 */
import type { Column } from "@/components/charts/columns";
import { count, dateOf, money, monthName, pct } from "@/components/charts/scale";
import { SHORT, type View } from "@/lib/eda-view";
import { plainFact } from "@/lib/plain-facts";
import { bestCut, EXAMPLE, scenario } from "@/lib/scenario";
import type { EdaDoc, PlannerDoc, TargetADoc, TargetBDoc } from "@/lib/schemas/export";

/** Money the way it is said aloud: $8.1 million, $29. */
export function said(v: number) {
  if (v >= 999_500) return `$${(v / 1e6).toFixed(1)} million`;
  const step = v >= 1000 ? 10 ** (Math.floor(Math.log10(v)) - 1) : 1;
  return money(Math.round(v / step) * step);
}
export const of100 = (share: number) => `${Math.round(share * 100)} of 100`;

/* ---------------------------------------------------------------- the shop */

/** Five numbers for the shop or one department: the round one to remember, the exact one under it. */
export function shopNumbers(view: View) {
  const { totals, kpis } = view;
  const basket = totals.sales / totals.baskets;
  const signed = (v: number, digits = 0) => `${v < 0 ? "−" : "+"}${pct(Math.abs(v), digits)}`;
  return [
    { name: "Sales", value: said(totals.sales), exact: `Paid in two years: $${count(totals.sales)}` },
    { name: "Shopping trips", value: count(Math.round(totals.baskets / 1000) * 1000), exact: `Exactly ${count(totals.baskets)}` },
    { name: "Average basket", value: said(basket), exact: `One trip brings in $${basket.toFixed(2)}` },
    { name: "Own-brand share", value: pct(totals.own), exact: `Sales of the shop's own label: ${pct(totals.own, 1)}` },
    { name: "Growth", value: signed(kpis.growth), exact: `Against the same weeks last year: ${signed(kpis.growth, 1)}` },
  ];
}

/** What the study is built on. */
export const dataset = (e: EdaDoc) => [
  { value: count(e.totals.households), name: "households" },
  { value: "2 years", name: "of shopping" },
  { value: count(e.totals.baskets), name: "shopping trips" },
  { value: `${(e.totals.lines / 1e6).toFixed(1)} million`, name: "receipt lines" },
  { value: String(e.campaigns.length), name: "coupon campaigns" },
];

/**
 * Sales of the one full calendar year in the data, month by month. The daily sales start on 23 March (inferred).
 * A day with too few shoppers is hidden in the export; it gets its part of what its week sold.
 */
export function monthlySales(e: EdaDoc, view: View): Column[] {
  const { offset, days } = e.calendar;
  const daily = view.calendar.flatMap((week, w) => {
    const hidden = week.filter((v, d) => v === null && w * 7 + d >= offset && w * 7 + d < offset + days).length;
    const rest = Math.max(0, (view.weekly.sales[w] ?? 0) - week.reduce<number>((s, v) => s + (v ?? 0), 0));
    return week.map((v) => v ?? (hidden ? rest / hidden : 0));
  }).slice(offset, offset + days);
  const sums = new Map<number, number>(); // months counted from January of the first year
  let [year, last] = [0, 0];
  daily.forEach((v, i) => {
    const { month } = dateOf(i + 1);
    if (month < last) year += 1;
    last = month;
    sums.set(year * 12 + month, (sums.get(year * 12 + month) ?? 0) + v);
  });
  const full = Array.from({ length: 12 }, (_, i) => sums.get(12 + i + 1)! / 1000);
  const best = Math.max(...full);
  return full.map((v, i) => ({ name: monthName(i + 1), value: v, text: best < 20 ? v.toFixed(1) : String(Math.round(v)), main: v === best }));
}
export const LONG_MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"] as const;

/** The ten departments of the filter: what each sells, or how much of it is the shop's own label. */
export function departments(e: EdaDoc, measure: "sales" | "own", chosen: string) {
  const list = e.filters.map((k) => e.departments.find((d) => d.key === k)!).sort((a, b) => b.sales - a.sales);
  const lead = list.some((d) => d.key === chosen) ? chosen : list[0]!.key;
  return {
    keys: list.map((d) => d.key),
    share: list.find((d) => d.key === lead)!.sales / e.totals.sales,
    second: list[1]!,
    columns: list.map((d): Column => ({
      name: SHORT[d.key]!,
      value: measure === "sales" ? d.sales : d.own_brand_share,
      text: measure === "sales" ? `$${(d.sales / 1e6).toFixed(1)}` : pct(d.own_brand_share),
      under: measure === "sales" ? `own brand ${pct(d.own_brand_share)}` : `$${(d.sales / 1e6).toFixed(1)}M sales`,
      main: measure === "sales" ? d.key === lead : d.key === chosen,
    })),
  };
}

/** Products that share a basket: of 100 baskets with the first, how many also hold the second. */
export function together(view: View) {
  const pairs = view.pairs.filter((p) => p.lift > 1 && p.a !== "Miscellaneous" && p.b !== "Miscellaneous").sort((a, b) => b.share - a.share).slice(0, 5);
  return { first: pairs[0] ?? null, bars: pairs.map((p) => ({ label: `${p.a} + ${p.b.toLowerCase()}`, value: p.share })) };
}

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"] as const;
export const hourText = (h: number) => (h === 0 ? "midnight" : h === 12 ? "noon" : `${h % 12} ${h < 12 ? "am" : "pm"}`);
/** An average week, hour by hour, and its strongest hour. */
export function week(view: View, measure: "sales" | "trips") {
  const values = measure === "sales" ? view.clock.sales : view.clock.baskets;
  const best = values.flatMap((row, r) => row.map((v, h) => ({ v: v ?? -1, r, h }))).reduce((a, b) => (b.v > a.v ? b : a));
  return { values, best: best.v, when: `${DAYS[best.r]} at ${hourText(best.h)}`, say: (r: number, h: number) => `${DAYS[r]}, ${hourText(h)}` };
}

/** Households in ten equal groups by what they spend: the share of sales each brings. */
export function spenders(view: View) {
  const c = view.concentration;
  const names = ["Top 10%", "2", "3", "4", "5", "6", "7", "8", "9", "Last 10%"];
  return {
    top: c[10]!,
    half: 1 - c[50]!,
    people: Math.round(view.totals.households / 10),
    columns: names.map((name, i): Column => ({ name, value: c[(i + 1) * 10]! - c[i * 10]!, text: pct(c[(i + 1) * 10]! - c[i * 10]!), main: i === 0 })),
  };
}
/** Households in five equal groups by how often they come: the share of sales each brings. */
export function visitors(view: View) {
  const shares = [...view.groups.by_trips].reverse();
  const names = ["Most often", "Often", "Sometimes", "Rarely", "Least often"];
  return { top: shares[0]!, last: shares[4]!, columns: names.map((name, i): Column => ({ name, value: shares[i]!, text: pct(shares[i]!), main: i === 0 })) };
}

/** Personal campaigns (type A: coupons chosen from past shopping) against the two types that send everybody the same. */
export function coupons(e: EdaDoc): { personal: number; same: number; columns: Column[] } {
  const rate = (own: boolean) => {
    const t = e.coupons.types.filter((x) => (x.type === "TypeA") === own);
    return t.reduce((s, x) => s + (x.used ?? 0), 0) / t.reduce((s, x) => s + x.mailings, 0);
  };
  const [personal, same] = [rate(true), rate(false)];
  return { personal, same, columns: [{ name: "Personal", value: personal, text: pct(personal), under: "chosen from past shopping", main: true }, { name: "Same for all", value: same, text: pct(same), under: "everybody gets the same" }] };
}

/** What a household had spent before the first campaign: those that later got one, and those that never did. */
export function chosenForCampaigns(e: EdaDoc) {
  const [got, never] = [e.exposure.exposed, e.exposure.never];
  const col = (name: string, g: typeof got, main: boolean): Column => ({ name, value: g.spend.median, text: money(g.spend.median), under: `${count(g.households)} households`, main });
  return { times: Math.floor(got.spend.median / never.spend.median), columns: [col("Got a campaign", got, true), col("Never got one", never, false)] };
}

const BANDS: [string, string[]][] = [
  ["Last week", ["1_7"]],
  ["8 to 30 days", ["8_14", "15_30"]],
  ["1 to 3 months", ["31_60", "61_90"]],
  ["Longer ago", ["91_180", "181_plus"]],
  ["Never", ["never_own_brand", "never_category"]],
];
/**
 * How many buy the own brand within 30 days of an offer, by when they last bought it. A department with too few
 * offers has no pattern of its own: then it is the whole shop's (`own` is false).
 */
export function habit(e: EdaDoc, view: View): { own: boolean; columns: Column[] } {
  const rows = e.history.map((h, i) => ({ key: h.key, ...(view.signals?.history[i] ?? { rate: null, n: 0 }) }));
  const rates = (list: readonly { key: string; rate: number | null; n: number }[]) =>
    BANDS.map(([, keys]) => {
      const band = list.filter((h) => keys.includes(h.key) && h.n > 0);
      if (!band.length || band.some((h) => h.rate === null)) return null; // hidden, or partly hidden: too few offers
      return band.reduce((s, h) => s + h.rate! * h.n, 0) / band.reduce((s, h) => s + h.n, 0);
    });
  const mine = rates(rows);
  const own = mine.every((v) => v !== null);
  return { own, columns: (own ? (mine as number[]) : (rates(e.history) as number[])).map((v, i): Column => ({ name: BANDS[i]![0], value: v, text: pct(v), main: i === 0 })) };
}

/** The products whose own brand is bought most often within 30 days of an offer. */
export function everyday(e: EdaDoc, view: View) {
  const mine = e.categories.filter((c) => c.department === view.key);
  const own = !view.all && mine.length >= 3;
  const top = [...(own ? mine : e.categories)].sort((a, b) => b.rate - a.rate).slice(0, 6);
  return { own, first: top.slice(0, 3).map((c) => c.name), bars: top.map((c) => ({ label: c.name, value: c.rate })) };
}

/* ---------------------------------------------------------------- the model */

/** Of all purchases, how many fall in each tenth of the ranked list. */
export function tenths(a: TargetADoc): Column[] {
  const all = a.deciles.reduce((s, d) => s + d.positives, 0);
  return a.deciles.map((d, i) => {
    const v = d.positives / all;
    return { name: i === 0 ? "Best 10%" : i === 9 ? "Last 10%" : String(d.decile), value: v, text: v < 0.005 ? "0" : String(Math.round(v * 100)), main: i === 0 };
  });
}

/** Of 100 purchases, how many are in the best tenth of the list: by chance, with a simple model, and with ours. */
export function models(a: TargetADoc) {
  const of = (key: string) => a.models_test.find((m) => m.key === key)!;
  const [simple, ours] = [of("logistic_regression_calibrated"), of("lightgbm_calibrated")];
  const col = (name: string, v: number, under: string, main = false): Column => ({ name, value: v, text: String(Math.round(v * 100)), under, main });
  return {
    simpleError: simple.ece! * 100,
    error: ours.ece! * 100,
    columns: [col("No model", 0.1, "offers sent at random"), col("Simple model", simple.top_decile_lift! / 10, "logistic regression"), col("Our model", ours.top_decile_lift! / 10, "LightGBM", true)],
  };
}

/** What the brief asked for and what the model reached, in plain words; the technical name is the small print. */
export function goals(a: TargetADoc) {
  const m = a.models_test.find((x) => x.key === "lightgbm_calibrated")!;
  const g = a.brief_targets;
  return [
    { name: "It finds buyers", value: `${m.pr_auc_over_base_rate!.toFixed(1)} times`, text: "better than guessing", goal: `Goal: ${g.pr_auc_over_base_rate} times`, technical: `PR-AUC ÷ base rate: ${m.pr_auc_over_base_rate!.toFixed(2)}`, met: m.pr_auc_over_base_rate! >= g.pr_auc_over_base_rate },
    { name: "The top of the list is good", value: `${m.top_decile_lift!.toFixed(1)} times`, text: "as many purchases as on average", goal: `Goal: ${g.top_decile_lift} times`, technical: `Lift in the top 10%: ${m.top_decile_lift!.toFixed(2)}`, met: m.top_decile_lift! >= g.top_decile_lift },
    { name: "Its chances are honest", value: `${(m.ece! * 100).toFixed(1)} points`, text: "off, on average", goal: `Goal: at most ${g.ece * 100} points`, technical: `Calibration error (ECE): ${m.ece!.toFixed(3)}`, met: m.ece! <= g.ece },
  ];
}

/** The five facts that count most, as shares of all the model looks at. */
export const drivers = (a: TargetADoc) => a.shap_top.slice(0, 5).map((s) => ({ label: plainFact(s.feature), value: s.share }));

/** Households that bought the own brand in the category before, and those that never did. */
export function fans(p: PlannerDoc) {
  const [before, fresh] = ["prior_premium_buyers", "new_to_premium_in_commodity"].map((k) => p.buyer_segments.find((s) => s.key === k)!) as [PlannerDoc["buyer_segments"][number], PlannerDoc["buyer_segments"][number]];
  const share = (before.n! * before.base_rate!) / p.totals.purchases;
  const columns: Column[] = [
    { name: "Bought it before", value: before.base_rate!, text: of100(before.base_rate!), main: true },
    { name: "Never bought it", value: fresh.base_rate!, text: of100(fresh.base_rate!) },
  ];
  return { share, columns };
}

/* ---------------------------------------------------------------- the campaign */

const LENGTHS = [10, 20, 30, 50] as const;
/** Purchases reached with the best part of the list, and with as many offers sent at random. */
export function reached(p: PlannerDoc) {
  return LENGTHS.map((s) => ({ share: s, list: p.curve[s - 1]!.share_of_purchases, random: s / 100 }));
}

/** The example money: what a campaign earns at five list lengths. The costs are examples, not Bazaro's. */
export function earned(p: PlannerDoc) {
  const best = bestCut(p.curve, EXAMPLE)!.share_pct;
  const columns = [...LENGTHS, 100].map((s): Column => {
    const v = Math.round(scenario(p.curve[s - 1]!, EXAMPLE).margin / 100) * 100;
    return { name: s === 100 ? "All" : `Best ${s}%`, value: v, text: `${v > 0 ? "+" : ""}${money(v)}`, main: s === best, bad: v < 0 };
  });
  return { best, columns };
}

/* ---------------------------------------------------------------- the membership test (SYNTHETIC) */

/** The simulated club at the end of the two years. */
export function club(b: TargetBDoc) {
  const s = b.membership.status_at_end;
  return [
    { name: "Households in the test", value: count(b.membership.households) },
    { name: "Joined the club", value: of100(b.membership.joined_share) },
    { name: "Still members", value: count(s.active!) },
    { name: "Left again", value: count(s.cancelled!) },
  ];
}

/** Share of households that joined, from the smallest spenders to the biggest. */
export function joiners(b: TargetBDoc): Column[] {
  const rates = Object.values(b.behaviour_check.join_rate_by_programme_spend_quartile!);
  return rates.map((v, i) => ({ name: ["Smallest spenders", "Second", "Third", "Biggest spenders"][i]!, value: v, text: pct(v), main: i === rates.length - 1 }));
}

/** Of 100 sign-ups, how many are in the top 10% of the list: at random, with the model, and the goal of the brief. */
export function joinersFound(a: TargetADoc, b: TargetBDoc) {
  const model = b.results.find((r) => r.display === "LightGBM (calibrated)")!.test.top_decile_lift! / 10;
  const goal = a.brief_targets.top_decile_lift / 10;
  const col = (name: string, v: number, main = false): Column => ({ name, value: v, text: String(Math.round(v * 100)), main });
  return { model, goal, columns: [col("At random", 0.1), col("Our list", model, true), col("The goal", goal)] };
}

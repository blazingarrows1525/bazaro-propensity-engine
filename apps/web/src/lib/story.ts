/**
 * The few numbers the website tells its story with, all worked out from the aggregate export. They are the same
 * numbers as on the "Business summary" page of the Power BI report. Functions, not constants: a withheld build has
 * no data, and its pages never call them.
 */
import type { Column } from "@/components/charts/columns";
import { count, dateOf, money, monthName, pct } from "@/components/charts/scale";
import { featureName } from "@/lib/feature-names";
import { bestCut, EXAMPLE, scenario } from "@/lib/scenario";
import type { EdaDoc, PlannerDoc, TargetADoc, TargetBDoc } from "@/lib/schemas/export";

/** Money the way it is said aloud: $8.1 million, $29. */
export function said(v: number) {
  if (v >= 999_500) return `$${(v / 1e6).toFixed(1)} million`;
  const step = v >= 1000 ? 10 ** (Math.floor(Math.log10(v)) - 1) : 1;
  return money(Math.round(v / step) * step);
}
export const of100 = (share: number) => `${Math.round(share * 100)} of 100`;
const thousand = (v: number) => Math.round(v / 1000);

/* ---------------------------------------------------------------- the shop */

/** Five numbers for the whole shop: the round one to remember, the exact one under it. */
export function shopNumbers(e: EdaDoc) {
  const basket = e.totals.sales / e.totals.baskets;
  return [
    { name: "Sales", value: said(e.totals.sales), exact: `Paid in two years: $${count(e.totals.sales)}` },
    { name: "Shopping trips", value: count(Math.round(e.totals.baskets / 1000) * 1000), exact: `Exactly ${count(e.totals.baskets)}` },
    { name: "Average basket", value: said(basket), exact: `One trip brings in $${basket.toFixed(2)}` },
    { name: "Own-brand share", value: pct(e.totals.own_brand_share), exact: `Sales of the shop's own label: ${pct(e.totals.own_brand_share, 1)}` },
    { name: "Growth", value: `+${pct(e.kpis.growth)}`, exact: `Against the same weeks last year: +${pct(e.kpis.growth, 1)}` },
  ];
}

/** Sales of the one full calendar year in the data, month by month. The daily sales start on 23 March (inferred). */
export function monthlySales(e: EdaDoc): Column[] {
  const days = e.calendar.sales.flat().slice(e.calendar.offset, e.calendar.offset + e.calendar.days);
  const sums = new Map<number, number>(); // months counted from January of the first year
  let [year, last] = [0, 0];
  days.forEach((v, i) => {
    const { month } = dateOf(i + 1);
    if (month < last) year += 1;
    last = month;
    sums.set(year * 12 + month, (sums.get(year * 12 + month) ?? 0) + (v ?? 0));
  });
  const full = Array.from({ length: 12 }, (_, i) => thousand(sums.get(12 + i + 1)!));
  const best = Math.max(...full);
  return full.map((v, i) => ({ name: monthName(i + 1), value: v, text: String(v), main: v === best }));
}

/** The biggest departments without fuel (all fuel counts as own brand), and how much of each is the shop's own label. */
export function departments(e: EdaDoc) {
  const top = [...e.departments].filter((d) => d.key !== "KIOSK-GAS").sort((a, b) => b.sales - a.sales).slice(0, 5);
  const short: Record<string, string> = { "DRUG GM": "Home & health", PRODUCE: "Fruit & veg", "MEAT-PCKGD": "Packed meat" };
  return {
    share: top[0]!.sales / e.totals.sales,
    second: top[1]!,
    columns: top.map((d, i): Column => ({ name: short[d.key] ?? d.name, value: d.sales, text: `$${(d.sales / 1e6).toFixed(1)}M`, under: `own brand ${pct(d.own_brand_share)}`, main: i === 0 })),
  };
}

/** Households in three groups by what they spend, and the share of sales each group brings. */
export function spenders(e: EdaDoc) {
  const c = e.concentration;
  const groups: [string, number, string][] = [["Top 10%", c[10]!, "of households"], ["Next 40%", c[50]! - c[10]!, "of households"], ["Other half", 1 - c[50]!, "of households"]];
  return { top: c[10]!, people: Math.round(e.totals.households / 10), columns: groups.map(([name, v, under], i): Column => ({ name, value: v, text: pct(v), under, main: i === 0 })) };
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

/** How many buy the own brand within 30 days of an offer, by when they last bought it. */
export function habit(e: EdaDoc): Column[] {
  const bands: [string, string[]][] = [
    ["Last week", ["1_7"]],
    ["8 to 30 days", ["8_14", "15_30"]],
    ["1 to 3 months", ["31_60", "61_90"]],
    ["Longer ago", ["91_180", "181_plus"]],
    ["Never", ["never_own_brand", "never_category"]],
  ];
  return bands.map(([name, keys], i) => {
    const rows = e.history.filter((h) => keys.includes(h.key));
    const rate = rows.reduce((s, h) => s + h.rate * h.n, 0) / rows.reduce((s, h) => s + h.n, 0);
    return { name, value: rate, text: pct(rate), main: i === 0 };
  });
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

/** What the brief asked for and what the model reached, in plain words; the technical name is the small print. */
export function goals(a: TargetADoc) {
  const m = a.models_test.find((x) => x.key === "lightgbm_calibrated")!;
  const g = a.brief_targets;
  return [
    { name: "It finds buyers", value: `${m.pr_auc_over_base_rate!.toFixed(1)} times`, text: "better than guessing", goal: `Goal: ${g.pr_auc_over_base_rate} times`, technical: `PR-AUC ÷ base rate: ${m.pr_auc_over_base_rate!.toFixed(2)}`, met: m.pr_auc_over_base_rate! >= g.pr_auc_over_base_rate },
    { name: "The top of the list is good", value: `${m.top_decile_lift!.toFixed(1)} times`, text: "as many buyers as on average", goal: `Goal: ${g.top_decile_lift} times`, technical: `Lift in the top 10%: ${m.top_decile_lift!.toFixed(2)}`, met: m.top_decile_lift! >= g.top_decile_lift },
    { name: "Its chances are honest", value: `${(m.ece! * 100).toFixed(1)} points`, text: "off, on average", goal: `Goal: at most ${g.ece * 100} points`, technical: `Calibration error (ECE): ${m.ece!.toFixed(3)}`, met: m.ece! <= g.ece },
  ];
}

const PLAIN: Record<string, string> = {
  cc_premium_lines_ever: "How often they bought our brand in this category",
  cc_premium_recency_days: "How long ago they last bought it",
  comm_premium_spend_share_365: "How strong our brand is in this category",
  comm_n_buyers_365: "How many households buy this category",
  cc_premium_line_share_ever: "How much of their basket here is our brand",
};
/** The five facts that count most, as shares of all the model looks at. */
export const drivers = (a: TargetADoc) => a.shap_top.slice(0, 5).map((s) => ({ label: PLAIN[s.feature] ?? featureName(s.feature), value: s.share }));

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
/** Buyers reached with the best part of the list, and with as many offers sent at random. */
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

/** Share of households that joined, from the smallest spenders to the biggest. */
export function joiners(b: TargetBDoc): Column[] {
  const rates = Object.values(b.behaviour_check.join_rate_by_programme_spend_quartile!);
  return rates.map((v, i) => ({ name: ["Smallest spenders", "Second", "Third", "Biggest spenders"][i]!, value: v, text: pct(v), main: i === rates.length - 1 }));
}

/** Of 100 joiners, how many are in the top 10% of the list: at random, with the model, and the goal of the brief. */
export function joinersFound(a: TargetADoc, b: TargetBDoc) {
  const model = b.results.find((r) => r.display === "LightGBM (calibrated)")!.test.top_decile_lift! / 10;
  const goal = a.brief_targets.top_decile_lift / 10;
  const col = (name: string, v: number, main = false): Column => ({ name, value: v, text: String(Math.round(v * 100)), main });
  return { model, goal, columns: [col("At random", 0.1), col("Our list", model, true), col("The goal", goal)] };
}

import { count, pct } from "@/components/charts/scale";
import type { EdaDoc } from "@/lib/schemas/export";
import type { View } from "./view";

export type Kpi = {
  name: string;
  /** said simply, and the exact figure under it */
  value: string;
  exact: string;
  /** how it is counted */
  how: string;
};

const cents = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const money = (v: number) => `$${count(v)}`;
/** Money the way it is said aloud: $8.1 million, $87,000, $29. */
export function simple(v: number) {
  if (v >= 999_500) return `$${(v / 1e6).toFixed(1)} million`;
  const step = v >= 1000 ? 10 ** (Math.floor(Math.log10(v)) - 1) : 1;
  return money(Math.round(v / step) * step);
}
/** "82 of 100", and in words where rounding would claim everybody or nobody. */
export function of100(part: number, whole: number) {
  const n = Math.round((part / whole) * 100);
  return part === whole ? "All" : n === 100 ? "Almost all" : n === 0 ? "Almost none" : `${n} of 100`;
}
const signed = (v: number, digits: number) => (Number((v * 100).toFixed(digits)) === 0 ? pct(0, digits) : `${v < 0 ? "−" : "+"}${pct(Math.abs(v), digits)}`);

/** The KPIs of the Power BI report, for the whole store or the chosen department, on three shelves. */
export function kpisOf(eda: EdaDoc, view: View): { title: string; kpis: Kpi[] }[] {
  const { kpis: k, totals, distributions: d } = view;
  const c = eda.coupons;
  return [
    {
      title: "Sales",
      kpis: [
        { name: "Sales", value: simple(totals.sales), exact: `${money(totals.sales)} in two years, ${simple(k.sales_year)} in the last twelve months`, how: "What the tills took: after the store's own discounts, before coupons." },
        { name: "Growth", value: signed(k.growth, 0), exact: `${signed(k.growth, 1)} on the same weeks a year before`, how: "Days 482 to 711 against the same weekdays 52 weeks earlier. The climb before that is households joining the data, so it is left out." },
        { name: "Sales a week", value: simple(k.sales_per_week), exact: `${money(k.sales_per_week)}, average of weeks 18 to 101`, how: "Only full weeks, after households had stopped joining the data." },
        { name: view.all ? "Average basket" : "In the average basket", value: simple(d.basket_value.mean), exact: `$${cents.format(d.basket_value.mean)} and ${d.basket_lines.mean.toFixed(1)} products`, how: "Sales divided by baskets. A product is one line on the receipt." },
      ],
    },
    {
      title: "Shoppers",
      kpis: [
        { name: "Active households", value: of100(k.active, k.households), exact: `${count(k.active)} of ${count(k.households)}. The other ${count(k.households - k.active)} have lapsed`, how: `Bought ${view.all ? "" : "here "}in the last 30 days of the data. Lapsed: nothing in those 30 days.` },
        { name: "Trips a week", value: k.trips_per_week.toFixed(1), exact: `${k.trips_per_week.toFixed(2)} per household, usually ${count(k.days_between)} ${k.days_between === 1 ? "day" : "days"} apart`, how: "Baskets per household and week, weeks 18 to 101. The days apart are the middle value of all gaps between two shopping days." },
        { name: "A typical household", value: simple(d.household_spend.median), exact: `${money(d.household_spend.median)} in two years`, how: "The household in the middle: half spent more, half spent less." },
        view.all
          ? { name: "With the shop", value: `${Math.round(eda.store.tenure_months)} months`, exact: `${eda.store.tenure_months.toFixed(1)} from first to last visit`, how: "The average time between a household's first and last purchase in the data." }
          : { name: "Households that buy it", value: of100(totals.households, eda.totals.households), exact: `${count(totals.households)} of ${count(eda.totals.households)}`, how: "Bought from this department at least once in two years." },
      ],
    },
    {
      title: "Own brand, discounts and coupons",
      kpis: [
        { name: "Own-brand share", value: pct(totals.own), exact: `${pct(totals.own, 1)} of sales${view.all ? `, ${pct(eda.store.own_brand_share_without_fuel, 1)} without fuel` : ""}`, how: "Sales of the store's own brand divided by all sales. All fuel counts as own brand." },
        { name: "Buy own brand", value: of100(k.own_brand_households, k.households), exact: `${count(k.own_brand_households)} of ${count(k.households)} households, once or more`, how: `Households that bought own brand${view.all ? "" : " in this department"} at least once in two years.` },
        { name: "Discounts", value: pct(k.discount_rate), exact: `${pct(k.discount_rate, 1)} of shelf prices, ${money(k.discount)} given away`, how: `Store discounts, coupons and coupon matches together. ${money(k.net)} is left after all of them.` },
        { name: "Coupon response", value: of100(c.used, c.mailings), exact: `${count(c.used)} of ${count(c.mailings)} mailings${view.all ? "" : ", whole store"}`, how: `A mailing is one household in one campaign, and it counts when at least one coupon was used. ${count(c.users)} of the ${count(c.reached)} households reached used one.` },
      ],
    },
  ];
}

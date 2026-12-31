import type { EdaDoc, EdaSlice } from "@/lib/schemas/export";

export const ALL = "ALL";

/** short department names, the same as in the Power BI report: they stand side by side on a chart */
export const SHORT: Record<string, string> = {
  GROCERY: "Grocery", "DRUG GM": "Home & health", PRODUCE: "Fruit & veg", MEAT: "Fresh meat", "KIOSK-GAS": "Fuel", "MEAT-PCKGD": "Packed meat", DELI: "Deli", PASTRY: "Bakery", NUTRITION: "Health foods", "SEAFOOD-PCKGD": "Seafood",
};

/** Everything the page's charts need for the chosen department, or for the whole store. */
export function viewOf(eda: EdaDoc, key: string) {
  const chosen = eda.departments.find((d) => d.key === key);
  const slice = eda.by_department[key];
  const all = !chosen || !slice;
  const whole: Omit<EdaSlice, "shelf"> = {
    calendar: eda.calendar.sales,
    month: eda.month_days,
    distributions: eda.distributions,
    concentration: eda.concentration,
    groups: eda.groups,
    exposure: eda.exposure,
    kpis: eda.kpis,
    redemption: eda.redemption,
    signals: { training: { ...eda.training, categories: eda.categories.length }, history: eda.history, habit: eda.habit_grid },
  };
  return {
    key: all ? ALL : key,
    all,
    name: all ? "Whole shop" : SHORT[chosen.key] ?? chosen.name,
    /** inside a sentence */
    low: all ? "the whole shop" : (SHORT[chosen.key] ?? chosen.name).toLowerCase(),
    totals: { sales: chosen?.sales ?? eda.totals.sales, baskets: chosen?.baskets ?? eda.totals.baskets, households: chosen?.households ?? eda.totals.households, own: chosen?.own_brand_share ?? eda.totals.own_brand_share },
    weekly: eda.weekly.by_department[all ? ALL : key]!,
    clock: eda.clock.by_department[all ? ALL : key]!,
    pairs: eda.pairs[all ? ALL : key]!,
    shelf: slice?.shelf ?? null,
    ...whole,
    ...slice,
  };
}
export type View = ReturnType<typeof viewOf>;

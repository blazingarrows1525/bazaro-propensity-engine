/** The website must tell the same story as the Power BI report ("Business summary") and the presentation. */
import { describe, expect, it } from "vitest";
import { eda, planner, targetA, targetB } from "@/lib/data";
import { ALL, viewOf } from "./eda-view";
import { chosenForCampaigns, club, coupons, departments, drivers, earned, everyday, fans, goals, habit, joinersFound, models, monthlySales, reached, said, shopNumbers, spenders, tenths, together, visitors, week } from "./story";

const texts = (columns: readonly { text: string }[]) => columns.map((c) => c.text);

const shop = viewOf(eda, ALL);

describe("the shop, as in Power BI", () => {
  it("the five numbers", () => {
    expect(shopNumbers(shop).map((k) => k.value)).toEqual(["$8.1 million", "276,000", "$29", "28%", "+7%"]);
    expect(said(87_123)).toBe("$87,000");
  });
  it("sales by month of the full year, December first", () => {
    expect(texts(monthlySales(eda, shop))).toEqual(["373", "350", "380", "373", "402", "373", "397", "384", "368", "388", "386", "422"]);
    expect(monthlySales(eda, shop).filter((m) => m.main).map((m) => m.name)).toEqual(["Dec"]);
  });
  it("departments, spenders and coupons", () => {
    const d = departments(eda, "sales", ALL);
    expect(Math.round(d.share * 100)).toBe(51);
    expect(d.columns[0]).toMatchObject({ name: "Grocery", text: "$4.1", under: "own brand 27%", main: true });
    expect(d.columns[1]).toMatchObject({ name: "Home & health", under: "own brand 9%" });
    expect(texts(spenders(shop).columns)[0]).toBe("34%");
    expect(spenders(shop).people).toBe(250);
    expect(texts(coupons(eda).columns)).toEqual(["16%", "8%"]);
  });
});

describe("the EDA, for the shop and for every department", () => {
  const views = [ALL, ...eda.filters].map((k) => viewOf(eda, k));
  it.each(views.map((v) => [v.name, v] as const))("%s: every chart has its numbers", (_, view) => {
    // the months of a department add up to what its weeks say, although single days are hidden
    const year = monthlySales(eda, view).reduce((s, m) => s + m.value, 0) * 1000;
    const weeks = view.weekly.sales.slice(41, 93).reduce<number>((s, v) => s + (v ?? 0), 0);
    expect(Math.abs(year / weeks - 1)).toBeLessThan(0.05);
    expect(spenders(view).columns.reduce((s, c) => s + c.value, 0)).toBeCloseTo(1, 2);
    expect(visitors(view).columns.reduce((s, c) => s + c.value, 0)).toBeCloseTo(1, 1);
    expect(week(view, "sales").best).toBeGreaterThan(0);
    const h = habit(eda, view).columns.map((c) => c.value);
    expect(h).toHaveLength(5);
    expect(h[0]).toBeGreaterThan(h[4]!);
    expect(everyday(eda, view).first).toHaveLength(3);
    for (const b of together(view).bars) expect(b.value).toBeGreaterThan(0);
  });
  it("the findings of the whole shop", () => {
    expect(texts(habit(eda, shop).columns)).toEqual(["57%", "42%", "24%", "10%", "2%"]);
    expect(week(shop, "sales").when).toBe("Sunday at 4 pm");
    expect(together(shop).first).toMatchObject({ a: "Pasta & noodles", b: "Pasta sauce" });
    expect(texts(visitors(shop).columns)[0]).toBe("45%");
    expect(chosenForCampaigns(eda).columns.map((c) => c.text)).toEqual(["$778", "$178"]);
    expect(everyday(eda, shop).first).toEqual(["Milk", "Cheese", "Bread"]);
  });
  it("a department with too few offers shows the whole shop, and says so", () => {
    expect(views.filter((v) => !habit(eda, v).own).map((v) => v.key)).toEqual(["DRUG GM", "KIOSK-GAS", "DELI", "PASTRY", "NUTRITION"]);
  });
});

describe("the model and the campaign, as in Power BI", () => {
  it("the ranked list", () => {
    expect(texts(tenths(targetA)).slice(0, 2)).toEqual(["64", "17"]);
    expect(tenths(targetA).reduce((s, c) => s + c.value, 0)).toBeCloseTo(1, 6);
    expect(goals(targetA).map((g) => [g.value, g.met])).toEqual([["8.4 times", true], ["6.4 times", true], ["0.3 points", true]]);
    expect(texts(models(targetA).columns)).toEqual(["10", "63", "64"]);
    expect(Math.round(fans(planner).share * 100)).toBe(89);
    expect(drivers(targetA)).toHaveLength(5);
    expect(drivers(targetA).every((d) => !d.label.includes("_"))).toBe(true);
  });
  it("buyers reached and the example money", () => {
    expect(reached(planner).map((r) => Math.round(r.list * 100))).toEqual([64, 82, 90, 97]);
    expect(earned(planner).best).toBe(20);
    expect(texts(earned(planner).columns)).toEqual(["+$2,400", "+$2,500", "+$2,100", "+$1,000", "−$2,500"]);
  });
  it("the membership test misses its goal, and says so", () => {
    expect(club(targetB).map((c) => c.value)).toEqual(["2,500", "45 of 100", "721", "408"]);
    const f = joinersFound(targetA, targetB);
    expect(texts(f.columns)).toEqual(["10", "22", "30"]);
    expect(f.model).toBeLessThan(f.goal);
  });
});

/** The website must tell the same story as the Power BI report ("Business summary") and the presentation. */
import { describe, expect, it } from "vitest";
import { eda, planner, targetA, targetB } from "@/lib/data";
import { coupons, departments, drivers, earned, fans, goals, habit, joinersFound, monthlySales, reached, said, shopNumbers, spenders, tenths } from "./story";

const texts = (columns: readonly { text: string }[]) => columns.map((c) => c.text);

describe("the shop, as in Power BI", () => {
  it("the five numbers", () => {
    expect(shopNumbers(eda).map((k) => k.value)).toEqual(["$8.1 million", "276,000", "$29", "28%", "+7%"]);
    expect(said(87_123)).toBe("$87,000");
  });
  it("sales by month of the full year, December first", () => {
    expect(texts(monthlySales(eda))).toEqual(["373", "350", "380", "373", "402", "373", "397", "384", "368", "388", "386", "422"]);
    expect(monthlySales(eda).filter((m) => m.main).map((m) => m.name)).toEqual(["Dec"]);
  });
  it("departments, spenders and coupons", () => {
    const d = departments(eda);
    expect(Math.round(d.share * 100)).toBe(51);
    expect(d.columns[0]).toMatchObject({ name: "Grocery", text: "$4.1M", under: "own brand 27%" });
    expect(d.columns[1]).toMatchObject({ name: "Home & health", under: "own brand 9%" });
    expect(texts(spenders(eda).columns)).toEqual(["34%", "50%", "16%"]);
    expect(spenders(eda).people).toBe(250);
    expect(texts(coupons(eda).columns)).toEqual(["16%", "8%"]);
  });
  it("the habit only ever fades", () => {
    const h = habit(eda).map((c) => c.value);
    expect(texts(habit(eda))[0]).toBe("57%");
    expect([...h].sort((a, b) => b - a)).toEqual(h);
  });
});

describe("the model and the campaign, as in Power BI", () => {
  it("the ranked list", () => {
    expect(texts(tenths(targetA)).slice(0, 2)).toEqual(["64", "17"]);
    expect(tenths(targetA).reduce((s, c) => s + c.value, 0)).toBeCloseTo(1, 6);
    expect(goals(targetA).map((g) => [g.value, g.met])).toEqual([["8.4 times", true], ["6.4 times", true], ["0.3 points", true]]);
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
    const f = joinersFound(targetA, targetB);
    expect(texts(f.columns)).toEqual(["10", "22", "30"]);
    expect(f.model).toBeLessThan(f.goal);
  });
});

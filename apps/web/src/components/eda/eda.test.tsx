/** The interactive EDA page: one filter that everything follows, and every chart readable without a mouse or 3D. */
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import raw from "@/data/generated/eda.json";
import type { EdaDoc } from "@/lib/schemas/export";
import DataExplorationView from "@/views/data-exploration";
import { count, pct, usd, usdShort } from "@/components/charts/scale";
import { seasons } from "./seasons";

const eda = raw as unknown as EdaDoc;
let calm = false;
vi.mock("next/navigation", () => ({ usePathname: () => "/app/data-exploration" }));
beforeAll(() => {
  class NoopObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  vi.stubGlobal("ResizeObserver", NoopObserver);
  vi.stubGlobal("IntersectionObserver", NoopObserver);
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: calm, media: query, addEventListener() {}, removeEventListener() {} }));
  HTMLElement.prototype.scrollTo = vi.fn();
});
afterEach(() => {
  cleanup();
  calm = false;
});

const TOPICS = ["week", "years", "shoppers", "value", "baskets", "campaigns", "signals"] as const;
const topic = (id: (typeof TOPICS)[number]) => document.getElementById(id)!;
const title = (id: (typeof TOPICS)[number]) => within(topic(id)).getByRole("heading", { level: 2 }).textContent!;
const chart = (id: (typeof TOPICS)[number]) => topic(id).querySelector<HTMLElement>(':scope > figure [aria-roledescription="chart"]')!;
const choose = (key: string) => fireEvent.change(screen.getByRole("combobox", { name: /Department/ }), { target: { value: key } });
/** opens a fold: jsdom does not do it on a click */
const open = (el: Element) => {
  const d = el as HTMLDetailsElement;
  d.open = true;
  fireEvent(d, new Event("toggle"));
};
const unfold = (id: (typeof TOPICS)[number]) => open(topic(id).querySelector(":scope > details")!);
const numbers = (id: (typeof TOPICS)[number]) => {
  const d = topic(id).querySelector(":scope > figure > details")!;
  open(d);
  return within(d as HTMLElement);
};
const figure = (name: RegExp) => screen.getByRole("heading", { level: 3, name }).closest("figure")!;

describe("the page", () => {
  beforeEach(() => void render(<DataExplorationView />));

  it("answers seven questions, each with a finding, one large chart, its numbers and what it meant for the model", () => {
    for (const id of TOPICS) {
      expect(title(id).length, id).toBeGreaterThan(20);
      expect(topic(id).querySelectorAll(':scope > figure [aria-roledescription="chart"]')).toHaveLength(1);
      expect(topic(id)).toHaveTextContent("For the model:");
      expect(numbers(id).getAllByRole("row").length, id).toBeGreaterThan(3);
    }
  });

  it("folds ten more charts away, each with a finding and all its values in a table", () => {
    const folded = () => [...document.querySelectorAll("figure h3")];
    expect(folded()).toHaveLength(0);
    TOPICS.forEach(unfold);
    const more = folded().map((h) => h.closest("figure")!);
    expect(more.length).toBeGreaterThanOrEqual(12);
    for (const f of more) expect(f.querySelectorAll("tbody tr").length, f.querySelector("h3")!.textContent!).toBeGreaterThan(1);
  });

  it("reads every chart with the arrow keys and says the value aloud, 3D or not", () => {
    TOPICS.forEach(unfold);
    const charts = [...document.querySelectorAll<HTMLElement>('[aria-roledescription="chart"]')];
    expect(charts.length).toBeGreaterThanOrEqual(13);
    for (const c of charts) {
      expect(c).toHaveAttribute("tabindex", "0");
      fireEvent.keyDown(c, { key: "End" });
      const spoken = (c.querySelector('[role="status"]:not(:empty)') ?? c.parentElement!.parentElement!.querySelector('[role="status"]:not(:empty)'));
      expect(spoken, c.getAttribute("aria-label")!).not.toBeNull();
    }
  });

  it("moves through a grid by rows and columns", () => {
    const week = chart("week");
    fireEvent.keyDown(week, { key: "Home" });
    fireEvent.keyDown(week, { key: "ArrowDown" });
    fireEvent.keyDown(week, { key: "ArrowRight" });
    expect(within(week).getByRole("status")).toHaveTextContent(/^Tuesday 1 am: /);
  });
});

describe("the department filter", () => {
  beforeEach(() => void render(<DataExplorationView />));

  it("changes the figures, all seven headlines and every table", () => {
    const facts = document.querySelector<HTMLElement>("[data-figures]")!;
    expect(facts).toHaveTextContent(`Whole store: ${usdShort(eda.totals.sales)} in ${count(eda.totals.baskets)} baskets`);
    const before = TOPICS.map(title);
    const deli = eda.departments.find((d) => d.key === "DELI")!;
    choose("DELI");
    expect(facts).toHaveTextContent(`Deli: ${usdShort(deli.sales)} in ${count(deli.baskets)} baskets from ${count(deli.households)} households. ${pct(deli.own_brand_share, 1)} of it is own brand.`);
    TOPICS.forEach((id, i) => expect(title(id), id).not.toBe(before[i]));
    expect(numbers("week").getByRole("row", { name: /^Sunday/ })).toHaveTextContent(usd(eda.clock.by_department.DELI!.sales[6]![12]!));
    const lift = eda.together.lift[eda.together.departments.indexOf("DELI")]!;
    expect(topic("baskets")).toHaveTextContent(`${Math.max(...lift.map((v) => v ?? 0)).toFixed(1)} times as often as chance`);
    unfold("years");
    expect(within(figure(/Week by week/)).getAllByRole("row", { hidden: true })[50]!).toHaveTextContent(usd(eda.weekly.by_department.DELI!.sales[49]!));
  });

  it("steps from one department to the next, and round to the whole store", () => {
    const select = screen.getByRole<HTMLSelectElement>("combobox", { name: /Department/ });
    fireEvent.click(screen.getByRole("button", { name: "Next department" }));
    expect(select.value).toBe(eda.filters[0]);
    fireEvent.click(screen.getByRole("button", { name: "Previous department" }));
    fireEvent.click(screen.getByRole("button", { name: "Previous department" }));
    expect(select.value).toBe(eda.filters.at(-1));
  });

  it("is also set by choosing a tower of a department, and again takes it back", () => {
    const select = screen.getByRole<HTMLSelectElement>("combobox", { name: /Department/ });
    for (const expected of [eda.filters[0], "ALL"]) {
      fireEvent.keyDown(chart("years"), { key: "Home" });
      fireEvent.keyDown(chart("years"), { key: "Enter" });
      expect(select.value).toBe(expected);
    }
  });

  it("says so where a department has too little of its own", () => {
    choose("KIOSK-GAS");
    expect(topic("signals")).toHaveTextContent("Fuel has no offers in the training data, so this is the whole store.");
    expect(title("baskets")).toBe("Fuel: bought on its own");
    unfold("campaigns");
    expect(topic("campaigns")).toHaveTextContent("Too few coupons for fuel were used to show when.");
    choose("SEAFOOD-PCKGD");
    unfold("years");
    const hidden = eda.weekly.by_department["SEAFOOD-PCKGD"]!.sales.indexOf(null);
    if (hidden >= 0) expect(within(figure(/Week by week/)).getAllByRole("row", { hidden: true })[hidden + 1]!).toHaveTextContent("withheld");
  });

  it("writes a sentence that is true for every department", () => {
    for (const key of eda.filters) {
      choose(key);
      const s = eda.by_department[key]!;
      expect(title("shoppers"), key).toContain(pct(s.groups.by_trips[4]!));
      const [got, not] = [s.exposure.exposed, s.exposure.never];
      expect(got.spend.median >= not.spend.median && got.bought > not.bought, `${key}: campaigns went to those who bought more`).toBe(true);
      expect(document.body.textContent).not.toMatch(/NaN|undefined|Infinity|null/);
    }
  });
});

describe("the twelve numbers", () => {
  const label = (name: string) => within(document.getElementById("numbers")!).getByText(name, { selector: "dt span" }).closest<HTMLElement>("[data-kpi]")!;
  beforeEach(() => void render(<DataExplorationView />));

  it("say the KPIs of the Power BI report simply, with the exact figure under each", () => {
    expect(document.querySelectorAll("#numbers [data-kpi]")).toHaveLength(12);
    for (const [name, value, exact] of [
      ["Sales", "$8.1 million", "$8,057,463 in two years, $4.6 million in the last twelve months"],
      ["Growth", "+7%", "+7.0% on the same weeks a year before"],
      ["Sales a week", "$87,000", "$86,971"],
      ["Average basket", "$29", "$29.14 and 9.4 products"],
      ["Active households", "82 of 100", "2,039 of 2,500. The other 461 have lapsed"],
      ["Trips a week", "1.2", "1.19 per household, usually 3 days apart"],
      ["A typical household", "$2,200", "$2,158 in two years"],
      ["With the shop", "20 months", "20.4 from first to last visit"],
      ["Own-brand share", "28%", "27.8% of sales, 22.5% without fuel"],
      ["Buy own brand", "Almost all", "2,496 of 2,500 households"],
      ["Discounts", "15%", "15.3% of shelf prices, $1,448,522 given away"],
      ["Coupon response", "12 of 100", "889 of 7,208 mailings"],
    ] as const) {
      expect(label(name), name).toHaveTextContent(value);
      expect(label(name), name).toHaveTextContent(exact);
    }
  });

  it("follow the department, and say which one does not", () => {
    choose("MEAT");
    const k = eda.by_department.MEAT!.kpis;
    expect(label("Discounts")).toHaveTextContent(`24%${pct(k.discount_rate, 1)} of shelf prices`);
    expect(label("Households that buy it")).toHaveTextContent("94 of 100");
    expect(label("Coupon response")).toHaveTextContent("889 of 7,208 mailings, whole store");
    expect(within(document.getElementById("numbers")!).getByRole("heading", { level: 2 })).toHaveTextContent("Fresh meat in twelve numbers");
  });

  it("explain how each is counted", () => {
    fireEvent.click(within(label("Growth")).getByRole("button", { name: "Definition of Growth" }));
    expect(screen.getByText(/The climb before that is households joining the data/)).toBeInTheDocument();
  });
});

describe("the coupons that were used", () => {
  beforeEach(() => void render(<DataExplorationView />));
  const coupons = () => document.getElementById("coupons")!;

  it("name the best campaign type, hold it against the others and warn that it proves nothing", () => {
    expect(within(coupons()).getByRole("heading", { level: 2 })).toHaveTextContent("Type A campaigns get the most coupons used: 16 of 100");
    expect(coupons()).toHaveTextContent("The other types get 8 of 100.");
    expect(coupons()).toHaveTextContent("Only a test group can show that.");
    const [a, b] = eda.coupons.types;
    expect(a!.smaller.used! / a!.smaller.mailings, "the page says type A leads among small spenders too").toBeGreaterThan(b!.smaller.used! / b!.smaller.mailings);
  });

  it("withhold both halves where one is too small, and stay the same for every department", () => {
    open(coupons().querySelector("details")!);
    const row = within(coupons()).getByRole("row", { name: /^Type C/ });
    expect(row).toHaveTextContent("7.7% (44 of 574)");
    expect(within(row).getAllByText("withheld")).toHaveLength(2);
    choose("DELI");
    expect(within(coupons()).getByRole("heading", { level: 2 })).toHaveTextContent("16 of 100");
    expect(coupons()).toHaveTextContent("this chart does not follow the department");
  });
});

describe("the findings of the whole store", () => {
  beforeEach(() => void render(<DataExplorationView />));

  it("are the published ones", () => {
    expect(TOPICS.map(title)).toEqual([
      "The store sells most on Sunday at 4 pm",
      "Every department has its season",
      "The fifth who come most often bring in 45% of sales",
      "The biggest tenth of households bring in 34% of sales",
      "Fresh meat and packaged seafood share a basket",
      "Campaigns went to the bigger spenders",
      "Habit decides: from 0.7% to 60%",
    ]);
    expect(topic("years")).toHaveTextContent("packaged seafood 48% in March, fuel 29% in July and health foods 26% in February");
  });

  it("compare each department with its own usual week, after households stopped joining", () => {
    const { rows, starts } = seasons(eda);
    expect(starts).toHaveLength(25);
    for (const r of rows) {
      const known = r.index.slice(4).filter((v) => v !== null);
      const mean = known.reduce((s, v) => s + v, 0) / known.length;
      expect(Math.abs(mean - 1), r.key).toBeLessThan(0.02);
    }
  });

  it("show who got a campaign and who used its coupons", () => {
    fireEvent.click(within(topic("shoppers")).getByRole("radio", { name: "Got a campaign" }));
    expect(topic("shoppers")).toHaveTextContent("97% of frequent shoppers with big baskets got a campaign, and 18% of rare shoppers with small baskets.");
    fireEvent.click(within(topic("shoppers")).getByRole("radio", { name: "Used a coupon" }));
    expect(topic("shoppers")).toHaveTextContent("42% of frequent shoppers with big baskets used at least one coupon, and 1% of rare shoppers with small baskets.");
  });
});

describe("the folded charts", () => {
  beforeEach(() => {
    render(<DataExplorationView />);
    TOPICS.forEach(unfold);
  });

  it("jump to the days that dated the calendar", () => {
    const f = figure(/Two years, day by day/);
    fireEvent.click(within(f).getByRole("button", { name: "a Christmas" }));
    expect(f).toHaveTextContent("Almost no shoppers");
    expect(f).toHaveTextContent(/25 Dec, day 643, Christmas/);
    fireEvent.click(within(f).getByRole("button", { name: "a Thanksgiving" }));
    expect(f).toHaveTextContent(/Thu 23 Nov, day 611, Thanksgiving/);
  });

  it("answer how much the biggest spenders bring in", () => {
    const f = figure(/The top fifth bring in 53% of sales/);
    expect(f).toHaveTextContent("The top 20% of households, 500 of them, bring in 53% of all sales.");
    fireEvent.change(within(f).getByRole("slider"), { target: { value: "10" } });
    expect(f).toHaveTextContent("The top 10% of households, 250 of them, bring in 34% of all sales.");
  });

  it("find a category by name and show its own shoppers", () => {
    const f = figure(/92 categories/);
    fireEvent.change(within(f).getByRole("searchbox"), { target: { value: "egg" } });
    const eggs = within(f).getByRole("button", { name: /^Eggs/ });
    fireEvent.click(eggs);
    expect(eggs).toHaveAttribute("aria-pressed", "true");
    const data = eda.categories.find((c) => c.name === "Eggs")!;
    expect(f).toHaveTextContent(`Eggs: ${pct(data.rate, 1)} of ${count(data.n)} offers`);
    fireEvent.change(within(f).getByRole("searchbox"), { target: { value: "zzz" } });
    expect(f).toHaveTextContent("No category has “zzz” in its name");
    choose("DELI");
    expect(within(figure(/3 categories of deli/)).getAllByRole("listitem").length).toBeGreaterThanOrEqual(3);
  });

  it("order the departments by the measure asked for", () => {
    const f = figure(/Own brand and discounts depend on the department/);
    const first = () => [...f.querySelectorAll<HTMLElement>(".ranked > li")].find((li) => li.style.getPropertyValue("--place") === "0")!.textContent;
    expect(first()).toMatch(/^Fuel/);
    fireEvent.click(within(f).getByRole("radio", { name: "Discounts" }));
    expect(first()).toMatch(/^Packaged seafood.*25\.6%/);
    fireEvent.click(within(f).getByRole("radio", { name: "Sales" }));
    expect(first()).toMatch(/^Grocery/);
  });

  it("isolate one campaign type, and count the coupons of the chosen department", () => {
    const f = figure(/Thirty campaigns/);
    const a = within(f).getByRole("button", { name: /Type A, 5/ });
    fireEvent.click(a);
    expect(a).toHaveAttribute("aria-pressed", "true");
    expect(f.querySelectorAll('svg rect[opacity="0.22"]')).toHaveLength(25);
    choose("GROCERY");
    expect(within(figure(/Thirty campaigns/)).getByRole("columnheader", { name: "Used a coupon for grocery", hidden: true })).toBeInTheDocument();
  });
});

describe("for someone who wants less motion", () => {
  it("starts with the flat grids, and offers 3D", () => {
    calm = true;
    render(<DataExplorationView />);
    expect(document.querySelectorAll("[data-towers]")).toHaveLength(0);
    expect(document.querySelectorAll("[data-cell]").length).toBeGreaterThan(500);
    fireEvent.click(within(topic("week")).getByRole("button", { name: "See it in 3D" }));
    expect(document.querySelectorAll("[data-towers]")).toHaveLength(1);
  });
});

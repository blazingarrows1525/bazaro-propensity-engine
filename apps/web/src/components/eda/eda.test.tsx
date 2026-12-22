/** The interactive EDA page: what its filters, sliders and keys do, and that every chart can be read without a mouse. */
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import eda from "@/data/generated/eda.json";
import DataExplorationView from "@/views/data-exploration";
import { count, pct, usd, usdShort } from "@/components/charts/scale";

vi.mock("next/navigation", () => ({ usePathname: () => "/app/data-exploration" }));
beforeAll(() => {
  class NoopObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  vi.stubGlobal("ResizeObserver", NoopObserver);
  vi.stubGlobal("IntersectionObserver", NoopObserver);
  // reduced motion: charts show their new values at once
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: true, media: query, addEventListener() {}, removeEventListener() {} }));
  HTMLElement.prototype.scrollTo = vi.fn();
});
afterEach(cleanup);
beforeEach(() => {
  render(<DataExplorationView />);
});

const figure = (name: RegExp) => screen.getByRole("heading", { level: 3, name }).closest("figure")!;
const chart = (name: RegExp) => screen.getByRole("group", { name });

describe("every chart", () => {
  it("has a title, a finding, and all its values in a table", () => {
    const figures = [...document.querySelectorAll("figure")];
    expect(figures).toHaveLength(13);
    for (const f of figures) {
      expect(within(f).getByRole("heading", { level: 3 })).toBeInTheDocument();
      expect(within(f).getByText("What it means:")).toBeInTheDocument();
      expect(f.querySelectorAll("tbody tr").length, f.querySelector("h3")!.textContent!).toBeGreaterThan(1);
    }
  });

  it("can be read with the arrow keys, and says the value aloud", () => {
    const charts = screen.getAllByRole("group").filter((g) => g.getAttribute("aria-roledescription") === "chart");
    expect(charts.length).toBeGreaterThanOrEqual(9);
    for (const c of charts) {
      expect(c).toHaveAttribute("tabindex", "0");
      fireEvent.keyDown(c, { key: "End" });
      const spoken = c.parentElement!.parentElement!.querySelector('[role="status"]:not(:empty)');
      expect(spoken, c.getAttribute("aria-label")!).not.toBeNull();
    }
  });
});

describe("the department filter", () => {
  it("changes the figures, the trend and the clock together", () => {
    const deli = eda.departments.find((d) => d.key === "DELI")!;
    expect(screen.getByText(usdShort(eda.totals.sales), { selector: "dd" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("radio", { name: /Deli/ }));
    for (const v of [usdShort(deli.sales), count(deli.baskets), count(deli.households), pct(deli.own_brand_share, 1)]) expect(screen.getByText(v, { selector: "dd" })).toBeInTheDocument();
    expect(figure(/Week by week: deli/)).toBeInTheDocument();
    expect(figure(/When they shop: deli/)).toBeInTheDocument();
    const week50 = within(figure(/Week by week/)).getAllByRole("row", { hidden: true })[50]!;
    expect(week50).toHaveTextContent(usd(eda.weekly.by_department.DELI.sales[49]!));
  });

  it("never shows a value that rests on too few households", () => {
    // fuel opened later: its first weeks are withheld in the data
    const hidden = Object.entries(eda.weekly.by_department).find(([, s]) => s.sales.includes(null as never));
    if (!hidden) return;
    const name = eda.departments.find((d) => d.key === hidden[0])!.name;
    fireEvent.click(screen.getByRole("radio", { name: new RegExp(name.replace(/[&]/g, ".")) }));
    const at = hidden[1].sales.indexOf(null as never);
    expect(within(figure(/Week by week/)).getAllByRole("row", { hidden: true })[at + 1]!).toHaveTextContent("withheld");
  });
});

describe("the clock", () => {
  it("offers the same grid flat, and one day at a time", () => {
    const f = figure(/When they shop/);
    fireEvent.click(within(f).getByRole("radio", { name: "Flat heatmap" }));
    const grid = chart(/by weekday and hour\. The highest is Sunday 4 pm/);
    fireEvent.keyDown(grid, { key: "Home" });
    expect(grid.parentElement!.parentElement!).toHaveTextContent("Monday midnight");
    fireEvent.keyDown(chart(/by weekday\. Choosing a day/), { key: "End" });
    fireEvent.keyDown(chart(/by weekday\. Choosing a day/), { key: "Enter" });
    expect(screen.getByRole("heading", { level: 4, name: "Sunday, hour by hour" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Every day" }));
    expect(screen.getByRole("heading", { level: 4, name: "An average day, hour by hour" })).toBeInTheDocument();
  });
});

describe("the other controls", () => {
  it("jump to the days that dated the calendar", () => {
    const f = figure(/Two years, day by day/);
    fireEvent.click(within(f).getByRole("button", { name: "a Christmas" }));
    expect(f).toHaveTextContent("Almost no shoppers");
    expect(f).toHaveTextContent(/25 Dec, day 643, Christmas/);
    fireEvent.click(within(f).getByRole("button", { name: "a Thanksgiving" }));
    expect(f).toHaveTextContent(/Thu 23 Nov, day 611, Thanksgiving/);
  });

  it("answer how much the biggest spenders bring in", () => {
    const f = figure(/A fifth of households/);
    expect(f).toHaveTextContent("The top 20% of households, 500 of them, bring in 53% of all sales.");
    fireEvent.change(within(f).getByRole("slider"), { target: { value: "10" } });
    expect(f).toHaveTextContent("The top 10% of households, 250 of them, bring in 34% of all sales.");
  });

  it("find a category by name and show its own shoppers", () => {
    const f = figure(/92 categories/);
    expect(within(f).getAllByRole("listitem").length).toBeGreaterThan(92);
    fireEvent.change(within(f).getByRole("searchbox"), { target: { value: "egg" } });
    const eggs = within(f).getByRole("button", { name: /^Eggs/ });
    fireEvent.click(eggs);
    expect(eggs).toHaveAttribute("aria-pressed", "true");
    const data = eda.categories.find((c) => c.name === "Eggs")!;
    expect(f).toHaveTextContent(`Eggs: ${pct(data.rate, 1)} of ${count(data.n)} offers`);
    fireEvent.change(within(f).getByRole("searchbox"), { target: { value: "zzz" } });
    expect(f).toHaveTextContent("No category has “zzz” in its name");
  });

  it("put any habit and category into a sentence", () => {
    const f = figure(/Habit first/);
    expect(f).toHaveTextContent("59.6% of the time: 6.6 times the average");
    fireEvent.click(within(f).getByRole("button", { name: /^Never, own brand under 10%/ }));
    expect(f).toHaveTextContent("0.7% of the time: 0.1 times the average, over 22,044 offers");
  });

  it("order the departments by the measure asked for", () => {
    const f = figure(/Own brand depends on the department/);
    const first = () => [...f.querySelectorAll<HTMLElement>(".ranked > li")].find((li) => li.style.getPropertyValue("--place") === "0")!.textContent;
    expect(first()).toMatch(/^Fuel/);
    fireEvent.click(within(f).getByRole("radio", { name: "Sales" }));
    expect(first()).toMatch(/^Grocery/);
  });

  it("isolate one campaign type", () => {
    const f = figure(/Thirty campaigns/);
    const a = within(f).getByRole("button", { name: /Type A, 5/ });
    fireEvent.click(a);
    expect(a).toHaveAttribute("aria-pressed", "true");
    expect(f.querySelectorAll('svg rect[opacity="0.22"]')).toHaveLength(25);
  });
});

import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { planner } from "@/lib/data";
import { Planner } from "./planner";

afterEach(cleanup);

beforeAll(() => {
  class NoopObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  vi.stubGlobal("ResizeObserver", NoopObserver);
  vi.stubGlobal("IntersectionObserver", NoopObserver);
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: false, media: query, addEventListener() {}, removeEventListener() {} }));
});

const curve = Array.from({ length: 100 }, (_, i) => ({
  share_pct: i + 1,
  offers: (i + 1) * 100,
  expected_purchases: (i + 1) * 10,
  share_of_purchases: (i + 1) / 100,
  hit_rate: 0.1,
  random_purchases: (i + 1) * 5,
  lift_vs_random: 2,
}));
const totals = { offers: 10000, purchases: 1000, base_rate: 0.05 };
const category = (key: string, display: string, bought: number[]) => {
  const purchases = bought.reduce((s, k) => s + k, 0);
  return { key, display, offers: 1000, households: 900, purchases, base_rate: purchases / 1000, top_decile_lift: (bought[0]! * 10) / purchases, tenths: bought.map((k) => [100, k] as [number, number]) };
};
const offers = {
  min_purchases: 100,
  left_out: { categories: 3, offers: 8000, purchases: 90 },
  categories: [category("MILK", "Milk", [100, 100, 95, 90, 85, 80, 70, 60, 40, 30]), category("BEEF", "Beef", [60, 20, 10, 5, 3, 2, 0, 0, 0, 0])],
};

/** what the reader's list achieves: its share of the purchases, and from how many offers */
const result = () => document.querySelector<HTMLElement>("[data-reach]")!;
const reached = () => result().querySelector("[data-metric-value]")!;
/** opens a fold: jsdom does not do it on a click */
const unfold = (label: string) => {
  const d = screen.getByText(label).closest("details")!;
  d.open = true;
  fireEvent(d, new Event("toggle"));
};

describe("planner feedback", () => {
  it("does not flash on first render", () => {
    render(<Planner curve={curve} totals={totals} offers={offers} />);
    expect(result().querySelector(".value-flash")).toBeNull();
  });

  it("flashes the outputs once when the applied share changes, and not for an invalid draft", () => {
    render(<Planner curve={curve} totals={totals} offers={offers} />);
    const field = screen.getByRole("spinbutton");
    fireEvent.change(field, { target: { value: "25" } });
    const flashed = result().querySelector(".value-flash");
    expect(flashed).not.toBeNull();
    expect(flashed).toHaveTextContent("25.0%");
    expect(result()).toHaveTextContent("250 of 1,000 purchases, from 2,500 offers");
    fireEvent.change(field, { target: { value: "0" } }); // invalid: the applied share stays 25
    expect(result().querySelector(".value-flash")).toBe(flashed);
  });
});

describe("one list for each offer", () => {
  it("starts with all offers together; choosing one plans its own households", () => {
    render(<Planner curve={curve} totals={totals} offers={offers} />);
    expect(result()).toHaveTextContent("from 1,000 offers"); // the top 10% of 10,000
    fireEvent.change(screen.getByLabelText("Which offer?"), { target: { value: "BEEF" } });
    expect(result()).toHaveTextContent("60 of 100 purchases, from 100 offers"); // the top 10% of beef's own 1,000
    expect(reached()).toHaveTextContent("60.0%");
    unfold("See it as a curve");
    expect(screen.getByRole("heading", { name: "Purchases reached as the list gets longer: beef" })).toBeInTheDocument();
    expect(screen.getByText(/1,000 test offers to 900 households; 10\.0% ended in an own-brand purchase/)).toBeInTheDocument();
  });

  it("gives every offer its own length, and a press on a row plans that offer with it", () => {
    render(<Planner curve={curve} totals={totals} offers={offers} />);
    const figure = screen.getByRole("heading", { name: "The best list for each offer" }).closest("figure")!;
    fireEvent.click(within(figure).getByRole("button", { name: "Flat view" })); // the towers as a list of keys
    const [milk, beef] = within(figure).getAllByRole("button");
    expect(milk).toHaveTextContent(/^Milkeveryone\$325$/); // 750 purchases: half a dollar each, less 1,000 offers at 5 cents
    expect(beef).toHaveTextContent(/^Beeftop 20%\$30$/); // the third tenth earns exactly what it costs
    fireEvent.click(beef!);
    expect(beef).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByLabelText("Which offer?")).toHaveValue("BEEF");
    expect(screen.getByRole("spinbutton")).toHaveValue(20);
    expect(within(figure).getByRole("link", { name: "See beef in the planner" })).toHaveAttribute("href", "#scenario");
  });

  it("shows a difference that is the difference of the two amounts beside it", () => {
    const dollars = (label: RegExp) => Number(screen.getByText(label).closest("div")!.querySelector("dd")!.textContent!.replace("−", "-").replace(/[$,]/g, ""));
    render(<Planner curve={planner.curve} totals={planner.totals} offers={planner.offers} />);
    fireEvent.change(screen.getByLabelText("Which offer?"), { target: { value: "BEEF" } });
    for (const share of ["10", "30", "36", "44"]) {
      fireEvent.change(screen.getByRole("spinbutton"), { target: { value: share } });
      expect(dollars(/^the difference$/), `top ${share}%`).toBe(dollars(/^your list/) - dollars(/^a blanket campaign$/));
    }
  });

  it("calls the money an estimate wherever it appears", () => {
    render(<Planner curve={curve} totals={totals} offers={offers} />);
    expect(screen.getByRole("heading", { name: "The best list for each offer" }).closest("figure")!).toHaveTextContent(/Scenario-estimated under the same four values/);
  });
});

describe("the towers", () => {
  it("end the list at the tenth that was chosen, by keyboard too", () => {
    render(<Planner curve={curve} totals={totals} offers={offers} />);
    const chart = document.querySelector<HTMLElement>("#scenario [aria-roledescription=chart]")!;
    fireEvent.focus(chart);
    fireEvent.keyDown(chart, { key: "End" });
    fireEvent.keyDown(chart, { key: "Enter" });
    expect(screen.getByRole("spinbutton")).toHaveValue(100);
    fireEvent.keyDown(chart, { key: "Home" });
    fireEvent.keyDown(chart, { key: "Enter" });
    expect(screen.getByRole("spinbutton")).toHaveValue(10);
  });
});

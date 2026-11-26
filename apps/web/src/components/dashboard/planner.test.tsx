import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { Planner } from "./planner";

afterEach(cleanup);

beforeAll(() => {
  // Radix Slider and Recharts measure their containers; jsdom has no ResizeObserver
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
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

const offersValue = () => screen.getByText("Offers selected").closest("div")!.querySelector("[data-metric-value]")!;

describe("planner feedback", () => {
  it("does not flash on first render", () => {
    render(<Planner curve={curve} totals={totals} />);
    expect(offersValue().querySelector(".value-flash")).toBeNull();
  });

  it("flashes the outputs once when the applied share changes, and not for an invalid draft", () => {
    render(<Planner curve={curve} totals={totals} />);
    const field = screen.getByRole("spinbutton");
    fireEvent.change(field, { target: { value: "25" } });
    const flashed = offersValue().querySelector(".value-flash");
    expect(flashed).not.toBeNull();
    expect(flashed).toHaveTextContent("2,500");
    fireEvent.change(field, { target: { value: "0" } }); // invalid: the applied share stays 25
    expect(offersValue().querySelector(".value-flash")).toBe(flashed);
  });
});

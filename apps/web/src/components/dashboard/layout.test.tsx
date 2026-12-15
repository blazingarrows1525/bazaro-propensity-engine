import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Metric, MetricGrid } from "./layout";

afterEach(cleanup);

describe("KPI tiles", () => {
  it("keeps the definition button in the same run as its label, so a wrapped label keeps it beside its last word", () => {
    render(<Metric label="PR-AUC ÷ base rate" value="8.40×" definition="Area under the precision–recall curve." />);
    const button = screen.getByRole("button", { name: "Definition of PR-AUC ÷ base rate" });
    const run = button.closest("[data-metric-label]");
    expect(run).not.toBeNull();
    expect(run).toHaveTextContent("PR-AUC ÷ base rate");
  });

  it("a two-column grid never makes more than two columns, and one only when a tile would be too narrow", () => {
    const { container } = render(
      <MetricGrid cols={2}>
        <span />
      </MetricGrid>,
    );
    expect(container.firstElementChild).toHaveClass("grid-cols-[repeat(auto-fit,minmax(min(100%,max(7.5rem,calc(50%-1.5rem))),1fr))]");
  });
});

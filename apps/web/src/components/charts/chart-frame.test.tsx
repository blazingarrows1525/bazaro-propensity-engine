import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { ChartFrame } from "./chart-frame";

afterEach(cleanup);

describe("chart data-table disclosure", () => {
  it("shows a turning chevron and says Hide when open", () => {
    const { container } = render(
      <ChartFrame title="Lift" description="d" provenance="real" source="s" summary="sum" table={<table />}>
        <div />
      </ChartFrame>,
    );
    const summary = container.querySelector("summary")!;
    expect(summary.querySelector('svg[class~="group-open:rotate-180"]')).not.toBeNull();
    expect(screen.getByText("View data table")).toHaveClass("group-open:hidden");
    expect(screen.getByText("Hide data table")).toHaveClass("hidden");
    expect(summary.className).toContain("active:bg-border-subtle");
  });
});

import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Chapter } from "./chapter";
import { ObservatoryProvider } from "./observatory/observatory-context";

afterEach(cleanup);

function renderEstimate() {
  return render(
    <ObservatoryProvider initialWide={false}>
      <Chapter index={3} id="estimate" n="04" eyebrow="Calibrated scores" title="Two targets, two scores, kept apart.">
        <p>chapter body</p>
      </Chapter>
    </ObservatoryProvider>,
  );
}

describe("Chapter", () => {
  it("is a region named by its heading", () => {
    renderEstimate();
    expect(screen.getByRole("region", { name: "Two targets, two scores, kept apart." })).toBeInTheDocument();
  });

  it("has a focusable heading marked for the stop buttons", () => {
    renderEstimate();
    const h = screen.getByRole("heading", { level: 2, name: "Two targets, two scores, kept apart." });
    expect(h).toHaveAttribute("tabindex", "-1");
    expect(h).toHaveAttribute("data-chapter-heading");
    expect(h).toHaveAttribute("id", "estimate-title");
  });

  it("carries its id, its chapter index and the chapter eyebrow", () => {
    const { container } = renderEstimate();
    const section = container.querySelector("section")!;
    expect(section).toHaveAttribute("id", "estimate");
    expect(section).toHaveAttribute("data-chapter", "3");
    expect(screen.getByText("Chapter 4 of 5 · Estimate")).toBeInTheDocument();
    expect(screen.getByText("chapter body")).toBeInTheDocument();
  });
});

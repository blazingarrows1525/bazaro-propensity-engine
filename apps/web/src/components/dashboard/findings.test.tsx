/** What the pages are built from: a finding with its folds, and goals as bars. */
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { ValueTowers } from "@/components/charts/value-towers";
import { Finding, Fold } from "./finding";
import { Goals } from "./goals";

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
afterEach(cleanup);

const toggle = (d: HTMLDetailsElement) => {
  d.open = !d.open;
  fireEvent(d, new Event("toggle"));
};

describe("a finding", () => {
  it("names its section with the finding itself, and makes folded charts only when they are opened", () => {
    render(
      <Finding id="x" title="Milk sells most" text="text" table={<p>all values</p>} more={<p>a second chart</p>} moreLabel="More about milk">
        <p>the chart</p>
      </Finding>,
    );
    expect(screen.getByRole("region", { name: "Milk sells most" })).toHaveAttribute("id", "x");
    expect(screen.getByText("the chart")).toBeInTheDocument();
    expect(screen.queryByText("a second chart")).toBeNull();
    toggle(screen.getByText("More about milk").closest("details")!);
    expect(screen.getByText("a second chart")).toBeInTheDocument();
    toggle(screen.getByText("The numbers").closest("details")!);
    expect(screen.getByText("all values")).toBeInTheDocument();
  });

  it("keeps rules and caveats in the page from the start, for a reader without JavaScript", () => {
    render(<Fold label="The exact rules" always>every rule</Fold>);
    expect(screen.getByText("every rule")).toBeInTheDocument();
  });
});

describe("goals as bars", () => {
  const goal = (value: number, met: boolean) => ({ label: "Lift", definition: "what it is", value: `${value}×`, share: value / 10, goal: { share: 0.3, text: "≥ 3×", met } });

  it("say in words whether the goal of the brief is met, never by colour alone", () => {
    render(<Goals tone="a" goals={[goal(6.4, true), { ...goal(2, false), label: "PR-AUC" }]} />);
    expect(screen.getByText("goal ≥ 3×, met")).toBeInTheDocument();
    expect(screen.getByText("goal ≥ 3×, missed")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Definition of Lift" })).toBeInTheDocument();
  });

  it("end where the bar ends, and are hatched for simulated data only", () => {
    const bar = (c: HTMLElement) => c.querySelector<HTMLElement>("[data-goal] [style*=width]")!;
    const real = bar(render(<Goals tone="a" goals={[goal(25, true)]} />).container);
    expect(real.style.width).toBe("100%");
    expect(real).not.toHaveClass("hatched");
    cleanup();
    expect(bar(render(<Goals tone="b" goals={[goal(2, false)]} />).container)).toHaveClass("hatched");
  });
});

describe("towers on a page drawn by the server", () => {
  const chart = (striped: boolean) => (
    <ValueTowers striped={striped} label="Share by quarter" rows={["By spend"]} cols={["first", "second", "third"]} values={[[0.2, null, 0.7]]} unit="pct0" notes={[["joined", "joined", "joined"]]} />
  );

  it("read their values aloud, and say what was not measured", () => {
    render(chart(false));
    const el = screen.getByRole("group", { name: /Share by quarter/ });
    fireEvent.focus(el);
    fireEvent.keyDown(el, { key: "Home" });
    const said = () => screen.getByRole("status").textContent;
    expect(said()).toMatch(/joined: 20%/);
    fireEvent.keyDown(el, { key: "ArrowRight" });
    expect(said()).toMatch(/not measured/);
  });

  it("carry a dashed edge in the flat view when the data is simulated", () => {
    for (const striped of [false, true]) {
      const { container } = render(chart(striped));
      fireEvent.click(screen.getByRole("button", { name: "Flat view" }));
      const cells = [...container.querySelectorAll<HTMLElement>("[data-cell]")];
      expect(cells.map((c) => c.textContent)).toEqual(["20%", "", "70%"]);
      expect(cells.every((c) => c.style.outline.includes("dashed") === striped)).toBe(true);
      cleanup();
    }
  });
});

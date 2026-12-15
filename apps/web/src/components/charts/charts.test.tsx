import { act, cleanup, render, screen } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ChartSlot } from "./chart-slot";
import { ChartKey } from "./charts";

/** An observer the test drives: call `enter()` to bring the box near the viewport. */
let enter: () => void;
beforeEach(() => {
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(cb: (e: { isIntersecting: boolean }[]) => void) {
        enter = () => cb([{ isIntersecting: true }]);
      }
      observe() {}
      disconnect() {}
    },
  );
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("ChartSlot", () => {
  it("reserves the height and draws the chart only when it comes near the viewport", () => {
    const { container } = render(
      <ChartSlot height={260}>
        <p>the chart</p>
      </ChartSlot>,
    );
    expect(container.firstElementChild).toHaveStyle({ height: "260px" });
    expect(screen.queryByText("the chart")).toBeNull();
    expect(container.querySelector("[data-chart-ghost]")).not.toBeNull();
    act(() => enter());
    expect(screen.getByText("the chart")).toBeInTheDocument();
    expect(container.querySelector("[data-chart-ghost]")).toBeNull();
  });

  it("a chart that fails to load says so in its own box, and the page stays", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const Broken = () => {
      throw new Error("Loading chunk failed");
    };
    render(
      <>
        <ChartSlot height={260}>
          <Broken />
        </ChartSlot>
        <p>the rest of the page</p>
      </>,
    );
    act(() => enter());
    expect(screen.getByText(/could not be loaded/)).toBeInTheDocument();
    expect(screen.getByText("the rest of the page")).toBeInTheDocument();
  });
});

describe("ChartKey", () => {
  it("names each line in words, says which is dotted, and never dashes one (dashed means simulated)", () => {
    const { container } = render(
      <ChartKey series={[{ name: "Calibrated LightGBM", tone: "a" }, { name: "Random targeting", tone: "baseline", dotted: true }]} reference={{ y: 1, label: "target 3×" }} />,
    );
    const items = [...container.querySelectorAll("li")].map((l) => l.textContent);
    expect(items).toEqual(["Calibrated LightGBM", "Random targeting (dotted)", "target 3×"]);
    for (const l of container.querySelectorAll("line")) {
      const [on] = (l.getAttribute("stroke-dasharray") ?? "0 0").split(" ").map(Number);
      expect(on!).toBeLessThan(1); // a dot, not a dash
    }
  });
});

describe("F-03: the chart library stays out of a page's first load", () => {
  it("only plots.tsx imports Recharts, and charts.tsx reaches it through a dynamic import", () => {
    const read = (f: string) => readFileSync(`src/components/charts/${f}`, "utf8");
    for (const f of ["charts.tsx", "chart-slot.tsx", "chart-format.ts", "bar-list.tsx", "chart-frame.tsx"]) expect(read(f), f).not.toMatch(/from "recharts"/);
    expect(read("plots.tsx")).toMatch(/from "recharts"/);
    expect(read("charts.tsx")).not.toMatch(/^import \{[^}]*\} from "\.\/plots"/m); // a value import would pull it in
    expect(read("charts.tsx").match(/import\("\.\/plots"\)/g)).toHaveLength(2);
  });
});

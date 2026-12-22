import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ChartKey, ColumnChart, LineChart } from "./charts";

afterEach(cleanup);

const lift = <ColumnChart data={[{ x: "1", y: 6.43 }, { x: "2", y: 1.73 }]} xLabel="Score decile (1 = highest)" yLabel="Lift" yFormat="ratio" tone="a" reference={{ y: 1, label: "random = 1×" }} />;
const capture = (onPick?: (x: number) => void) => (
  <LineChart
    series={[
      { name: "Model", tone: "a", points: [{ x: 0, y: 0 }, { x: 10, y: 0.643 }, { x: 100, y: 1 }] },
      { name: "Random targeting", tone: "baseline", dotted: true, marker: "none", points: [{ x: 0, y: 0 }, { x: 100, y: 1 }] },
    ]}
    xLabel="Top share"
    yLabel="Share of purchases"
    xFormat="count"
    yFormat="pct"
    xDomain={[0, 100]}
    yDomain={[0, 1]}
    {...(onPick ? { onPick } : {})}
  />
);

describe("the charts of the model pages", () => {
  it("are drawn on the server, so they are there without JavaScript", () => {
    expect(renderToString(lift)).toContain("6.43×");
    expect(renderToString(capture())).toMatch(/<path d="M0\.0 [\d.]+L[\d. L]+"/);
  });

  it("read every value with the arrow keys, and say it aloud", () => {
    render(lift);
    const chart = screen.getByRole("group", { name: /Lift by Score decile/ });
    fireEvent.keyDown(chart, { key: "ArrowRight" });
    expect(screen.getByRole("status")).toHaveTextContent("Score decile 1: 6.43×");
    fireEvent.keyDown(chart, { key: "End" });
    expect(screen.getByRole("status")).toHaveTextContent("Score decile 2: 1.73×");
  });

  it("stop where a line has a point, and name each line there", () => {
    render(capture());
    const chart = screen.getByRole("group", { name: /Share of purchases/ });
    for (const [key, said] of [["Home", /Model, at 0: 0\.0%, Random targeting: 0\.0%/], ["ArrowRight", /^Model, at 10: 64\.3%$/], ["End", /Model, at 100: 100\.0%/]] as const) {
      fireEvent.keyDown(chart, { key });
      expect(screen.getByRole("status").textContent).toMatch(said);
    }
  });

  it("hand back the value of x that was chosen", () => {
    const pick = vi.fn();
    render(capture(pick));
    const chart = screen.getByRole("group", { name: /Share of purchases/ });
    fireEvent.keyDown(chart, { key: "ArrowRight" });
    fireEvent.keyDown(chart, { key: "ArrowRight" });
    fireEvent.keyDown(chart, { key: "Enter" });
    expect(pick).toHaveBeenCalledWith(10);
  });

  it("draw simulated values hatched or dashed, and real ones never", () => {
    const real = render(<>{lift}{capture()}</>).container;
    expect(real.querySelector("pattern")).toBeNull();
    for (const p of real.querySelectorAll("[stroke-dasharray]")) expect(Number(p.getAttribute("stroke-dasharray")!.split(" ")[0])).toBeLessThan(1); // dots, not dashes
    cleanup();
    const simulated = render(
      <>
        <ColumnChart data={[{ x: "1", y: 1 }]} xLabel="Day" yLabel="Rate" yFormat="pct" tone="b" />
        <LineChart series={[{ name: "Signups (SYNTHETIC)", tone: "b", points: [{ x: 0, y: 0.1 }, { x: 1, y: 0.2 }] }]} xLabel="Day" yLabel="Rate" xFormat="count" yFormat="pct" />
      </>,
    ).container;
    expect(simulated.querySelector('path[fill="url(#simulated)"]')).not.toBeNull();
    expect(simulated.querySelector('path[stroke-dasharray="10 6"]')).not.toBeNull();
  });
});

describe("on a touch screen", () => {
  const touch = { pointerType: "touch", clientX: 20, clientY: 20 };
  const bubble = () => document.querySelector(".bubble");
  const open = () => {
    render(<>{lift}<p>elsewhere</p></>);
    const chart = screen.getByRole("group", { name: /Lift by Score decile/ });
    fireEvent.pointerDown(chart, touch);
    expect(bubble()).toHaveTextContent("6.43×");
    return chart;
  };

  it("a second tap on the same bar closes its value again, also when the finger moves a little", () => {
    const chart = open();
    fireEvent.pointerDown(chart, touch);
    fireEvent.pointerMove(chart, touch);
    expect(bubble()).toBeNull();
  });

  it("so do a tap elsewhere, a scroll of the page and Escape", () => {
    open();
    fireEvent.pointerDown(screen.getByText("elsewhere"), touch);
    expect(bubble()).toBeNull();
    cleanup();
    open();
    fireEvent.scroll(window);
    expect(bubble()).toBeNull();
    cleanup();
    fireEvent.keyDown(open(), { key: "Escape" });
    expect(bubble()).toBeNull();
  });

  it("lifting the finger does not", () => {
    fireEvent.pointerLeave(open(), touch);
    expect(bubble()).not.toBeNull();
  });
});

describe("ChartKey", () => {
  it("names each line in words, says which is dotted, and never dashes a real one", () => {
    const { container } = render(<ChartKey series={[{ name: "Calibrated LightGBM", tone: "a" }, { name: "Random targeting", tone: "baseline", dotted: true }]} reference={{ y: 1, label: "target 3×" }} />);
    const items = [...container.querySelectorAll("li")].map((l) => l.textContent);
    expect(items).toEqual(["Calibrated LightGBM", "Random targeting (dotted)", "target 3×"]);
    for (const l of container.querySelectorAll("line")) {
      const [on] = (l.getAttribute("stroke-dasharray") ?? "0 0").split(" ").map(Number);
      expect(on!).toBeLessThan(1); // a dot, not a dash
    }
  });
});

describe("one chart kit", () => {
  it("no charting library is installed", () => {
    const { dependencies } = JSON.parse(readFileSync("package.json", "utf8")) as { dependencies: Record<string, string> };
    expect(Object.keys(dependencies).filter((d) => /recharts|d3|chart|plotly|echarts/.test(d))).toEqual([]);
  });
});

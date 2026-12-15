import { cleanup, render } from "@testing-library/react";
import { afterAll, describe, expect, it } from "vitest";
import { HeroFallback, VIGNETTE_BOX } from "./hero-fallback";
import { STOPS } from "./observatory/stops";

describe("static observatory fallback", () => {
  afterAll(cleanup);
  const { container } = render(<HeroFallback />);
  const svg = container.querySelector("svg")!;
  const all = [...svg.querySelectorAll("*")];

  it("is decorative", () => {
    expect(svg.getAttribute("aria-hidden")).toBe("true");
  });

  it("draws Target A solid and blue, exactly once", () => {
    const a = all.filter((el) => el.getAttribute("stroke") === "#2a6f97" && !el.hasAttribute("stroke-dasharray") && el.getAttribute("data-part") === "scale-a");
    expect(a).toHaveLength(1);
  });

  it("draws Target B dashed and plum", () => {
    const b = all.filter((el) => el.getAttribute("stroke") === "#7a4f8c" && el.hasAttribute("stroke-dasharray"));
    expect(b.length).toBeGreaterThanOrEqual(1);
  });

  it("uses gold only for the cut-off", () => {
    const gold = all.filter((el) => el.getAttribute("stroke") === "#c08a2a" || el.getAttribute("fill") === "#c08a2a");
    expect(gold).toHaveLength(1);
    expect(gold[0]!.getAttribute("data-part")).toBe("cut-off");
  });

  it("numbers the five stops and shows no other numbers", () => {
    const texts = [...svg.querySelectorAll("text")].map((t) => t.textContent);
    expect(texts).toEqual(["1", "2", "3", "4", "5"]);
  });

  it("gives Target A 30 ticks and Target B 90, the two outcome windows", () => {
    const count = (stroke: string) => all.filter((el) => el.getAttribute("stroke") === stroke).map((el) => (el.getAttribute("d")?.match(/M/g) ?? []).length);
    expect(count("#2a6f97")).toContain(30);
    expect(count("#7a4f8c")).toContain(90);
  });
});

describe("the opened drawing", () => {
  const read = (open: boolean) => {
    const { container, unmount } = render(<HeroFallback open={open} />);
    const svg = container.querySelector("svg")!;
    const d = (part: string) => svg.querySelector(`[data-part="${part}"]`)!.getAttribute("d")!;
    const ends = (part: string) => d(part).match(/-?[\d.]+/g)!.map(Number);
    const out = { a: ends("scale-a"), b: ends("scale-b"), cut: ends("cut-off")[1]!, markers: svg.querySelectorAll("[data-marker]").length };
    unmount();
    return out;
  };

  it("moves the two scales apart, lifts the cut-off and keeps five numbered parts", () => {
    const [closed, open] = [read(false), read(true)];
    const gap = ({ a, b }: typeof closed) => b.at(-2)! - a.at(-2)!; // between the two upper ends
    expect(gap(closed)).toBeGreaterThan(0); // they never touch, closed or open
    expect(gap(open)).toBeGreaterThan(gap(closed));
    expect(open.cut).toBeLessThan(closed.cut);
    expect(open.markers).toBe(5);
  });
});

describe("chapter drawings", () => {
  it.each(STOPS.map((s) => s.id))("%s: frames its own part, with no numbers and the rest faint", (id) => {
    const { container } = render(<HeroFallback focus={id} />);
    const svg = container.querySelector("svg")!;
    expect(svg.getAttribute("viewBox")).toBe(VIGNETTE_BOX[id]);
    expect(svg.querySelectorAll("[data-marker]")).toHaveLength(0);
    const groups = [...svg.querySelectorAll("[data-part-group]")].map((g) => g.getAttribute("opacity"));
    expect(groups).toContain("1");
    expect(groups).toContain("0.22");
  });
});

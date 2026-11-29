import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { HeroFallback } from "./hero-fallback";

describe("static observatory fallback", () => {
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
});

describe("chapter vignettes", () => {
  it("crops the same drawing to one part and drops the numbered markers", () => {
    const { container } = render(<HeroFallback focus="decide" />);
    const svg = container.querySelector("svg")!;
    expect(svg.getAttribute("viewBox")).toBe("80 70 240 100");
    expect(svg.querySelectorAll("[data-marker]")).toHaveLength(0);
  });

  it("keeps the full view and five markers without a focus", () => {
    const { container } = render(<HeroFallback />);
    const svg = container.querySelector("svg")!;
    expect(svg.getAttribute("viewBox")).toBe("0 0 400 320");
    expect(svg.querySelectorAll("[data-marker]")).toHaveLength(5);
  });
});

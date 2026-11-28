import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { HeroVisual, decideReason, heroStatus } from "./hero-visual";
import { ObservatoryProvider, useObservatory } from "./observatory/observatory-context";

afterEach(cleanup);

beforeAll(() => {
  // jsdom has neither matchMedia nor IntersectionObserver
  window.matchMedia ??= ((q: string) =>
    ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} }) as unknown as MediaQueryList) as typeof window.matchMedia;
  window.IntersectionObserver ??= class {
    observe() {}
    disconnect() {}
    unobserve() {}
    takeRecords() {
      return [];
    }
  } as unknown as typeof IntersectionObserver;
});

describe("decideReason", () => {
  const base = { reducedMotion: false, smallScreen: false, saveData: false };

  it("allows the scene only when every gate passes", () => {
    expect(decideReason({ ...base, webgl: () => true })).toBe("ok");
    expect(decideReason({ ...base, webgl: () => false })).toBe("no-webgl");
    expect(decideReason({ ...base, smallScreen: true, webgl: () => true })).toBe("small-screen");
    expect(decideReason({ ...base, saveData: true, webgl: () => true })).toBe("save-data");
  });

  it("reduced motion wins and never probes WebGL", () => {
    const webgl = vi.fn(() => true);
    expect(decideReason({ ...base, reducedMotion: true, smallScreen: true, webgl })).toBe("reduced-motion");
    expect(webgl).not.toHaveBeenCalled();
  });
});

describe("heroStatus (screen-reader message)", () => {
  it("announces loading and the two fallbacks after a failure, and nothing otherwise", () => {
    expect(heroStatus("loading", "ok")).toBe("Loading the 3D view.");
    expect(heroStatus("fallback", "context-lost")).toBe("The 3D view stopped, so a static picture is shown instead.");
    expect(heroStatus("fallback", "error")).toBe("The 3D view could not run, so a static picture is shown instead.");
    expect(heroStatus("ready", "ok")).toBe("");
    expect(heroStatus("fallback", "reduced-motion")).toBe("");
  });
});

describe("HeroVisual without WebGL", () => {
  it("has a status region for screen readers", () => {
    render(<ObservatoryProvider><HeroVisual /></ObservatoryProvider>);
    expect(screen.getByRole("status")).toBeInTheDocument();
  });

  it("shows the static observatory, its stop list, and no fake controls", () => {
    const { container } = render(<ObservatoryProvider><HeroVisual /></ObservatoryProvider>);
    const frame = container.querySelector("[data-hero-mode]")!;
    expect(frame).toHaveAttribute("data-hero-mode", "fallback");
    expect(frame).toHaveAttribute("data-hero-state", "fallback");
    expect(screen.getByRole("list", { name: "Signal Observatory stops" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Pause" })).toBeNull();
    // one copy on the picture (md and up), one under it on phones (V-07); CSS shows exactly one
    expect(screen.getAllByText("Illustrative geometry · no data values")).toHaveLength(2);
  });
});

describe("useObservatory", () => {
  it("throws outside the provider", () => {
    function Probe() {
      useObservatory();
      return null;
    }
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<Probe />)).toThrow("useObservatory must be used inside ObservatoryProvider");
  });
});

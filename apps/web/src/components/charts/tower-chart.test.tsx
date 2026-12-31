/** When a 3D chart starts: as soon as it is near the window, however the browser reports that. */
import { act, cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Bars3D } from "./bars-3d";

let report: ((entries: { isIntersecting: boolean }[]) => void) | null = null;

beforeEach(() => {
  vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
  vi.stubGlobal("IntersectionObserver", class {
    constructor(tell: typeof report) {
      report = tell;
    }
    observe() {}
    disconnect() {}
  });
  vi.stubGlobal("matchMedia", (media: string) => ({ matches: false, media, addEventListener() {}, removeEventListener() {} }));
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const chart = () => render(<Bars3D ground="sky" label="Share that bought" data={[{ name: "few", value: 0.2, text: "20%" }, { name: "many", value: 0.7, text: "70%" }]} />).container;
const waiting = (c: HTMLElement) => c.querySelector("[data-towers]") !== null;

describe("a 3D chart", () => {
  it("waits while it is far from the window", async () => {
    const c = chart();
    await act(async () => report!([{ isIntersecting: false }]));
    await new Promise((r) => setTimeout(r, 300));
    expect(waiting(c)).toBe(true);
  });

  it("starts when a busy browser reports 'not yet' and 'now' in one go (here without WebGL: the flat view)", async () => {
    const c = chart();
    await act(async () => report!([{ isIntersecting: false }, { isIntersecting: true }]));
    await vi.waitFor(() => expect(waiting(c)).toBe(false), { timeout: 15_000 });
  });
});

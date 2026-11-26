import { act, cleanup, render } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Reveal } from "./reveal";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

let top = 0;

function stubEnvironment({ reduced, at }: { reduced: boolean; at: number }) {
  top = at;
  vi.stubGlobal("matchMedia", (q: string) => ({ matches: reduced && q.includes("reduce"), media: q, addEventListener() {}, removeEventListener() {} }));
  vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => {
    cb(0);
    return 0;
  });
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(() => ({ top, bottom: top + 400 }) as DOMRect);
}

const scrollTo = (at: number) =>
  act(() => {
    top = at;
    window.dispatchEvent(new Event("scroll"));
  });

describe("Reveal (never hides content it should not)", () => {
  it("is shown in the server render, so content is visible without JavaScript", () => {
    expect(renderToString(<Reveal>text</Reveal>)).toContain('data-reveal="shown"');
  });

  it("stays shown under reduced motion", () => {
    stubEnvironment({ reduced: true, at: 5000 });
    const { container } = render(<Reveal>text</Reveal>);
    expect(container.firstElementChild).toHaveAttribute("data-reveal", "shown");
  });

  it("stays shown when already on screen at mount", () => {
    stubEnvironment({ reduced: false, at: 100 });
    const { container } = render(<Reveal>text</Reveal>);
    expect(container.firstElementChild).toHaveAttribute("data-reveal", "shown");
  });

  it("stays shown until the visitor first scrolls, so an unscrolled full-page screenshot shows every section", () => {
    stubEnvironment({ reduced: false, at: 5000 });
    const { container } = render(<Reveal>text</Reveal>);
    expect(container.firstElementChild).toHaveAttribute("data-reveal", "shown");
  });

  it("after the first scroll, waits below the fold, then shows as soon as its top enters the window", () => {
    stubEnvironment({ reduced: false, at: 5000 });
    const { container } = render(<Reveal>text</Reveal>);
    scrollTo(4990);
    expect(container.firstElementChild).toHaveAttribute("data-reveal", "pending");
    scrollTo(2000);
    expect(container.firstElementChild).toHaveAttribute("data-reveal", "pending");
    scrollTo(innerHeight - 1);
    expect(container.firstElementChild).toHaveAttribute("data-reveal", "shown");
  });

  it("a block a fast scroll carried past the window between two frames is still revealed", () => {
    stubEnvironment({ reduced: false, at: 5000 });
    const { container } = render(<Reveal>text</Reveal>);
    scrollTo(4990);
    scrollTo(-3000); // never seen inside the window
    expect(container.firstElementChild).toHaveAttribute("data-reveal", "shown");
  });
});

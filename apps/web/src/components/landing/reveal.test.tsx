import { act, cleanup, render } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Reveal } from "./reveal";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

let observed: ((entries: { isIntersecting: boolean }[]) => void) | null = null;
let observedOptions: IntersectionObserverInit | undefined;

function stubEnvironment({ reduced, below }: { reduced: boolean; below: boolean }) {
  vi.stubGlobal("matchMedia", (q: string) => ({ matches: reduced && q.includes("reduce"), media: q, addEventListener() {}, removeEventListener() {} }));
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(cb: (entries: { isIntersecting: boolean }[]) => void, options?: IntersectionObserverInit) {
        observed = cb;
        observedOptions = options;
      }
      observe() {}
      disconnect() {}
      unobserve() {}
    },
  );
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({ top: below ? 5000 : 100, bottom: below ? 5400 : 400 } as DOMRect);
}

describe("Reveal (never hides content it should not)", () => {
  it("is shown in the server render, so content is visible without JavaScript", () => {
    expect(renderToString(<Reveal>text</Reveal>)).toContain('data-reveal="shown"');
  });

  it("stays shown under reduced motion", () => {
    stubEnvironment({ reduced: true, below: true });
    const { container } = render(<Reveal>text</Reveal>);
    expect(container.firstElementChild).toHaveAttribute("data-reveal", "shown");
  });

  it("stays shown when already on screen at mount", () => {
    stubEnvironment({ reduced: false, below: false });
    const { container } = render(<Reveal>text</Reveal>);
    expect(container.firstElementChild).toHaveAttribute("data-reveal", "shown");
  });

  it("waits below the fold, then shows when it scrolls into view", () => {
    stubEnvironment({ reduced: false, below: true });
    const { container } = render(<Reveal>text</Reveal>);
    expect(container.firstElementChild).toHaveAttribute("data-reveal", "pending");
    act(() => observed?.([{ isIntersecting: true }]));
    expect(container.firstElementChild).toHaveAttribute("data-reveal", "shown");
  });

  it("reveals as soon as any part is visible, so a block at the very bottom of the page can never stay faded", () => {
    stubEnvironment({ reduced: false, below: true });
    render(<Reveal>text</Reveal>);
    expect(observedOptions?.rootMargin ?? "0px").toBe("0px");
    expect(observedOptions?.threshold ?? 0).toBe(0);
  });
});

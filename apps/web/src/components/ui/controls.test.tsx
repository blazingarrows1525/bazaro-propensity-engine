import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { NavLinks } from "@/components/shell/nav-links";
import { Definition } from "./definition";

vi.mock("next/navigation", () => ({ usePathname: () => "/app/overview" }));

afterEach(cleanup);

beforeAll(() => {
  // Radix Popover measures its anchor; jsdom has no ResizeObserver
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
});

describe("navigation and small-control states (G-19)", () => {
  it("sidebar links have a pressed state, current or not", () => {
    render(<NavLinks />);
    const current = screen.getByRole("link", { name: /^Overview/ });
    const other = screen.getByRole("link", { name: /Campaign planner/ });
    expect(current).toHaveAttribute("aria-current", "page");
    expect(current.classList).toContain("key"); // the raised key of the page you are on, pressed state in globals.css
    expect(other.className).toContain("active:bg-current/20");
  });

  it("the definition button shows that its popover is open", () => {
    render(<Definition term="ECE">Calibration error.</Definition>);
    const trigger = screen.getByRole("button", { name: "Definition of ECE" });
    expect(trigger.className).toContain("data-[state=open]:bg-surface-muted");
    expect(trigger.className).toContain("active:bg-border-subtle");
    fireEvent.click(trigger);
    expect(trigger).toHaveAttribute("data-state", "open");
  });
});

import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { NavLinks } from "@/components/shell/nav-links";

vi.mock("next/navigation", () => ({ usePathname: () => "/app/overview" }));

afterEach(cleanup);

describe("navigation and small-control states (G-19)", () => {
  it("sidebar links have a pressed state, current or not", () => {
    render(<NavLinks />);
    const current = screen.getByRole("link", { name: /^Overview/ });
    const other = screen.getByRole("link", { name: /Plan a campaign/ });
    expect(current).toHaveAttribute("aria-current", "page");
    expect(current.classList).toContain("key"); // the raised key of the page you are on, pressed state in globals.css
    expect(other.className).toContain("active:bg-current/20");
  });
});

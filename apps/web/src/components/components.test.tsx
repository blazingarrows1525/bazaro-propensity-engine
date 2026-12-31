import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ProvenanceBadge, SyntheticBanner } from "@/components/provenance/provenance";

vi.mock("next/navigation", () => ({ usePathname: () => "/app/target-b" }));

describe("provenance components", () => {
  it.each([
    ["real", "REAL"],
    ["synthetic", "SYNTHETIC"],
  ] as const)("%s badge says %s in text, not colour alone", (kind, text) => {
    render(<ProvenanceBadge kind={kind} />);
    expect(screen.getByText(text)).toBeInTheDocument();
  });

  it("the synthetic banner is a labelled note with the word SYNTHETIC", () => {
    render(<SyntheticBanner />);
    const note = screen.getByRole("note", { name: "Synthetic data notice" });
    expect(within(note).getByText("SYNTHETIC.")).toBeInTheDocument();
    expect(note.textContent).toMatch(/say nothing about real sign-ups/);
  });
});

describe("navigation", () => {
  it("marks the current page for assistive technology and keeps the SYNTHETIC label", async () => {
    const { NavLinks } = await import("@/components/shell/nav-links");
    render(<NavLinks />);
    const current = screen.getByRole("link", { current: "page" });
    expect(current).toHaveAttribute("href", "/app/target-b");
    expect(within(current).getByText(/SYNTHETIC/)).toBeInTheDocument();
    expect(screen.getAllByRole("link", { current: "page" })).toHaveLength(1);
  });
});

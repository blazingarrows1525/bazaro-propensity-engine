import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { describeHealth } from "@/components/shell/api-status";
import { Caveat, ProvenanceBadge, SyntheticBanner } from "@/components/provenance/provenance";

vi.mock("next/navigation", () => ({ usePathname: () => "/app/target-b" }));

describe("provenance components", () => {
  it.each([
    ["real", "REAL"],
    ["synthetic", "SYNTHETIC"],
    ["external", "EXTERNAL STUDY"],
  ] as const)("%s badge says %s in text, not colour alone", (kind, text) => {
    render(<ProvenanceBadge kind={kind} />);
    expect(screen.getByText(text)).toBeInTheDocument();
  });

  it("the synthetic banner is a labelled note with the word SYNTHETIC", () => {
    render(<SyntheticBanner />);
    const note = screen.getByRole("note", { name: "Synthetic data notice" });
    expect(within(note).getByText("SYNTHETIC.")).toBeInTheDocument();
    expect(note.textContent).toMatch(/not evidence about real membership signups/);
  });

  it("a caveat names itself as a caveat", () => {
    render(<Caveat title="propensity is not uplift">x</Caveat>);
    expect(screen.getByText("Caveat: propensity is not uplift")).toBeInTheDocument();
  });
});

describe("navigation", () => {
  it("marks the current page for assistive technology and keeps the SYNTHETIC label", async () => {
    const { NavLinks } = await import("@/components/shell/nav-links");
    render(<NavLinks />);
    const current = screen.getByRole("link", { current: "page" });
    expect(current).toHaveAttribute("href", "/app/target-b");
    expect(within(current).getByText("SYNTHETIC")).toBeInTheDocument();
    expect(screen.getAllByRole("link", { current: "page" })).toHaveLength(1);
  });
});

describe("API status wording", () => {
  it("distinguishes 'responded' from 'all models loaded'", () => {
    const models = {
      target_a: { loaded: true, version: "2.0", version_status: "verified" as const, provenance: "real", error: null },
      target_b: { loaded: false, version: null, version_status: "unavailable" as const, provenance: "SYNTHETIC", error: "model file not found" },
    };
    expect(describeHealth({ ok: true, data: { state: "degraded", checked_at: "", models } })).toEqual({ label: "API degraded · 1/2 models loaded", short: "API degraded", tone: "warn" });
    expect(describeHealth({ ok: false, code: "not_configured", message: "" }).label).toMatch(/Analytics-only/);
    expect(describeHealth({ ok: false, code: "waking", message: "" }).label).toMatch(/starting/);
    expect(describeHealth({ ok: false, code: "unreachable", message: "" }).label).toBe("API unreachable");
  });
});

/**
 * Server-rendered pages, rendered once in jsdom: the Target B page must lead with the SYNTHETIC
 * banner and repeat the label in its metrics; the Target A page must never call itself synthetic.
 */
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ usePathname: () => "/app/target-b", redirect: vi.fn() }));

class RO {
  observe() {}
  unobserve() {}
  disconnect() {}
}
globalThis.ResizeObserver = RO as unknown as typeof ResizeObserver;
vi.stubGlobal("IntersectionObserver", RO);
vi.stubGlobal("matchMedia", (query: string) => ({ matches: false, media: query, addEventListener() {}, removeEventListener() {} }));

describe("Target B page", () => {
  it("shows the SYNTHETIC banner before the first metric", async () => {
    const { default: TargetBPage } = await import("./(workspace)/app/target-b/page");
    const { container } = render(<TargetBPage />);
    const banner = screen.getByRole("note", { name: "Synthetic data notice" });
    const firstMetric = container.querySelector("[data-metric-label]")!;
    expect(firstMetric).toHaveTextContent("PR-AUC ÷ base rate");
    expect(banner.compareDocumentPosition(firstMetric) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.getByRole("heading", { level: 1 }).textContent).toContain("SYNTHETIC");
    // every KPI note carries the label too
    expect(container.textContent?.match(/SYNTHETIC/g)?.length ?? 0).toBeGreaterThan(10);
  });
});

describe("Target A page", () => {
  it("is labelled REAL and states the undecided premium definition", async () => {
    const { default: TargetAPage } = await import("./(workspace)/app/target-a/page");
    render(<TargetAPage />);
    expect(screen.getAllByText("REAL").length).toBeGreaterThan(0);
    expect(screen.getByText(/the premium definition is not decided/)).toBeInTheDocument();
    expect(screen.getByText(/of the test fold is TypeA/)).toBeInTheDocument();
  });
});

describe("Campaign planner page", () => {
  it("carries the non-causal caveat", async () => {
    const { default: PlannerPage } = await import("./(workspace)/app/campaign-planner/page");
    render(<PlannerPage />);
    expect(screen.getAllByText(/not a causal estimate of coupon impact/).length).toBeGreaterThan(0);
  });
});

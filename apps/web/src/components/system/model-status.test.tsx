/**
 * A public deployment has no API (src/lib/deployment.ts). With the full data published, the overview
 * page shows this panel, so it must say live scoring is disabled without polling /api/health, as the
 * header status already does. Found when the owner published the results on the live site (2026-11-29).
 */
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/deployment", () => ({ PUBLICATION: "full", DEPLOYMENT: "public", WITHHELD: false, PUBLIC_DEPLOYMENT: true }));

describe("ModelStatusPanel in a public deployment", () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("says live scoring is disabled here and makes no API request", async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    const { ModelStatusPanel } = await import("./model-status");
    render(<ModelStatusPanel />);
    expect(screen.getByText(/live scoring is disabled/i)).toBeInTheDocument();
    expect(screen.queryByLabelText("Checking the API")).toBeNull();
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});

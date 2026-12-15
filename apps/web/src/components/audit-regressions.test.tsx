/**
 * Regression tests for the defects confirmed in the 2026-11-26 frontend audit
 * (docs/frontend/BUG_FIX_REGISTER.md). Each test failed on the baseline commit 9397d71.
 */
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { PlannerPoint } from "@/lib/schemas/export";

vi.mock("next/navigation", () => ({ usePathname: () => "/app/system" }));
// Recharts is not under test here (and needs layout APIs that jsdom lacks).
vi.mock("@/components/charts/charts", () => ({ LineChart: () => null }));

class NoopResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}

beforeEach(() => {
  vi.stubGlobal("ResizeObserver", NoopResizeObserver);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

/* ------------------------------------------------------------------ BUG-01 */
describe("BUG-01 campaign planner number field", () => {
  const curve: PlannerPoint[] = Array.from({ length: 100 }, (_, i) => ({
    share_pct: i + 1, offers: (i + 1) * 10, expected_purchases: i + 1, share_of_purchases: (i + 1) / 100,
    hit_rate: 0.1, random_purchases: 1, lift_vs_random: 1,
  }));

  async function renderPlanner() {
    const { Planner } = await import("@/components/dashboard/planner");
    render(<Planner curve={curve} totals={{ offers: 1000, purchases: 100, base_rate: 0.1 }} />);
    return screen.getByLabelText("Share of test offers to target (top-scored first)") as HTMLInputElement;
  }

  /** The tile's value (the chart's data table shows the same number, so text alone is not enough). */
  const offersSelected = () => screen.getByText("Offers selected").closest("div")!.querySelector("[data-metric-value]")!.textContent;

  it("can be cleared and retyped: '' then '2' then '25' selects 25%", async () => {
    const field = await renderPlanner();
    fireEvent.change(field, { target: { value: "" } });
    expect(field.value).toBe("");
    fireEvent.change(field, { target: { value: "2" } });
    fireEvent.change(field, { target: { value: "25" } });
    expect(field.value).toBe("25");
    expect(offersSelected()).toBe("250"); // at 25%
  });

  it("does not apply an out-of-range value, flags it, and restores the last valid value on blur", async () => {
    const field = await renderPlanner();
    fireEvent.change(field, { target: { value: "250" } });
    expect(field).toHaveAttribute("aria-invalid", "true");
    expect(offersSelected()).toBe("100"); // still 10%
    fireEvent.blur(field);
    expect(field.value).toBe("10");
    expect(field).not.toHaveAttribute("aria-invalid", "true");
  });
});

/* ------------------------------------------------------------------ BUG-02 / BUG-04 */
describe("BUG-02 shared health polling, BUG-04 offline", () => {
  const HEALTH = {
    ok: true,
    data: {
      state: "healthy", checked_at: "2026-11-26T10:00:00Z",
      models: { target_a: { loaded: true, version: "2.0", version_status: "verified", provenance: "real", error: null } },
    },
  };

  beforeEach(async () => {
    const m = await import("@/components/shell/api-status");
    m._resetHealthStore();
  });

  it("the header status and the system panel share one /api/health request", async () => {
    const fetchSpy = vi.fn(async () => json(HEALTH));
    vi.stubGlobal("fetch", fetchSpy);
    const { ApiStatus } = await import("@/components/shell/api-status");
    const { ModelStatusPanel } = await import("@/components/system/model-status");
    await act(async () => {
      render(<><ApiStatus /><ModelStatusPanel detailed /></>);
    });
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(screen.getByText("API health endpoint responded")).toBeInTheDocument();
  });

  it("a slow older response never overwrites a newer 'Check again' result", async () => {
    let releaseFirst: (r: Response) => void = () => {};
    const first = new Promise<Response>((r) => (releaseFirst = r));
    const degraded = { ...HEALTH, data: { ...HEALTH.data, state: "degraded" } };
    const fetchSpy = vi.fn()
      .mockImplementationOnce(() => first) // the initial poll, which is slow
      .mockImplementationOnce(async () => json(HEALTH)); // the user's "Check again"
    vi.stubGlobal("fetch", fetchSpy);
    const { ModelStatusPanel } = await import("@/components/system/model-status");
    render(<ModelStatusPanel detailed />);
    const { refreshHealth } = await import("@/components/shell/api-status");
    await act(async () => {
      await refreshHealth();
    });
    expect(screen.getByText(/all models loaded/)).toBeInTheDocument();
    await act(async () => {
      releaseFirst(json(degraded));
      await first;
    });
    expect(screen.getByText(/all models loaded/)).toBeInTheDocument();
    expect(screen.queryByText(/degraded \(at least one model not loaded\)/)).toBeNull();
  });

  it("Check again is busy while the request is in flight, cannot be sent twice, and recovers after an error", async () => {
    let fail: (e: Error) => void = () => {};
    const pending = new Promise<Response>((_, reject) => (fail = reject));
    const fetchSpy = vi.fn()
      .mockImplementationOnce(async () => json(HEALTH)) // the initial poll
      .mockImplementationOnce(() => pending); // the user's "Check again"
    vi.stubGlobal("fetch", fetchSpy);
    const { ModelStatusPanel } = await import("@/components/system/model-status");
    await act(async () => {
      render(<ModelStatusPanel detailed />);
    });
    const button = screen.getByRole("button", { name: "Check again" });
    await act(async () => {
      fireEvent.click(button);
    });
    const busy = screen.getByRole("button", { name: "Checking…" });
    expect(busy).toHaveAttribute("aria-busy", "true");
    expect(busy).toBeDisabled();
    fireEvent.click(busy);
    expect(fetchSpy).toHaveBeenCalledTimes(2);
    await act(async () => {
      fail(new Error("network down"));
      await pending.catch(() => {});
    });
    const again = screen.getByRole("button", { name: "Check again" });
    expect(again).toBeEnabled();
    expect(again).not.toHaveAttribute("aria-busy");
  });

  it("an offline browser is reported as offline, not as an unreachable API, and nothing is fetched", async () => {
    vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
    const fetchSpy = vi.fn(async () => {
      throw new TypeError("Failed to fetch");
    });
    vi.stubGlobal("fetch", fetchSpy);
    const { ApiStatus, describeHealth } = await import("@/components/shell/api-status");
    await act(async () => {
      render(<ApiStatus />);
    });
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(screen.getByRole("status")).toHaveTextContent(/offline/i);
    expect(screen.getByRole("status")).not.toHaveTextContent(/unreachable/i);
    expect(describeHealth({ ok: false, code: "offline", message: "" }).tone).toBe("warn");
  });
});

/* ------------------------------------------------------------------ BUG-03 */
describe("BUG-03 scoring ignores a response that arrives after the model was switched", () => {
  const MODEL = (target: "target_a" | "target_b") => ({
    target, version: "2.0", version_status: "verified", artifact_sha256_prefix: "x", question: "q",
    provenance: target === "target_a" ? "real" : "SYNTHETIC", disclaimer: "d", features: ["cust_a"],
    categorical_features: {}, test_metrics: {},
  });
  const SCORE = {
    ok: true,
    data: {
      target: "target_a", model_version: "2.0", provenance: "real", disclaimer: "Propensity, not uplift", n: 1,
      results: [{ probability: 0.42, raw_log_odds: 0, base_log_odds: 0, reasons: [], missing_features: [], warnings: [] }],
    },
  };

  it("switching to Target B while a Target A score is pending shows no Target A result", async () => {
    let releaseScore: (r: Response) => void = () => {};
    const pending = new Promise<Response>((r) => (releaseScore = r));
    vi.stubGlobal("fetch", vi.fn(async (url: string, init?: RequestInit) => {
      if (url === "/api/models") return json({ ok: true, data: [MODEL("target_a"), MODEL("target_b")] });
      // a real fetch rejects when its signal is aborted; mirror that
      return new Promise<Response>((resolve, reject) => {
        init?.signal?.addEventListener("abort", () => reject(new DOMException("aborted", "AbortError")));
        void pending.then(resolve);
      });
    }));
    const { ScoringPlayground } = await import("@/components/scoring/scoring-playground");
    const row = { feature: "cust_a", family: "cust", dtype: "float", definition: null, null_rate: 0, min: 0, p50: 1, max: 2 };
    await act(async () => {
      render(<ScoringPlayground featureMeta={{ target_a: [row], target_b: [row] }} demo={{ target_a: { cust_a: 1 }, target_b: { cust_a: 1 } }} demoLabel="Demo" />);
    });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /Score with Target A/ }));
    });
    await act(async () => {
      fireEvent.click(screen.getByRole("radio", { name: /Target B/ }));
    });
    await act(async () => {
      releaseScore(json(SCORE));
      await pending;
    });
    expect(screen.queryByRole("region", { name: "Score result" })).toBeNull();
    expect(screen.queryByText("42.0%")).toBeNull();
    expect(screen.getByRole("button", { name: /Score with Target B/ })).toBeEnabled();
  });
});

/* ------------------------------------------------------------------ BUG-07 */
describe("BUG-07 WebGL probe releases its context", () => {
  it("calls WEBGL_lose_context.loseContext on the probe context", async () => {
    const loseContext = vi.fn();
    const ctx = { getExtension: (n: string) => (n === "WEBGL_lose_context" ? { loseContext } : null) };
    const realCreate = document.createElement.bind(document);
    vi.spyOn(document, "createElement").mockImplementation(((tag: string) => {
      if (tag !== "canvas") return realCreate(tag);
      return { getContext: () => ctx } as unknown as HTMLCanvasElement;
    }) as typeof document.createElement);
    const { webglAvailable } = await import("@/components/landing/hero-visual");
    expect(webglAvailable()).toBe(true);
    expect(loseContext).toHaveBeenCalledTimes(1);
  });
});

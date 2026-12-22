/**
 * Regression tests for the experience upgrade's correctness findings
 * (docs/frontend/experience-upgrade/BASELINE_AUDIT.md, E-nn). Each failed on 704b74b.
 */
import { cleanup, render, screen, within } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ usePathname: () => "/" }));

class NoopObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}
vi.stubGlobal("ResizeObserver", NoopObserver);
vi.stubGlobal("IntersectionObserver", NoopObserver);
vi.stubGlobal("matchMedia", (query: string) => ({ matches: false, media: query, addEventListener() {}, removeEventListener() {} }));
vi.stubGlobal("fetch", () => new Promise(() => {}));

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
  vi.resetModules();
});

const asDeployment = (d: "local" | "live") => {
  vi.resetModules();
  vi.stubEnv("NEXT_PUBLIC_BAZARO_DEPLOYMENT", d);
};

describe("E-01 the site says where scores really come from", () => {
  it("does not mention a local FastAPI service on the live site", async () => {
    asDeployment("live");
    const { default: Overview } = await import("@/app/(workspace)/app/overview/page");
    expect(render(<Overview />).container.textContent).not.toMatch(/local FastAPI/i);
    cleanup();
    const { default: Page } = await import("@/app/(workspace)/app/system/page");
    const { container } = render(<Page />);
    expect(container.textContent).not.toMatch(/local FastAPI/i);
    expect(container.textContent).toMatch(/web service itself/i);
  });

  it("still names the FastAPI service in the local build", async () => {
    asDeployment("local");
    const { default: Page } = await import("@/app/(workspace)/app/system/page");
    const { container } = render(<Page />);
    expect(container.textContent).toMatch(/local FastAPI service/i);
  });
});

describe("E-07 icons keep their size when their text wraps", () => {
  it("provenance badges and the date line", async () => {
    const { ProvenanceBadge } = await import("@/components/provenance/provenance");
    const { Period } = await import("@/components/dashboard/layout");
    const { container } = render(
      <>
        <ProvenanceBadge kind="real" detail="a long detail that wraps" />
        <Period>exposure days</Period>
      </>,
    );
    const icons = container.querySelectorAll("svg");
    expect(icons).toHaveLength(2);
    icons.forEach((i) => expect(i).toHaveClass("shrink-0"));
  });
});

describe("E-09 the architecture section has one heading", () => {
  it("names the section with its visible level-2 heading", async () => {
    asDeployment("local");
    const { default: Landing } = await import("@/app/(marketing)/page");
    render(<Landing />);
    const section = screen.getByRole("region", { name: "One Docker Compose stack, one model authority." });
    expect(within(section).getAllByRole("heading", { level: 2 })).toHaveLength(1);
  });
});

describe("G-12 response headers", () => {
  it("send no unknown Permissions-Policy feature", async () => {
    const { default: config } = await import("../../next.config");
    const rules = await config.headers!();
    const value = rules.flatMap((r) => r.headers).find((h) => h.key === "Permissions-Policy")!.value;
    expect(value).not.toContain("interest-cohort");
    expect(value).toContain("camera=()");
  });
});

describe("M-8 button styles stay usable from server components", () => {
  it("only the interactive button is a client module", () => {
    const read = (f: string) => readFileSync(`src/components/ui/${f}`, "utf8");
    expect(read("button.tsx")).not.toMatch(/useKeepFocusWhileBusy\(/);
    expect(read("button.tsx")).not.toMatch(/^"use client"/);
    expect(read("action-button.tsx")).toMatch(/^"use client"/);
  });
});

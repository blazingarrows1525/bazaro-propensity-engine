import { act, cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

let path = "/app/overview";
vi.mock("next/navigation", () => ({ usePathname: () => path }));

afterEach(cleanup);

beforeEach(() => {
  vi.stubGlobal("fetch", vi.fn(() => new Promise(() => {})));
  window.matchMedia ??= ((q: string) =>
    ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} }) as unknown as MediaQueryList) as typeof window.matchMedia;
});

describe("workspace page transition", () => {
  it("replays the page fade on a route change without remounting <main>, so focus can still land on it", async () => {
    const { WorkspaceShell } = await import("./workspace-shell");
    const { container, rerender } = render(<WorkspaceShell>page one</WorkspaceShell>);
    const main = container.querySelector("main")!;
    const first = main.querySelector(".page-in");
    expect(first).not.toBeNull();
    path = "/app/target-a";
    await act(async () => {
      rerender(<WorkspaceShell>page two</WorkspaceShell>);
    });
    expect(container.querySelector("main")).toBe(main);
    const second = main.querySelector(".page-in");
    expect(second).not.toBeNull();
    expect(second).not.toBe(first);
  });

  it("animates the sidebar width only when motion is allowed", async () => {
    const { WorkspaceShell } = await import("./workspace-shell");
    const { container } = render(<WorkspaceShell>page</WorkspaceShell>);
    const aside = container.querySelector("#workspace-sidebar")!;
    expect(aside.className).toContain("transition-[width]");
    expect(aside.className).toContain("motion-reduce:transition-none");
    // contents must not spill over the page while the width animates
    expect(aside.className).toContain("overflow-hidden");
  });
});

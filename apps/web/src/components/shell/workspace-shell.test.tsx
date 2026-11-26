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
  it("never fades the first page (it would hold back the largest paint), only later route changes, without remounting <main>", async () => {
    path = "/app/overview";
    const { WorkspaceShell } = await import("./workspace-shell");
    const { container, rerender } = render(<WorkspaceShell>page one</WorkspaceShell>);
    const main = container.querySelector("main")!;
    const first = main.querySelector("[data-page]");
    expect(first).not.toBeNull();
    expect(first).not.toHaveClass("page-in");
    path = "/app/target-a";
    await act(async () => {
      rerender(<WorkspaceShell>page two</WorkspaceShell>);
    });
    expect(container.querySelector("main")).toBe(main);
    const second = main.querySelector("[data-page]");
    expect(second).not.toBe(first);
    expect(second).toHaveClass("page-in");
    path = "/app/overview"; // back to the first page: a route change like any other
    await act(async () => {
      rerender(<WorkspaceShell>page one again</WorkspaceShell>);
    });
    expect(main.querySelector("[data-page]")).toHaveClass("page-in");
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

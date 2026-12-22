/**
 * What the workspace restructure must keep and what it must add
 * (docs/frontend/experience-upgrade/ART_DIRECTION_V2.md, section 6): every caveat stays, at most one per
 * page is the loud one, and the section links match the sections that are really on the page.
 */
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { SECTIONS } from "@/lib/nav";

// Vite imports the beeswarm as a URL, without the size Next.js adds to it
vi.mock("next/image", () => ({ default: ({ alt }: { alt: string }) => <span role="img" aria-label={alt} /> }));
vi.mock("next/navigation", () => ({ usePathname: () => "/app/target-a", redirect: vi.fn() }));

beforeAll(() => {
  class NoopObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  vi.stubGlobal("ResizeObserver", NoopObserver);
  vi.stubGlobal("IntersectionObserver", NoopObserver);
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: false, media: query, addEventListener() {}, removeEventListener() {} }));
  vi.stubGlobal("fetch", () => new Promise(() => {}));
});
afterEach(cleanup);

const PAGES = {
  "/app/overview": () => import("./(workspace)/app/overview/page"),
  "/app/target-a": () => import("./(workspace)/app/target-a/page"),
  "/app/target-b": () => import("./(workspace)/app/target-b/page"),
  "/app/campaign-planner": () => import("./(workspace)/app/campaign-planner/page"),
  "/app/explainability": () => import("./(workspace)/app/explainability/page"),
  "/app/data-exploration": () => import("./(workspace)/app/data-exploration/page"),
  "/app/data-quality": () => import("./(workspace)/app/data-quality/page"),
  "/methodology": () => import("./(marketing)/methodology/page"),
  "/": () => import("./(marketing)/page"),
} as const;
type Path = keyof typeof PAGES;

async function open(path: Path) {
  const { default: Page } = await PAGES[path]();
  return render(<Page />);
}

/** Every caveat on the site before the restructure (704b74b), by page. */
const CAVEATS: Partial<Record<Path, readonly RegExp[]>> = {
  "/app/overview": [/propensity is not uplift/, /source data/, /one campaign type dominates the test/, /Target B is simulated/],
  "/app/target-a": [/the premium definition is not decided/, /exposure/, /of the test fold is TypeA/, /sensitivity analysis, not test metrics/],
  "/app/campaign-planner": [/historical propensity scenario/, /the margin is a scenario, not a measurement/],
  "/app/explainability": [/attribution, not causation/],
  "/app/data-exploration": [/patterns, not causes/, /weekdays are inferred/],
  "/methodology": [/campaign-level exposure/, /decision pending \(D-23\)/],
  "/": [/propensity is not uplift/],
};

describe("caveats", () => {
  it.each(Object.entries(CAVEATS) as [Path, readonly RegExp[]][])("%s keeps every caveat, named as one, and at most one is loud", async (path, titles) => {
    const { container } = await open(path);
    const notes = [...container.querySelectorAll<HTMLElement>("[data-caveat]")];
    expect(notes).toHaveLength(titles.length);
    titles.forEach((t) => {
      const found = notes.filter((n) => t.test(n.textContent ?? ""));
      expect(found.length, String(t)).toBeGreaterThan(0);
      expect(found[0]).toHaveAttribute("role", "note");
      expect(found[0]!.textContent).toMatch(/^Caveat: /);
    });
    expect(notes.filter((n) => n.dataset.caveat === "main").length).toBeLessThanOrEqual(1);
  });

  it("the loud one is the one a reader needs before the numbers", async () => {
    const main = async (path: Path) => (await open(path)).container.querySelector('[data-caveat="main"]')?.textContent;
    expect(await main("/app/overview")).toMatch(/propensity is not uplift/);
    expect(await main("/app/target-a")).toMatch(/of the test fold is TypeA/);
    expect(await main("/app/campaign-planner")).toMatch(/historical propensity scenario/);
    expect(await main("/app/explainability")).toMatch(/attribution, not causation/);
    expect(await main("/app/data-exploration")).toMatch(/patterns, not causes/);
  });
});

describe("section links", () => {
  it.each(Object.keys(SECTIONS) as Path[])("%s: each link has its section, in page order, and none is missing", async (path) => {
    const { container } = await open(path);
    const onPage = [...container.querySelectorAll<HTMLElement>("section[id]")].map((s) => s.id);
    expect(onPage).toEqual(SECTIONS[path]!.map(([id]) => id));
    for (const [id] of SECTIONS[path]!) {
      const section = container.querySelector<HTMLElement>(`section[id="${id}"]`)!;
      expect(within(section).getAllByRole("heading", { level: 2 }).length).toBeGreaterThan(0);
    }
  });
});

describe("line style carries provenance: dashed means simulated, only", () => {
  it("the lineage draws the external study solid and the synthetic parts dashed", async () => {
    const { container } = await open("/app/data-quality");
    const node = (name: string) => screen.getAllByText(name)[0]!.closest("[data-node]")!;
    expect(node("X5 RetailHero")).toHaveAttribute("data-line", "solid");
    expect(node("Membership process")).toHaveAttribute("data-line", "dashed");
    expect(node("Target B labels")).toHaveAttribute("data-line", "dashed");
    expect(node("Target A labels")).toHaveAttribute("data-line", "solid");
    expect(container.textContent).not.toMatch(/dashed: separate study/);
  });
});

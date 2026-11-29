/**
 * The /graphify page: the project's Graphify knowledge map, summarised from docs/knowledge-map by
 * scripts/diagrams/build_graphify_site.py (apps/web/src/data/graphify.json), with the interactive graph
 * itself on GitHub Pages. Every number comes from that summary; every link opens the real file on GitHub.
 */
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import summary from "@/data/graphify.json";

vi.mock("next/navigation", () => ({ usePathname: () => "/graphify" }));

describe("Graphify page", () => {
  afterEach(cleanup);

  it("states the graph's real size and the commit it was built at", async () => {
    const { default: GraphifyPage } = await import("./(marketing)/graphify/page");
    render(<GraphifyPage />);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toMatch(/The whole project as one interactive graph/);
    expect(screen.getByText(summary.nodes.toLocaleString("en-US"))).toBeInTheDocument();
    expect(screen.getByText(summary.links.toLocaleString("en-US"))).toBeInTheDocument();
    const commit = screen.getByRole("link", { name: summary.builtAt });
    expect(commit.getAttribute("href")).toMatch(/\/commit\/[0-9a-f]{7,40}$/);
  });

  it("opens the live graph on GitHub Pages in a new tab", async () => {
    const { default: GraphifyPage } = await import("./(marketing)/graphify/page");
    render(<GraphifyPage />);
    const open = screen.getByRole("link", { name: /Open the interactive graph/ });
    expect(open.getAttribute("href")).toBe(`${summary.pagesUrl}graph.html`);
    expect(open.getAttribute("target")).toBe("_blank");
    expect(open.getAttribute("rel")).toContain("noopener");
  });

  it("links every listed community to its wiki page in the repository", async () => {
    const { default: GraphifyPage } = await import("./(marketing)/graphify/page");
    render(<GraphifyPage />);
    for (const c of summary.topCommunities) {
      const link = screen.getByRole("link", { name: (accessibleName) => accessibleName.startsWith(c.name) });
      expect(link.getAttribute("href")).toBe(`${summary.repo}/blob/master/${c.wiki}`);
    }
  });
});

import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import rawData from "@/data/knowledge-map.json";
import { buildAdjacency, searchGraphNodes, type GraphCommunity, type KnowledgeMapDataset } from "@/lib/knowledge-map";

let mockViewParam: string | null = null;

vi.mock("next/navigation", () => ({
  useSearchParams: () => ({
    get: (key: string) => (key === "view" ? mockViewParam : null),
  }),
}));

const DATA = rawData as KnowledgeMapDataset;

describe("knowledge-map dataset and helpers", () => {
  it("loads the full 1,706-node, 94-community graph with zero headline numbers", () => {
    expect(DATA.meta.nodeCount).toBe(1706);
    expect(DATA.nodes).toHaveLength(1706);
    expect(DATA.communities).toHaveLength(94);
    const jsonText = JSON.stringify(DATA);
    for (const forbidden of ["64.3%", "8.40×", "6.43×", "146,326", "408,404", "BAZARO_API_ORIGIN", ".joblib", ".parquet"]) {
      expect(jsonText).not.toContain(forbidden);
    }
  });

  it("ranks exact and hub matches first when searching", () => {
    const commMap = new Map<number, GraphCommunity>(DATA.communities.map((c) => [c.id, c]));
    const hits = searchGraphNodes(DATA, commMap, "scoring-playground.tsx", 5);
    expect(hits.length).toBeGreaterThan(0);
    expect(DATA.nodes[hits[0]!]?.l).toContain("scoring-playground.tsx");
    expect(buildAdjacency(DATA).get(0)?.length).toBeGreaterThan(20);
  });
});

describe("KnowledgeMapExplorer", () => {
  it("renders the live network canvas, searches nodes, and switches across all four views", async () => {
    mockViewParam = null;
    const { KnowledgeMapExplorer } = await import("./knowledge-map-explorer");
    render(<KnowledgeMapExplorer />);

    expect(screen.getByLabelText("Interactive Graphify knowledge graph canvas")).toBeInTheDocument();
    expect(screen.getByText(/Live Graph · 1,706 nodes/)).toBeInTheDocument();

    const search = screen.getByPlaceholderText("Search 1,706 nodes or files…");
    fireEvent.change(search, { target: { value: "webexport.py" } });
    const matchesList = screen.getByRole("list", { name: "Search matches" });
    const matchBtn = within(matchesList).getAllByRole("button")[0]!;
    fireEvent.click(matchBtn);
    expect(screen.getByText("src/bazaro/webexport.py:L1")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: "Cluster ring (36)" }));
    expect(screen.getByRole("img", { name: /Interactive ring of the 36 largest Graphify communities/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: "Tree explorer" }));
    expect(screen.getByPlaceholderText(/Filter tree by community/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: "God nodes & audit hubs" }));
    expect(screen.getByText("God nodes (top connected abstractions)")).toBeInTheDocument();
  });
});

export type GraphNode = {
  id: string;
  l: string;
  c: number;
  ft: string;
  sf: string;
  sl: string;
  d: number;
  x: number;
  y: number;
};

export type GraphCommunity = {
  id: number;
  name: string;
  color: string;
  count: number;
};

export type GraphHyperedge = {
  id: string;
  label: string;
  nodes: number[];
  sourceFile: string;
};

export type SurprisingLink = {
  fromLabel: string;
  toLabel: string;
  relation: string;
  confidence: string;
  fromFile: string;
  toFile: string;
  fromIdx: number;
  toIdx: number;
};

// [sourceIdx, targetIdx, isInferred (0|1), relIdx]
export type CompactEdge = [number, number, number, number];

export type KnowledgeMapDataset = {
  meta: {
    commit: string;
    nodeCount: number;
    edgeCount: number;
    uniqueEdgeCount: number;
    communityCount: number;
    hyperedgeCount: number;
    extractedPct: number;
    inferredPct: number;
    cutoffDocs: number;
  };
  relTypes: string[];
  communities: GraphCommunity[];
  nodes: GraphNode[];
  edges: CompactEdge[];
  hyperedges: GraphHyperedge[];
  surprising: SurprisingLink[];
};

export type NeighborInfo = {
  nodeIdx: number;
  relation: string;
  inferred: boolean;
};

export function shortNodeLabel(label: string, maxLen = 30): string {
  const clean = label
    .replace("Bug-fix register: frontend audit 2026-11-26", "Bug-fix register (2026-11-26)")
    .replace("Frontend inventory and architecture map (Phase 1)", "Frontend file inventory (Phase 1)")
    .replace("Initial Risk and Issue Register (Phases 0-2)", "Initial Risk Register (Phases 0-2)")
    .replace("Frontend Architecture Decision Records", "Frontend ADRs")
    .replace("Bazaro frontend and system walkthrough guide", "Frontend Walkthrough Guide")
    .replace("Data Exposure Audit (Phases 6 and 7)", "Data Exposure Audit")
    .replace("Project README (introduction)", "Project README");
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, maxLen - 1).trimEnd()}…`;
}

export function convexHull(points: Array<{ x: number; y: number }>): Array<{ x: number; y: number }> {
  const pts = [...points].sort((a, b) => a.x - b.x || a.y - b.y);
  if (pts.length < 3) return pts;
  const cross = (o: { x: number; y: number }, a: { x: number; y: number }, b: { x: number; y: number }) =>
    (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);

  const lower: Array<{ x: number; y: number }> = [];
  for (const p of pts) {
    while (lower.length >= 2) {
      const a = lower[lower.length - 2];
      const b = lower[lower.length - 1];
      if (!a || !b || cross(a, b, p) > 0) break;
      lower.pop();
    }
    lower.push(p);
  }
  const upper: Array<{ x: number; y: number }> = [];
  for (let i = pts.length - 1; i >= 0; i--) {
    const p = pts[i];
    if (!p) continue;
    while (upper.length >= 2) {
      const a = upper[upper.length - 2];
      const b = upper[upper.length - 1];
      if (!a || !b || cross(a, b, p) > 0) break;
      upper.pop();
    }
    upper.push(p);
  }
  return [...lower.slice(0, -1), ...upper.slice(0, -1)];
}

export function buildAdjacency(data: KnowledgeMapDataset): Map<number, NeighborInfo[]> {
  const adj = new Map<number, NeighborInfo[]>();
  for (const [u, v, inf, ri] of data.edges) {
    const rel = data.relTypes[ri] ?? "links";
    const inferred = inf === 1;
    let lu = adj.get(u);
    if (!lu) {
      lu = [];
      adj.set(u, lu);
    }
    lu.push({ nodeIdx: v, relation: rel, inferred });

    let lv = adj.get(v);
    if (!lv) {
      lv = [];
      adj.set(v, lv);
    }
    lv.push({ nodeIdx: u, relation: rel, inferred });
  }
  for (const list of adj.values()) {
    list.sort((a, b) => (data.nodes[b.nodeIdx]?.d ?? 0) - (data.nodes[a.nodeIdx]?.d ?? 0));
  }
  return adj;
}

export function searchGraphNodes(
  data: KnowledgeMapDataset,
  communityMap: Map<number, GraphCommunity>,
  query: string,
  limit = 12,
): number[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const matches: Array<{ idx: number; score: number }> = [];
  for (let i = 0; i < data.nodes.length; i++) {
    const n = data.nodes[i];
    if (!n) continue;
    const lbl = n.l.toLowerCase();
    const sf = n.sf.toLowerCase();
    const cn = (communityMap.get(n.c)?.name ?? "").toLowerCase();
    if (!lbl.includes(q) && !sf.includes(q) && !cn.includes(q)) continue;
    let score = n.d;
    if (lbl === q) score += 1000;
    else if (lbl.startsWith(q)) score += 400;
    else if (lbl.includes(q)) score += 150;
    matches.push({ idx: i, score });
  }
  matches.sort((a, b) => b.score - a.score);
  return matches.slice(0, limit).map((m) => m.idx);
}

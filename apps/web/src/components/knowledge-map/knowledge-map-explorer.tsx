"use client";

import { GitBranch, Network, Orbit, Search, ShieldAlert, Sun, Moon } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import rawData from "@/data/knowledge-map.json";
import {
  buildAdjacency,
  searchGraphNodes,
  shortNodeLabel,
  type GraphCommunity,
  type KnowledgeMapDataset,
} from "@/lib/knowledge-map";
import { cn } from "@/lib/utils";
import { ClusterRing } from "./cluster-ring";
import { NetworkCanvas } from "./network-canvas";
import { TreeExplorer } from "./tree-explorer";

type ViewMode = "network" | "ring" | "tree" | "report";

const DATA = rawData as KnowledgeMapDataset;

function parseViewParam(val: string | null): ViewMode {
  if (val === "ring" || val === "tree" || val === "report") return val;
  return "network";
}

export function KnowledgeMapExplorer() {
  const searchParams = useSearchParams();
  const [view, setView] = useState<ViewMode>(() => parseViewParam(searchParams.get("view")));
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [query, setQuery] = useState("");
  const [commFilter, setCommFilter] = useState("");
  const [selectedNodeIdx, setSelectedNodeIdx] = useState<number | null>(null);
  const [focusRequest, setFocusRequest] = useState<{ idx: number; nonce: number } | null>(null);
  const [showExtracted, setShowExtracted] = useState(true);
  const [showInferred, setShowInferred] = useState(true);
  const [showHyperedges, setShowHyperedges] = useState(true);
  const [animatePulses, setAnimatePulses] = useState(() => {
    if (typeof window === "undefined" || !window.matchMedia) return true;
    return !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  });
  const [enabledCommunities, setEnabledCommunities] = useState<Set<number>>(
    () => new Set(DATA.communities.map((c) => c.id)),
  );

  const communityMap = useMemo(() => {
    const map = new Map<number, GraphCommunity>();
    for (const c of DATA.communities) map.set(c.id, c);
    return map;
  }, []);

  const adjacency = useMemo(() => buildAdjacency(DATA), []);

  const searchResults = useMemo(
    () => searchGraphNodes(DATA, communityMap, query, 10),
    [communityMap, query],
  );

  const filteredCommunities = useMemo(() => {
    const q = commFilter.trim().toLowerCase();
    if (!q) return DATA.communities;
    return DATA.communities.filter((c) => c.name.toLowerCase().includes(q));
  }, [commFilter]);

  const jumpToNode = (idx: number) => {
    const n = DATA.nodes[idx];
    if (!n) return;
    setEnabledCommunities((prev) => {
      if (prev.has(n.c)) return prev;
      const next = new Set(prev);
      next.add(n.c);
      return next;
    });
    setSelectedNodeIdx(idx);
    setView("network");
    setFocusRequest((prev) => ({ idx, nonce: (prev?.nonce ?? 0) + 1 }));
    setQuery("");
  };

  const focusSingleCommunity = (cid: number) => {
    setEnabledCommunities(new Set([cid]));
    const firstIdx = DATA.nodes.findIndex((n) => n.c === cid);
    if (firstIdx >= 0) {
      setSelectedNodeIdx(firstIdx);
      setFocusRequest((prev) => ({ idx: firstIdx, nonce: (prev?.nonce ?? 0) + 1 }));
    }
    setView("network");
  };

  const toggleCommunity = (cid: number) => {
    setEnabledCommunities((prev) => {
      const next = new Set(prev);
      if (next.has(cid)) next.delete(cid);
      else next.add(cid);
      return next;
    });
  };

  const selectedNode = selectedNodeIdx !== null ? DATA.nodes[selectedNodeIdx] ?? null : null;
  const selectedNeighbors = selectedNodeIdx !== null ? adjacency.get(selectedNodeIdx) ?? [] : [];
  const selectedCommunity = selectedNode ? communityMap.get(selectedNode.c) ?? null : null;
  const isDark = theme === "dark";

  return (
    <div className="rounded-card border border-border-subtle bg-surface shadow-sm overflow-hidden">
      {/* Explorer toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle bg-surface px-4 py-3">
        <div role="tablist" aria-label="Knowledge graph views" className="flex flex-wrap items-center gap-1.5">
          {[
            { id: "network" as const, label: "Live network", icon: Network },
            { id: "ring" as const, label: "Cluster ring (36)", icon: Orbit },
            { id: "tree" as const, label: "Tree explorer", icon: GitBranch },
            { id: "report" as const, label: "God nodes & audit hubs", icon: ShieldAlert },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = view === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setView(tab.id)}
                className={cn(
                  "inline-flex min-h-9 items-center gap-1.5 rounded-control px-3 text-xs font-medium transition-colors sm:text-sm",
                  active
                    ? "bg-foreground text-background"
                    : "border border-border-subtle bg-background text-foreground hover:bg-surface-muted",
                )}
              >
                <Icon aria-hidden className="size-4 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {view === "network" ? (
            <button
              type="button"
              onClick={() => setTheme((prev) => (prev === "dark" ? "light" : "dark"))}
              aria-label={isDark ? "Light canvas — switch graph theme" : "Dark canvas — switch graph theme"}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-control border border-border-control bg-surface px-3 text-xs font-medium hover:bg-surface-muted"
            >
              {isDark ? <Sun aria-hidden className="size-3.5" /> : <Moon aria-hidden className="size-3.5" />}
              <span>{isDark ? "Light canvas" : "Dark canvas"}</span>
            </button>
          ) : null}
        </div>
      </div>

      {/* Main view area */}
      {view === "network" ? (
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_21rem]">
          <div className="min-w-0">
            <NetworkCanvas
              data={DATA}
              communityMap={communityMap}
              adjacency={adjacency}
              enabledCommunities={enabledCommunities}
              selectedNodeIdx={selectedNodeIdx}
              focusRequest={focusRequest}
              showExtracted={showExtracted}
              showInferred={showInferred}
              showHyperedges={showHyperedges}
              animatePulses={animatePulses}
              onTogglePulses={() => setAnimatePulses((p) => !p)}
              theme={theme}
              onSelectNode={(idx) => setSelectedNodeIdx(idx)}
            />
          </div>

          <aside
            aria-label="Graph inspector and filters"
            className={cn(
              "flex flex-col border-t lg:border-l lg:border-t-0",
              isDark
                ? "border-[#2a2a4e] bg-[#1a1a2e] text-slate-100 on-dark"
                : "border-border-subtle bg-surface-muted/60 text-foreground",
            )}
          >
            {/* Node search */}
            <div className={cn("relative border-b p-3", isDark ? "border-[#2a2a4e]" : "border-border-subtle")}>
              <label htmlFor="kmap-search" className="sr-only">
                Search nodes, files, or communities
              </label>
              <div className="relative">
                <Search
                  aria-hidden
                  className={cn(
                    "pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2",
                    isDark ? "text-slate-400" : "text-muted-foreground",
                  )}
                />
                <input
                  id="kmap-search"
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") setQuery("");
                    if (e.key === "Enter" && searchResults[0] !== undefined) jumpToNode(searchResults[0]);
                  }}
                  placeholder="Search 1,706 nodes or files…"
                  className={cn(
                    "w-full rounded-control border py-1.5 pl-8 pr-2.5 text-xs outline-none",
                    isDark
                      ? "border-[#3a3a5e] bg-[#0f0f1a] text-slate-100 placeholder:text-slate-400 focus:border-[#76B7B2]"
                      : "border-border-control bg-surface text-foreground placeholder:text-muted-foreground",
                  )}
                />
              </div>
              {searchResults.length > 0 ? (
                <ul
                  aria-label="Search matches"
                  className={cn(
                    "mt-2 max-h-48 overflow-y-auto rounded-control border p-1",
                    isDark ? "border-[#3a3a5e] bg-[#0f0f1a]" : "border-border-subtle bg-surface",
                  )}
                >
                  {searchResults.map((idx) => {
                    const n = DATA.nodes[idx];
                    if (!n) return null;
                    const comm = communityMap.get(n.c);
                    return (
                      <li key={n.id}>
                        <button
                          type="button"
                          onClick={() => jumpToNode(idx)}
                          className={cn(
                            "flex w-full items-center justify-between gap-2 rounded-control px-2 py-1.5 text-left text-xs",
                            isDark ? "hover:bg-[#2a2a4e]" : "hover:bg-surface-muted",
                          )}
                        >
                          <span className="flex min-w-0 items-center gap-2">
                            <span aria-hidden className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: comm?.color ?? "#4E79A7" }} />
                            <span className="truncate font-medium">{n.l}</span>
                          </span>
                          <span className={cn("tabular shrink-0 text-[11px]", isDark ? "text-slate-400" : "text-muted-foreground")}>
                            {n.d}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              ) : null}
            </div>

            {/* Selected Node Inspector */}
            <div className={cn("border-b p-3", isDark ? "border-[#2a2a4e]" : "border-border-subtle")}>
              <h2 className={cn("text-[11px] font-semibold uppercase tracking-wider", isDark ? "text-slate-300" : "text-muted-foreground")}>
                Node inspector
              </h2>
              {selectedNode ? (
                <div className="mt-2 space-y-2 text-xs">
                  <p className="font-semibold text-sm break-words">{selectedNode.l}</p>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {selectedCommunity ? (
                      <span
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-control border px-2 py-0.5 text-[11px]",
                          isDark ? "border-[#3a3a5e] bg-[#0f0f1a]" : "border-border-subtle bg-surface",
                        )}
                      >
                        <span aria-hidden className="size-2 rounded-full" style={{ backgroundColor: selectedCommunity.color }} />
                        {shortNodeLabel(selectedCommunity.name, 26)}
                      </span>
                    ) : null}
                    <span
                      className={cn(
                        "rounded-control px-1.5 py-0.5 text-[11px] font-medium",
                        isDark ? "bg-[#26294b] text-sky-200" : "bg-target-a-tint text-target-a",
                      )}
                    >
                      {selectedNode.ft} · {selectedNode.d} links
                    </span>
                  </div>
                  {selectedNode.sf ? (
                    <p className={cn("font-mono text-[11px] break-all", isDark ? "text-sky-300" : "text-target-a")}>
                      {selectedNode.sf}
                      {selectedNode.sl ? `:${selectedNode.sl}` : ""}
                    </p>
                  ) : null}
                  {selectedNeighbors.length > 0 ? (
                    <div>
                      <p className={cn("mb-1 text-[11px] font-medium", isDark ? "text-slate-300" : "text-muted-foreground")}>
                        Connected neighbors ({selectedNeighbors.length})
                      </p>
                      <ul className="max-h-32 space-y-1 overflow-y-auto pr-1">
                        {selectedNeighbors.slice(0, 18).map((nb, i) => {
                          const target = DATA.nodes[nb.nodeIdx];
                          if (!target) return null;
                          return (
                            <li key={`${nb.nodeIdx}-${i}`}>
                              <button
                                type="button"
                                onClick={() => jumpToNode(nb.nodeIdx)}
                                className={cn(
                                  "flex w-full items-center justify-between gap-2 rounded-control border-l-2 px-2 py-1 text-left text-[11px]",
                                  isDark
                                    ? "border-slate-500 bg-[#13162b] hover:bg-[#2a2a4e]"
                                    : "border-border-control bg-surface hover:bg-surface-muted",
                                )}
                              >
                                <span className="truncate font-medium">{target.l}</span>
                                <span className={cn("shrink-0 text-[10px]", isDark ? "text-slate-300" : "text-muted-foreground")}>
                                  {nb.relation}
                                </span>
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  ) : null}
                </div>
              ) : (
                <p className={cn("mt-2 text-xs italic", isDark ? "text-slate-400" : "text-muted-foreground")}>
                  Click any node on the canvas to inspect its file, links, and neighbors.
                </p>
              )}
            </div>

            {/* Layer toggles */}
            <div className={cn("border-b p-3", isDark ? "border-[#2a2a4e]" : "border-border-subtle")}>
              <p className={cn("mb-2 text-[11px] font-semibold uppercase tracking-wider", isDark ? "text-slate-300" : "text-muted-foreground")}>
                Layers
              </p>
              <div className="grid grid-cols-2 gap-1.5 text-xs">
                <label className="flex min-h-6 items-center gap-1.5 cursor-pointer">
                  <input className="size-4" type="checkbox" checked={showExtracted} onChange={(e) => setShowExtracted(e.target.checked)} />
                  <span>Extracted (94%)</span>
                </label>
                <label className="flex min-h-6 items-center gap-1.5 cursor-pointer">
                  <input className="size-4" type="checkbox" checked={showInferred} onChange={(e) => setShowInferred(e.target.checked)} />
                  <span>Inferred (6%)</span>
                </label>
                <label className="flex min-h-6 items-center gap-1.5 cursor-pointer">
                  <input className="size-4" type="checkbox" checked={showHyperedges} onChange={(e) => setShowHyperedges(e.target.checked)} />
                  <span>Hyperedge hulls</span>
                </label>
                <label className="flex min-h-6 items-center gap-1.5 cursor-pointer">
                  <input className="size-4" type="checkbox" checked={animatePulses} onChange={(e) => setAnimatePulses(e.target.checked)} />
                  <span>Signal pulses</span>
                </label>
              </div>
            </div>

            {/* Communities filter */}
            <div className="flex min-h-0 flex-1 flex-col p-3">
              <div className="mb-2 flex items-center justify-between gap-2">
                <h2 className={cn("text-[11px] font-semibold uppercase tracking-wider", isDark ? "text-slate-300" : "text-muted-foreground")}>
                  Communities ({enabledCommunities.size}/{DATA.communities.length})
                </h2>
                <div className="flex items-center gap-1 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setEnabledCommunities(new Set(DATA.communities.map((c) => c.id)))}
                    className="inline-flex min-h-6 min-w-7 items-center justify-center rounded-control px-1.5 underline hover:no-underline"
                  >
                    All
                  </button>
                  <span aria-hidden>·</span>
                  <button
                    type="button"
                    onClick={() => setEnabledCommunities(new Set())}
                    className="inline-flex min-h-6 min-w-7 items-center justify-center rounded-control px-1.5 underline hover:no-underline"
                  >
                    None
                  </button>
                </div>
              </div>
              <label htmlFor="kmap-comm-filter" className="sr-only">
                Filter communities list
              </label>
              <input
                id="kmap-comm-filter"
                type="search"
                value={commFilter}
                onChange={(e) => setCommFilter(e.target.value)}
                placeholder="Filter communities…"
                className={cn(
                  "mb-2 w-full rounded-control border px-2 py-1 text-xs outline-none",
                  isDark
                    ? "border-[#3a3a5e] bg-[#0f0f1a] text-slate-100 placeholder:text-slate-400"
                    : "border-border-control bg-surface text-foreground",
                )}
              />
              <ul className="max-h-56 space-y-1 overflow-y-auto pr-1 text-xs lg:max-h-64">
                {filteredCommunities.map((c) => (
                  <li key={c.id} className="flex items-center justify-between gap-2">
                    <label className="flex min-h-6 min-w-0 flex-1 cursor-pointer items-center gap-2 py-0.5">
                      <input
                        className="size-4 shrink-0"
                        type="checkbox"
                        checked={enabledCommunities.has(c.id)}
                        onChange={() => toggleCommunity(c.id)}
                      />
                      <span aria-hidden className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: c.color }} />
                      <span className="truncate">{c.name}</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => focusSingleCommunity(c.id)}
                      aria-label={`${c.count} nodes — isolate community ${c.name}`}
                      className={cn(
                        "tabular inline-flex min-h-6 min-w-7 shrink-0 items-center justify-center rounded-control px-1.5 text-[11px]",
                        isDark ? "text-slate-300 hover:bg-[#2a2a4e]" : "text-muted-foreground hover:bg-surface",
                      )}
                    >
                      {c.count}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        </div>
      ) : null}

      {view === "ring" ? (
        <ClusterRing
          data={DATA}
          communityMap={communityMap}
          onFocusCommunity={focusSingleCommunity}
          onSelectNode={jumpToNode}
        />
      ) : null}

      {view === "tree" ? <TreeExplorer data={DATA} onSelectNode={jumpToNode} /> : null}

      {view === "report" ? (
        <div className="grid grid-cols-1 gap-6 p-4 sm:p-6 lg:grid-cols-2">
          <section className="rounded-card border border-border-subtle bg-background p-5 space-y-3">
            <h2 className="text-lg font-semibold">God nodes (top connected abstractions)</h2>
            <p className="text-sm text-muted-foreground">
              Click any hub to jump directly to its neighborhood in the live network canvas.
            </p>
            <ol className="space-y-1.5">
              {DATA.nodes.slice(0, 12).map((n, idx) => {
                const comm = communityMap.get(n.c);
                return (
                  <li key={n.id}>
                    <button
                      type="button"
                      onClick={() => jumpToNode(idx)}
                      className="flex w-full items-center justify-between gap-3 rounded-control border border-border-subtle bg-surface px-3 py-2 text-left text-sm hover:border-border-control hover:bg-surface-muted"
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        <span aria-hidden className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: comm?.color ?? "#4E79A7" }} />
                        <span className="font-medium break-words">{n.l}</span>
                      </span>
                      <span className="tabular shrink-0 text-xs font-semibold text-target-a">{n.d} edges</span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </section>

          <div className="space-y-6">
            <section className="rounded-card border border-border-subtle bg-background p-5 space-y-3">
              <h2 className="text-lg font-semibold">Surprising cross-layer connections</h2>
              <ul className="space-y-2 text-sm">
                {DATA.surprising.map((s, idx) => (
                  <li key={idx} className="rounded-control border border-border-subtle bg-surface p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-medium">
                        {s.fromLabel} <span className="text-muted-foreground">→</span> {s.toLabel}
                      </span>
                      <span className="rounded-control bg-target-a-tint px-1.5 py-0.5 text-[11px] font-semibold text-target-a">
                        {s.relation} · {s.confidence}
                      </span>
                    </div>
                    <p className="mt-1 font-mono text-xs text-muted-foreground break-all">
                      {s.fromFile} → {s.toFile}
                    </p>
                    {s.toIdx >= 0 ? (
                      <button
                        type="button"
                        onClick={() => jumpToNode(s.toIdx)}
                        className="mt-1.5 text-xs font-medium text-target-a underline hover:no-underline"
                      >
                        Locate {s.toLabel} in graph
                      </button>
                    ) : null}
                  </li>
                ))}
              </ul>
            </section>

            <section className="rounded-card border border-border-subtle bg-background p-5 space-y-3">
              <h2 className="text-lg font-semibold">Hyperedge group clusters ({DATA.hyperedges.length})</h2>
              <ul className="space-y-1.5 text-xs">
                {DATA.hyperedges.slice(0, 10).map((h) => (
                  <li key={h.id} className="flex items-center justify-between gap-2 rounded-control border border-border-subtle bg-surface px-3 py-2">
                    <span className="font-medium break-words">{h.label}</span>
                    <span className="tabular shrink-0 text-muted-foreground">{h.nodes.length} nodes</span>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </div>
      ) : null}
    </div>
  );
}

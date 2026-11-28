"use client";

import { ChevronDown, ChevronRight } from "lucide-react";
import { useMemo, useState } from "react";
import type { KnowledgeMapDataset } from "@/lib/knowledge-map";

type TreeExplorerProps = {
  data: KnowledgeMapDataset;
  onSelectNode: (idx: number) => void;
};

export function TreeExplorer({ data, onSelectNode }: TreeExplorerProps) {
  const [filter, setFilter] = useState("");
  const [expanded, setExpanded] = useState<Set<number>>(() => new Set(data.communities.slice(0, 4).map((c) => c.id)));

  const grouped = useMemo(() => {
    const byComm = new Map<number, Array<{ idx: number; label: string; sf: string; d: number; ft: string }>>();
    for (let i = 0; i < data.nodes.length; i++) {
      const n = data.nodes[i];
      if (!n) continue;
      let list = byComm.get(n.c);
      if (!list) {
        list = [];
        byComm.set(n.c, list);
      }
      list.push({ idx: i, label: n.l, sf: n.sf, d: n.d, ft: n.ft });
    }
    const q = filter.trim().toLowerCase();
    return data.communities
      .map((c) => {
        const members = byComm.get(c.id) ?? [];
        const filtered = q
          ? members.filter(
              (m) => m.label.toLowerCase().includes(q) || m.sf.toLowerCase().includes(q) || c.name.toLowerCase().includes(q),
            )
          : members;
        return { community: c, members: filtered };
      })
      .filter((g) => g.members.length > 0);
  }, [data, filter]);

  const toggle = (cid: number) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(cid)) next.delete(cid);
      else next.add(cid);
      return next;
    });
  };

  return (
    <div className="space-y-4 p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="flex flex-1 items-center gap-2 text-sm min-w-[220px]">
          <span className="sr-only">Filter communities and nodes</span>
          <input
            type="search"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Filter tree by community, symbol, or file path…"
            className="w-full max-w-md rounded-control border border-border-control bg-surface px-3 py-2 text-sm"
          />
        </label>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setExpanded(new Set(grouped.map((g) => g.community.id)))}
            className="rounded-control border border-border-control bg-surface px-3 py-1.5 text-xs font-medium hover:bg-surface-muted"
          >
            Expand all ({grouped.length})
          </button>
          <button
            type="button"
            onClick={() => setExpanded(new Set())}
            className="rounded-control border border-border-control bg-surface px-3 py-1.5 text-xs font-medium hover:bg-surface-muted"
          >
            Collapse all
          </button>
        </div>
      </div>

      <div className="space-y-2">
        {grouped.map(({ community, members }) => {
          const isOpen = filter.trim().length > 0 || expanded.has(community.id);
          return (
            <section key={community.id} className="rounded-card border border-border-subtle bg-surface">
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => toggle(community.id)}
                className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-surface-muted"
              >
                <span className="flex items-center gap-2.5 font-medium text-sm">
                  {isOpen ? <ChevronDown aria-hidden className="size-4 shrink-0" /> : <ChevronRight aria-hidden className="size-4 shrink-0" />}
                  <span aria-hidden className="size-3 rounded-full shrink-0" style={{ backgroundColor: community.color }} />
                  <span>{community.name}</span>
                </span>
                <span className="tabular text-xs text-muted-foreground shrink-0">{members.length} nodes</span>
              </button>
              {isOpen ? (
                <div className="border-t border-border-subtle px-4 py-3">
                  <ul className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
                    {members.map((m) => (
                      <li key={m.idx}>
                        <button
                          type="button"
                          onClick={() => onSelectNode(m.idx)}
                          className="flex w-full items-start justify-between gap-2 rounded-control border border-border-subtle/80 bg-background px-2.5 py-1.5 text-left text-xs hover:border-border-control hover:bg-surface-muted"
                        >
                          <span className="min-w-0">
                            <span className="block font-medium break-words">{m.label}</span>
                            {m.sf ? <span className="block font-mono text-[11px] text-muted-foreground break-all">{m.sf}</span> : null}
                          </span>
                          <span className="tabular shrink-0 text-[11px] text-muted-foreground">{m.d}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </section>
          );
        })}
      </div>
    </div>
  );
}

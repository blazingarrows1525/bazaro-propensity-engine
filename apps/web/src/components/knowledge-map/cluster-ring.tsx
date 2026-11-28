"use client";

import { useMemo, useState } from "react";
import { shortNodeLabel, type GraphCommunity, type KnowledgeMapDataset } from "@/lib/knowledge-map";
import { cn } from "@/lib/utils";

type ClusterRingProps = {
  data: KnowledgeMapDataset;
  communityMap: Map<number, GraphCommunity>;
  onFocusCommunity: (cid: number) => void;
  onSelectNode: (idx: number) => void;
};

export function ClusterRing({ data, communityMap, onFocusCommunity, onSelectNode }: ClusterRingProps) {
  const [activeCid, setActiveCid] = useState<number | null>(data.communities[0]?.id ?? null);

  const { topComms, chords, posMap, maxNodes } = useMemo(() => {
    const top = data.communities.slice(0, 36);
    const idSet = new Set(top.map((c) => c.id));
    const positions = new Map<number, { x: number; y: number; angle: number }>();
    const cx = 480;
    const cy = 480;
    const r = 245;
    top.forEach((c, i) => {
      const angle = (2 * Math.PI * i) / top.length - Math.PI / 2;
      positions.set(c.id, {
        x: cx + r * Math.cos(angle),
        y: cy + r * Math.sin(angle),
        angle,
      });
    });

    const pairCounts = new Map<string, { a: number; b: number; w: number }>();
    for (const [u, v] of data.edges) {
      const cu = data.nodes[u]?.c;
      const cv = data.nodes[v]?.c;
      if (cu === undefined || cv === undefined || cu === cv) continue;
      if (!idSet.has(cu) || !idSet.has(cv)) continue;
      const key = cu < cv ? `${cu}:${cv}` : `${cv}:${cu}`;
      const cur = pairCounts.get(key);
      if (cur) cur.w += 1;
      else pairCounts.set(key, { a: Math.min(cu, cv), b: Math.max(cu, cv), w: 1 });
    }
    const maxN = Math.max(1, ...top.map((c) => c.count));
    return {
      topComms: top,
      chords: [...pairCounts.values()].sort((a, b) => a.w - b.w),
      posMap: positions,
      maxNodes: maxN,
    };
  }, [data]);

  const activeComm = activeCid !== null ? communityMap.get(activeCid) ?? null : null;
  const activeMembers = useMemo(() => {
    if (activeCid === null) return [];
    return data.nodes
      .map((n, idx) => ({ n, idx }))
      .filter(({ n }) => n.c === activeCid)
      .slice(0, 12);
  }, [data.nodes, activeCid]);

  const activeChords = useMemo(() => {
    if (activeCid === null) return [];
    return chords
      .filter((ch) => ch.a === activeCid || ch.b === activeCid)
      .map((ch) => ({ other: ch.a === activeCid ? ch.b : ch.a, w: ch.w }))
      .sort((a, b) => b.w - a.w)
      .slice(0, 8);
  }, [chords, activeCid]);

  return (
    <div className="grid grid-cols-1 gap-6 p-4 sm:p-6 lg:grid-cols-[1.35fr_1fr]">
      <div className="flex flex-col items-center justify-center rounded-card border border-border-subtle bg-surface p-3">
        <svg viewBox="0 0 960 960" className="w-full max-w-[720px]" role="img" aria-label="Interactive ring of the 36 largest Graphify communities">
          {chords.map((ch) => {
            const pa = posMap.get(ch.a);
            const pb = posMap.get(ch.b);
            if (!pa || !pb) return null;
            const related = activeCid !== null && (ch.a === activeCid || ch.b === activeCid);
            const dimmed = activeCid !== null && !related;
            return (
              <path
                key={`${ch.a}-${ch.b}`}
                d={`M${pa.x.toFixed(1)},${pa.y.toFixed(1)} Q480,480 ${pb.x.toFixed(1)},${pb.y.toFixed(1)}`}
                fill="none"
                stroke={related ? communityMap.get(activeCid ?? 0)?.color ?? "#4f46e5" : "#94a3b8"}
                strokeOpacity={dimmed ? 0.08 : related ? 0.72 : 0.24}
                strokeWidth={related ? Math.min(6, 1.5 + ch.w * 0.45) : Math.min(3.5, 0.8 + ch.w * 0.25)}
              />
            );
          })}
          {topComms.map((c) => {
            const p = posMap.get(c.id);
            if (!p) return null;
            const r = 10 + 13 * Math.sqrt(c.count / maxNodes);
            const isActive = c.id === activeCid;
            const deg = (p.angle * 180) / Math.PI;
            const flip = deg > 90 || deg < -90;
            const labelDist = r + 10;
            const lx = p.x + labelDist * Math.cos(p.angle);
            const ly = p.y + labelDist * Math.sin(p.angle);
            return (
              <g
                key={c.id}
                className="cursor-pointer"
                onClick={() => setActiveCid(c.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setActiveCid(c.id);
                  }
                }}
                tabIndex={0}
                role="button"
                aria-label={`${c.name}, ${c.count} nodes`}
                aria-pressed={isActive}
              >
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={isActive ? r + 4 : r}
                  fill={c.color}
                  stroke={isActive ? "#14213d" : "#ffffff"}
                  strokeWidth={isActive ? 3 : 2}
                />
                <text x={p.x} y={p.y + 4} textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#ffffff">
                  {c.count}
                </text>
                <text
                  x={lx}
                  y={ly}
                  fontSize="11.5"
                  fontWeight={isActive ? "700" : "500"}
                  fill="#14213d"
                  textAnchor={flip ? "end" : "start"}
                  dominantBaseline="middle"
                  transform={`rotate(${flip ? deg + 180 : deg} ${lx} ${ly})`}
                >
                  {shortNodeLabel(c.name, 24)}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="space-y-4">
        {activeComm ? (
          <div className="rounded-card border border-border-subtle bg-surface p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="eyebrow text-muted-foreground">Selected community</p>
                <h3 className="mt-1 text-xl font-semibold flex items-center gap-2">
                  <span aria-hidden className="inline-block size-3.5 rounded-full shrink-0" style={{ backgroundColor: activeComm.color }} />
                  {activeComm.name}
                </h3>
                <p className="mt-1 text-sm text-muted-foreground tabular">{activeComm.count} nodes in this cluster</p>
              </div>
              <button
                type="button"
                onClick={() => onFocusCommunity(activeComm.id)}
                className="rounded-control bg-foreground px-3 py-2 text-xs font-medium text-background hover:bg-[#22325a]"
              >
                Filter in Live Graph
              </button>
            </div>

            <div>
              <p className="eyebrow mb-2 text-muted-foreground">Connected clusters ({activeChords.length})</p>
              <div className="flex flex-wrap gap-1.5">
                {activeChords.map((ch) => {
                  const other = communityMap.get(ch.other);
                  if (!other) return null;
                  return (
                    <button
                      key={ch.other}
                      type="button"
                      onClick={() => setActiveCid(ch.other)}
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-control border border-border-subtle bg-surface-muted px-2.5 py-1 text-xs hover:border-border-control",
                      )}
                    >
                      <span aria-hidden className="size-2 rounded-full" style={{ backgroundColor: other.color }} />
                      <span>{shortNodeLabel(other.name, 22)}</span>
                      <span className="tabular font-semibold text-muted-foreground">({ch.w})</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="eyebrow mb-2 text-muted-foreground">Top hubs in this cluster</p>
              <ul className="space-y-1.5">
                {activeMembers.map(({ n, idx }) => (
                  <li key={n.id}>
                    <button
                      type="button"
                      onClick={() => onSelectNode(idx)}
                      className="flex w-full items-center justify-between gap-2 rounded-control border border-border-subtle px-3 py-1.5 text-left text-xs hover:bg-surface-muted"
                    >
                      <span className="font-medium break-words">{n.l}</span>
                      <span className="tabular shrink-0 text-muted-foreground">{n.d} links</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

"use client";

import { Expand, Minus, Pause, Play, Plus, RotateCcw } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  convexHull,
  shortNodeLabel,
  type GraphCommunity,
  type KnowledgeMapDataset,
  type NeighborInfo,
} from "@/lib/knowledge-map";
import { cn } from "@/lib/utils";

type NetworkCanvasProps = {
  data: KnowledgeMapDataset;
  communityMap: Map<number, GraphCommunity>;
  adjacency: Map<number, NeighborInfo[]>;
  enabledCommunities: Set<number>;
  selectedNodeIdx: number | null;
  focusRequest: { idx: number; nonce: number } | null;
  showExtracted: boolean;
  showInferred: boolean;
  showHyperedges: boolean;
  animatePulses: boolean;
  onTogglePulses: () => void;
  theme: "dark" | "light";
  onSelectNode: (idx: number | null) => void;
};

type ViewTransform = { x: number; y: number; scale: number };

const DEFAULT_PAN: ViewTransform = { x: 0, y: 0, scale: 1 };

export function NetworkCanvas({
  data,
  communityMap,
  adjacency,
  enabledCommunities,
  selectedNodeIdx,
  focusRequest,
  showExtracted,
  showInferred,
  showHyperedges,
  animatePulses,
  onTogglePulses,
  theme,
  onSelectNode,
}: NetworkCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Mutable working coordinates so users can drag nodes interactively without React re-renders.
  const coordsRef = useRef<Float32Array>(new Float32Array(0));
  useEffect(() => {
    const arr = new Float32Array(data.nodes.length * 2);
    for (let i = 0; i < data.nodes.length; i++) {
      const n = data.nodes[i];
      if (!n) continue;
      arr[i * 2] = n.x;
      arr[i * 2 + 1] = n.y;
    }
    coordsRef.current = arr;
  }, [data.nodes]);

  const transformRef = useRef<ViewTransform>({ ...DEFAULT_PAN });
  const sizeRef = useRef<{ w: number; h: number }>({ w: 900, h: 620 });
  const dragStateRef = useRef<{
    kind: "pan" | "node";
    nodeIdx: number;
    startClientX: number;
    startClientY: number;
    startTx: number;
    startTy: number;
    moved: boolean;
  } | null>(null);

  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [hoverScreen, setHoverScreen] = useState<{ left: number; top: number } | null>(null);
  const [zoomPct, setZoomPct] = useState<number>(100);
  const pulsePhaseRef = useRef<number>(0);

  // Pre-compute top hub indices + cross-hub pulse edges for live motion.
  const { hubSet, pulseEdges } = useMemo(() => {
    const hubs = new Set<number>();
    for (let i = 0; i < Math.min(14, data.nodes.length); i++) hubs.add(i);
    for (const cid of [0, 1, 2, 5, 9]) {
      const idx = data.nodes.findIndex((n) => n.c === cid);
      if (idx >= 0) hubs.add(idx);
    }
    const pulses: Array<[number, number, string]> = [];
    for (const [u, v, inf] of data.edges) {
      if (inf === 1) continue;
      if ((u === 0 || v === 0 || (hubs.has(u) && hubs.has(v))) && pulses.length < 44) {
        const un = data.nodes[u];
        const col = communityMap.get(un?.c ?? 0)?.color ?? "#76B7B2";
        pulses.push([u, v, col]);
      }
    }
    return { hubSet: hubs, pulseEdges: pulses };
  }, [data, communityMap]);

  const activeNeighborhood = useMemo(() => {
    const target = hoveredIdx ?? selectedNodeIdx;
    if (target === null) return null;
    const set = new Set<number>([target]);
    for (const nb of adjacency.get(target) ?? []) set.add(nb.nodeIdx);
    return { center: target, nodes: set };
  }, [hoveredIdx, selectedNodeIdx, adjacency]);

  const computeBaseFit = useCallback((w: number, h: number) => {
    const pad = 36;
    const scale = Math.min((w - pad * 2) / 1000, (h - pad * 2) / 1000);
    const ox = (w - 1000 * scale) / 2;
    const oy = (h - 1000 * scale) / 2;
    return { scale, ox, oy };
  }, []);

  const toScreen = useCallback(
    (wx: number, wy: number) => {
      const { w, h } = sizeRef.current;
      const base = computeBaseFit(w, h);
      const t = transformRef.current;
      const cx = w / 2;
      const cy = h / 2;
      const sx0 = base.ox + wx * base.scale;
      const sy0 = base.oy + wy * base.scale;
      return {
        x: (sx0 - cx) * t.scale + cx + t.x,
        y: (sy0 - cy) * t.scale + cy + t.y,
      };
    },
    [computeBaseFit],
  );

  const toWorld = useCallback(
    (sx: number, sy: number) => {
      const { w, h } = sizeRef.current;
      const base = computeBaseFit(w, h);
      const t = transformRef.current;
      const cx = w / 2;
      const cy = h / 2;
      const sx0 = (sx - cx - t.x) / t.scale + cx;
      const sy0 = (sy - cy - t.y) / t.scale + cy;
      return {
        x: (sx0 - base.ox) / base.scale,
        y: (sy0 - base.oy) / base.scale,
      };
    },
    [computeBaseFit],
  );

  const drawFrame = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const { w, h } = sizeRef.current;
    const dpr = window.devicePixelRatio || 1;
    const targetW = Math.max(1, Math.round(w * dpr));
    const targetH = Math.max(1, Math.round(h * dpr));
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    const isDark = theme === "dark";
    const bg = isDark ? "#0f0f1a" : "#fbfbf8";
    const labelBg = isDark ? "rgba(19, 22, 43, 0.94)" : "rgba(255, 255, 255, 0.95)";
    const labelText = isDark ? "#f8fafc" : "#14213d";
    const coords = coordsRef.current;

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle ambient center glow
    const center = toScreen(500, 500);
    const grad = ctx.createRadialGradient(center.x, center.y, 10, center.x, center.y, Math.min(w, h) * 0.48);
    if (isDark) {
      grad.addColorStop(0, "rgba(37, 46, 94, 0.36)");
      grad.addColorStop(1, "rgba(15, 15, 26, 0)");
    } else {
      grad.addColorStop(0, "rgba(42, 111, 151, 0.08)");
      grad.addColorStop(1, "rgba(251, 251, 248, 0)");
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    const base = computeBaseFit(w, h);
    const t = transformRef.current;
    const effScale = base.scale * t.scale;

    // 1. Hyperedge hulls
    if (showHyperedges && !activeNeighborhood) {
      for (let hi = 0; hi < Math.min(10, data.hyperedges.length); hi++) {
        const hEdge = data.hyperedges[hi];
        if (!hEdge) continue;
        const pts: Array<{ x: number; y: number }> = [];
        for (const nid of hEdge.nodes) {
          const n = data.nodes[nid];
          if (!n || !enabledCommunities.has(n.c)) continue;
          const p = toScreen(coords[nid * 2] ?? n.x, coords[nid * 2 + 1] ?? n.y);
          pts.push(p);
        }
        if (pts.length < 3) continue;
        const hull = convexHull(pts);
        if (hull.length < 3) continue;
        const cxH = hull.reduce((s, p) => s + p.x, 0) / hull.length;
        const cyH = hull.reduce((s, p) => s + p.y, 0) / hull.length;
        ctx.save();
        ctx.beginPath();
        hull.forEach((p, idx) => {
          const ex = cxH + (p.x - cxH) * 1.12;
          const ey = cyH + (p.y - cyH) * 1.12;
          if (idx === 0) ctx.moveTo(ex, ey);
          else ctx.lineTo(ex, ey);
        });
        ctx.closePath();
        ctx.fillStyle = isDark ? "rgba(99, 102, 241, 0.075)" : "rgba(79, 70, 229, 0.05)";
        ctx.strokeStyle = isDark ? "rgba(129, 140, 248, 0.22)" : "rgba(79, 70, 229, 0.18)";
        ctx.lineWidth = 1;
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }

    // 2. Edges
    const focusCenter = activeNeighborhood?.center ?? null;
    for (let ei = 0; ei < data.edges.length; ei++) {
      const edge = data.edges[ei];
      if (!edge) continue;
      const [u, v, inf] = edge;
      if (inf === 1 && !showInferred) continue;
      if (inf === 0 && !showExtracted) continue;
      const nu = data.nodes[u];
      const nv = data.nodes[v];
      if (!nu || !nv || !enabledCommunities.has(nu.c) || !enabledCommunities.has(nv.c)) continue;

      const isFocusedEdge = focusCenter !== null && (u === focusCenter || v === focusCenter);
      if (focusCenter !== null && !isFocusedEdge) {
        ctx.globalAlpha = 0.05;
      } else if (isFocusedEdge) {
        ctx.globalAlpha = 0.85;
      } else {
        ctx.globalAlpha = inf === 1 ? 0.16 : hubSet.has(u) || hubSet.has(v) ? 0.26 : 0.18;
      }

      const pu = toScreen(coords[u * 2] ?? nu.x, coords[u * 2 + 1] ?? nu.y);
      const pv = toScreen(coords[v * 2] ?? nv.x, coords[v * 2 + 1] ?? nv.y);
      const col = inf === 1 ? "#818cf8" : communityMap.get(nu.c)?.color ?? "#76B7B2";

      ctx.beginPath();
      ctx.strokeStyle = col;
      ctx.lineWidth = isFocusedEdge ? 1.8 : inf === 1 ? 0.75 : 0.9;
      ctx.setLineDash(inf === 1 ? [4, 4] : []);
      ctx.moveTo(pu.x, pu.y);
      ctx.lineTo(pv.x, pv.y);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;

    // 3. Live signal pulses along cross-community hub edges
    if (animatePulses && showExtracted) {
      const phase = pulsePhaseRef.current;
      for (let pi = 0; pi < pulseEdges.length; pi++) {
        const pe = pulseEdges[pi];
        if (!pe) continue;
        const [u, v, col] = pe;
        const nu = data.nodes[u];
        const nv = data.nodes[v];
        if (!nu || !nv || !enabledCommunities.has(nu.c) || !enabledCommunities.has(nv.c)) continue;
        if (focusCenter !== null && u !== focusCenter && v !== focusCenter) continue;
        const pu = toScreen(coords[u * 2] ?? nu.x, coords[u * 2 + 1] ?? nu.y);
        const pv = toScreen(coords[v * 2] ?? nv.x, coords[v * 2 + 1] ?? nv.y);
        const progress = (phase + pi * 0.17) % 1;
        const px = pu.x + (pv.x - pu.x) * progress;
        const py = pu.y + (pv.y - pu.y) * progress;
        ctx.beginPath();
        ctx.arc(px, py, 4.5, 0, Math.PI * 2);
        ctx.fillStyle = col;
        ctx.globalAlpha = 0.42;
        ctx.fill();
        ctx.beginPath();
        ctx.arc(px, py, 2, 0, Math.PI * 2);
        ctx.fillStyle = isDark ? "#ffffff" : "#14213d";
        ctx.globalAlpha = 0.92;
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    // 4. Nodes
    const zoomScale = Math.min(1.6, Math.max(0.75, Math.sqrt(t.scale)));
    for (let i = 0; i < data.nodes.length; i++) {
      const n = data.nodes[i];
      if (!n || !enabledCommunities.has(n.c)) continue;
      const p = toScreen(coords[i * 2] ?? n.x, coords[i * 2 + 1] ?? n.y);
      if (p.x < -30 || p.x > w + 30 || p.y < -30 || p.y > h + 30) continue;

      const isCenter = i === hoveredIdx || i === selectedNodeIdx;
      const inNeighborhood = activeNeighborhood ? activeNeighborhood.nodes.has(i) : true;
      const col = communityMap.get(n.c)?.color ?? "#4E79A7";
      const radius = (2.3 + Math.pow(n.d, 0.52) * 1.15) * zoomScale;

      ctx.globalAlpha = inNeighborhood ? 0.96 : 0.14;
      if (isCenter || hubSet.has(i)) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, radius + (isCenter ? 5 : 3), 0, Math.PI * 2);
        ctx.fillStyle = col;
        ctx.globalAlpha = isCenter ? 0.35 : inNeighborhood ? 0.22 : 0.05;
        ctx.fill();
      }

      ctx.globalAlpha = inNeighborhood ? 0.96 : 0.14;
      ctx.beginPath();
      ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
      ctx.fillStyle = col;
      ctx.fill();
      if (isCenter || hubSet.has(i)) {
        ctx.strokeStyle = isDark ? "#ffffff" : "#14213d";
        ctx.lineWidth = isCenter ? 2.2 : 1.1;
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;

    // 5. Collision-free labels for visible top hubs + active node/neighbors
    const labelTargets: number[] = [];
    if (selectedNodeIdx !== null && enabledCommunities.has(data.nodes[selectedNodeIdx]?.c ?? -1)) {
      labelTargets.push(selectedNodeIdx);
    }
    if (hoveredIdx !== null && hoveredIdx !== selectedNodeIdx && enabledCommunities.has(data.nodes[hoveredIdx]?.c ?? -1)) {
      labelTargets.push(hoveredIdx);
    }
    if (activeNeighborhood) {
      let added = 0;
      for (const nb of adjacency.get(activeNeighborhood.center) ?? []) {
        if (added >= 6) break;
        if (enabledCommunities.has(data.nodes[nb.nodeIdx]?.c ?? -1)) {
          labelTargets.push(nb.nodeIdx);
          added++;
        }
      }
    } else {
      for (const hid of hubSet) {
        if (enabledCommunities.has(data.nodes[hid]?.c ?? -1)) labelTargets.push(hid);
      }
      if (effScale > 1.35) {
        for (let i = 0; i < Math.min(45, data.nodes.length); i++) {
          if (!hubSet.has(i) && enabledCommunities.has(data.nodes[i]?.c ?? -1)) labelTargets.push(i);
        }
      }
    }

    const placedBoxes: Array<{ x0: number; y0: number; x1: number; y1: number }> = [];
    ctx.font = "600 11px var(--font-sans), system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    for (const idx of labelTargets) {
      const n = data.nodes[idx];
      if (!n) continue;
      const p = toScreen(coords[idx * 2] ?? n.x, coords[idx * 2 + 1] ?? n.y);
      if (p.x < 40 || p.x > w - 40 || p.y < 30 || p.y > h - 25) continue;

      const text = shortNodeLabel(n.l, 28);
      const tw = ctx.measureText(text).width + 14;
      const th = 20;
      const lx = Math.max(tw / 2 + 8, Math.min(w - tw / 2 - 8, p.x));
      const ly = Math.max(th / 2 + 8, p.y - 16);
      const box = { x0: lx - tw / 2, y0: ly - th / 2, x1: lx + tw / 2, y1: ly + th / 2 };

      const isPriority = idx === selectedNodeIdx || idx === hoveredIdx;
      const collides = placedBoxes.some(
        (b) => !(box.x1 < b.x0 - 4 || box.x0 > b.x1 + 4 || box.y1 < b.y0 - 4 || box.y0 > b.y1 + 4),
      );
      if (collides && !isPriority) continue;
      placedBoxes.push(box);

      const col = communityMap.get(n.c)?.color ?? "#4E79A7";
      ctx.save();
      ctx.fillStyle = labelBg;
      ctx.strokeStyle = isPriority ? (isDark ? "#ffffff" : "#14213d") : col;
      ctx.lineWidth = isPriority ? 1.5 : 1;
      ctx.beginPath();
      ctx.roundRect(box.x0, box.y0, tw, th, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = labelText;
      ctx.fillText(text, lx, ly + 0.5);
      ctx.restore();
    }

    ctx.restore();
  }, [
    theme,
    toScreen,
    computeBaseFit,
    showHyperedges,
    activeNeighborhood,
    data,
    enabledCommunities,
    showInferred,
    showExtracted,
    hubSet,
    communityMap,
    animatePulses,
    pulseEdges,
    hoveredIdx,
    selectedNodeIdx,
    adjacency,
  ]);

  // Resize observer keeps canvas crisp at any container size or 200% zoom.
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        sizeRef.current = { w: rect.width, h: rect.height };
        drawFrame();
      }
    };
    updateSize();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, [drawFrame]);

  // Smooth pan/zoom when user selects a node via search, tree, or neighbor link.
  useEffect(() => {
    if (!focusRequest) return;
    const n = data.nodes[focusRequest.idx];
    if (!n) return;
    const coords = coordsRef.current;
    const wx = coords[focusRequest.idx * 2] ?? n.x;
    const wy = coords[focusRequest.idx * 2 + 1] ?? n.y;
    const { w, h } = sizeRef.current;
    const base = computeBaseFit(w, h);
    const nextScale = Math.max(transformRef.current.scale, 2.2);
    const sx0 = base.ox + wx * base.scale;
    const sy0 = base.oy + wy * base.scale;
    transformRef.current = {
      scale: nextScale,
      x: (w / 2 - sx0) * nextScale,
      y: (h / 2 - sy0) * nextScale,
    };
    setZoomPct(Math.round(nextScale * 100));
    drawFrame();
  }, [focusRequest, data.nodes, computeBaseFit, drawFrame]);

  // Animation loop for live pulses; stops cleanly when paused.
  useEffect(() => {
    drawFrame();
    if (!animatePulses) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      pulsePhaseRef.current = (pulsePhaseRef.current + dt * 0.34) % 1;
      drawFrame();
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [animatePulses, drawFrame]);

  const hitTest = useCallback(
    (clientX: number, clientY: number): { idx: number | null; sx: number; sy: number } => {
      const canvas = canvasRef.current;
      if (!canvas) return { idx: null, sx: 0, sy: 0 };
      const rect = canvas.getBoundingClientRect();
      const sx = clientX - rect.left;
      const sy = clientY - rect.top;
      const coords = coordsRef.current;
      let bestIdx: number | null = null;
      let bestDist = 14;
      for (let i = 0; i < data.nodes.length; i++) {
        const n = data.nodes[i];
        if (!n || !enabledCommunities.has(n.c)) continue;
        const p = toScreen(coords[i * 2] ?? n.x, coords[i * 2 + 1] ?? n.y);
        const dist = Math.hypot(p.x - sx, p.y - sy);
        const hitR = Math.max(8, 4 + Math.pow(n.d, 0.48));
        if (dist <= hitR && dist < bestDist) {
          bestDist = dist;
          bestIdx = i;
        }
      }
      return { idx: bestIdx, sx, sy };
    },
    [data.nodes, enabledCommunities, toScreen],
  );

  const applyZoom = (factor: number) => {
    const t = transformRef.current;
    const nextScale = Math.min(9, Math.max(0.45, t.scale * factor));
    const ratio = nextScale / t.scale;
    transformRef.current = {
      scale: nextScale,
      x: t.x * ratio,
      y: t.y * ratio,
    };
    setZoomPct(Math.round(nextScale * 100));
    drawFrame();
  };

  const resetView = () => {
    transformRef.current = { ...DEFAULT_PAN };
    setZoomPct(100);
    drawFrame();
  };

  const hoveredNode = hoveredIdx !== null ? data.nodes[hoveredIdx] ?? null : null;

  return (
    <div
      ref={containerRef}
      className={cn(
        "relative h-[520px] min-w-0 w-full overflow-hidden lg:h-[650px]",
        theme === "dark" ? "bg-[#0f0f1a] text-slate-100 on-dark" : "bg-[#fbfbf8] text-[#14213d]",
      )}
    >
      <canvas
        ref={canvasRef}
        aria-label="Interactive Graphify knowledge graph canvas"
        className="block h-full w-full cursor-grab touch-none active:cursor-grabbing"
        onPointerDown={(e) => {
          const hit = hitTest(e.clientX, e.clientY);
          e.currentTarget.setPointerCapture(e.pointerId);
          dragStateRef.current = {
            kind: hit.idx !== null ? "node" : "pan",
            nodeIdx: hit.idx ?? -1,
            startClientX: e.clientX,
            startClientY: e.clientY,
            startTx: transformRef.current.x,
            startTy: transformRef.current.y,
            moved: false,
          };
        }}
        onPointerMove={(e) => {
          const ds = dragStateRef.current;
          if (ds) {
            const dx = e.clientX - ds.startClientX;
            const dy = e.clientY - ds.startClientY;
            if (Math.hypot(dx, dy) > 3) ds.moved = true;
            if (ds.kind === "pan") {
              transformRef.current.x = ds.startTx + dx;
              transformRef.current.y = ds.startTy + dy;
              drawFrame();
            } else if (ds.nodeIdx >= 0) {
              const canvas = canvasRef.current;
              if (canvas) {
                const rect = canvas.getBoundingClientRect();
                const world = toWorld(e.clientX - rect.left, e.clientY - rect.top);
                const coords = coordsRef.current;
                const oldX = coords[ds.nodeIdx * 2] ?? world.x;
                const oldY = coords[ds.nodeIdx * 2 + 1] ?? world.y;
                const ddx = world.x - oldX;
                const ddy = world.y - oldY;
                coords[ds.nodeIdx * 2] = world.x;
                coords[ds.nodeIdx * 2 + 1] = world.y;
                // Gentle neighbor spring pull so dragging feels alive.
                for (const nb of adjacency.get(ds.nodeIdx) ?? []) {
                  coords[nb.nodeIdx * 2] = (coords[nb.nodeIdx * 2] ?? 0) + ddx * 0.16;
                  coords[nb.nodeIdx * 2 + 1] = (coords[nb.nodeIdx * 2 + 1] ?? 0) + ddy * 0.16;
                }
                drawFrame();
              }
            }
            return;
          }
          const hit = hitTest(e.clientX, e.clientY);
          setHoveredIdx(hit.idx);
          setHoverScreen(
            hit.idx !== null
              ? { left: Math.min(sizeRef.current.w - 270, Math.max(12, hit.sx + 14)), top: Math.max(12, hit.sy - 12) }
              : null,
          );
        }}
        onPointerUp={(e) => {
          const ds = dragStateRef.current;
          dragStateRef.current = null;
          if (ds && !ds.moved) {
            const hit = hitTest(e.clientX, e.clientY);
            onSelectNode(hit.idx);
          }
        }}
        onPointerLeave={() => {
          setHoveredIdx(null);
          setHoverScreen(null);
        }}
        onWheel={(e) => {
          e.preventDefault();
          applyZoom(e.deltaY < 0 ? 1.15 : 0.87);
        }}
      />

      {/* Top-left live status badge */}
      <div className="pointer-events-none absolute left-3 top-3 flex flex-wrap items-center gap-2">
        <span
          className={cn(
            "inline-flex items-center gap-2 rounded-control border px-2.5 py-1 text-xs font-medium backdrop-blur-sm",
            theme === "dark"
              ? "border-[#2f6f4e]/80 bg-[#13202e]/90 text-[#d8f3e3]"
              : "border-success/40 bg-success-tint/95 text-success",
          )}
        >
          <span aria-hidden className={cn("size-2 rounded-full", animatePulses ? "animate-pulse bg-emerald-400" : "bg-emerald-600")} />
          Live Graph · {data.meta.nodeCount.toLocaleString("en-US")} nodes
        </span>
        <span
          className={cn(
            "hidden rounded-control border px-2.5 py-1 text-xs sm:inline-flex",
            theme === "dark" ? "border-[#2a2a4e] bg-[#1a1a2e]/85 text-slate-300" : "border-border-subtle bg-surface/90 text-muted-foreground",
          )}
        >
          Drag nodes or background · Scroll to zoom · Click a node to inspect
        </span>
      </div>

      {/* Bottom-left zoom & motion controls */}
      <div
        role="group"
        aria-label="Graph view controls"
        className={cn(
          "absolute bottom-3 left-3 flex flex-wrap items-center gap-1 rounded-control border p-1 backdrop-blur-sm",
          theme === "dark" ? "border-[#2a2a4e] bg-[#1a1a2e]/90" : "border-border-subtle bg-surface/95",
        )}
      >
        <button
          type="button"
          onClick={() => applyZoom(1.25)}
          aria-label="Zoom in"
          className={cn(
            "inline-flex size-8 items-center justify-center rounded-control text-xs font-medium",
            theme === "dark" ? "hover:bg-[#2a2a4e]" : "hover:bg-surface-muted",
          )}
        >
          <Plus aria-hidden className="size-4" />
        </button>
        <button
          type="button"
          onClick={() => applyZoom(0.8)}
          aria-label="Zoom out"
          className={cn(
            "inline-flex size-8 items-center justify-center rounded-control text-xs font-medium",
            theme === "dark" ? "hover:bg-[#2a2a4e]" : "hover:bg-surface-muted",
          )}
        >
          <Minus aria-hidden className="size-4" />
        </button>
        <span className="tabular px-1.5 text-xs opacity-80">{zoomPct}%</span>
        <button
          type="button"
          onClick={resetView}
          aria-label="Fit graph to view"
          className={cn(
            "inline-flex h-8 items-center gap-1 rounded-control px-2 text-xs font-medium",
            theme === "dark" ? "hover:bg-[#2a2a4e]" : "hover:bg-surface-muted",
          )}
        >
          <Expand aria-hidden className="size-3.5" /> Fit
        </button>
        <button
          type="button"
          onClick={() => {
            for (let i = 0; i < data.nodes.length; i++) {
              const n = data.nodes[i];
              if (!n) continue;
              coordsRef.current[i * 2] = n.x;
              coordsRef.current[i * 2 + 1] = n.y;
            }
            resetView();
          }}
          aria-label="Reset layout positions"
          className={cn(
            "inline-flex h-8 items-center gap-1 rounded-control px-2 text-xs font-medium",
            theme === "dark" ? "hover:bg-[#2a2a4e]" : "hover:bg-surface-muted",
          )}
        >
          <RotateCcw aria-hidden className="size-3.5" /> Reset layout
        </button>
        <button
          type="button"
          aria-pressed={!animatePulses}
          onClick={onTogglePulses}
          className={cn(
            "inline-flex h-8 items-center gap-1 rounded-control px-2 text-xs font-medium",
            theme === "dark" ? "hover:bg-[#2a2a4e]" : "hover:bg-surface-muted",
          )}
        >
          {animatePulses ? <Pause aria-hidden className="size-3.5" /> : <Play aria-hidden className="size-3.5" />}
          {animatePulses ? "Pause pulses" : "Play pulses"}
        </button>
      </div>

      {/* Hover tooltip */}
      {hoveredNode && hoverScreen ? (
        <div
          className={cn(
            "pointer-events-none absolute z-20 max-w-[260px] rounded-control border px-3 py-2 text-xs shadow-lg",
            theme === "dark" ? "border-[#3b4275] bg-[#14172b]/95 text-slate-100" : "border-border-subtle bg-surface/95 text-[#14213d]",
          )}
          style={{
            left: hoverScreen.left,
            top: hoverScreen.top,
          }}
        >
          <p className="font-semibold break-words">{hoveredNode.l}</p>
          <p className={cn("mt-0.5", theme === "dark" ? "text-slate-300" : "text-muted-foreground")}>
            {communityMap.get(hoveredNode.c)?.name ?? "Cluster"} · {hoveredNode.d} links
          </p>
          {hoveredNode.sf ? (
            <p className={cn("mt-0.5 font-mono text-[11px] break-all", theme === "dark" ? "text-sky-300" : "text-target-a")}>
              {hoveredNode.sf}
              {hoveredNode.sl ? `:${hoveredNode.sl}` : ""}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

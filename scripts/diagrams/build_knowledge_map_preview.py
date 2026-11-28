"""Render a static, dark-mode network preview matching docs/knowledge-map/graph.html.

Reads docs/knowledge-map/graph.json (and node community colours from graph.html)
and renders docs/knowledge-map/knowledge-map-network.png so visitors opening the
repository on GitHub see the Graphify network visually right in README.md.

Run:  python -I scripts/diagrams/build_knowledge_map_preview.py
"""
from __future__ import annotations

import json
import math
import re
from collections import Counter, defaultdict
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.patches as mpatches
import matplotlib.pyplot as plt
from matplotlib.collections import LineCollection
import networkx as nx
import numpy as np

ROOT = Path(__file__).resolve().parents[2]
MAP_DIR = ROOT / "docs/knowledge-map"
GRAPH_JSON = MAP_DIR / "graph.json"
GRAPH_HTML = MAP_DIR / "graph.html"
OUT_PNG = MAP_DIR / "knowledge-map-network.png"

PALETTE = [
    "#4E79A7", "#F28E2B", "#E15759", "#76B7B2", "#59A14F",
    "#EDC948", "#B07AA1", "#FF9DA7", "#9C755F", "#BAB0AC",
]


def _convex_hull(points: list[tuple[float, float]]) -> list[tuple[float, float]]:
    """Andrew's monotone chain convex hull (matches graph.html)."""
    pts = sorted(set(points))
    if len(pts) < 3:
        return pts

    def cross(o, a, b):
        return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])

    lower: list[tuple[float, float]] = []
    for p in pts:
        while len(lower) >= 2 and cross(lower[-2], lower[-1], p) <= 0:
            lower.pop()
        lower.append(p)
    upper: list[tuple[float, float]] = []
    for p in reversed(pts):
        while len(upper) >= 2 and cross(upper[-2], upper[-1], p) <= 0:
            upper.pop()
        upper.append(p)
    return lower[:-1] + upper[:-1]


def _load_html_colors() -> dict[str, str]:
    text = GRAPH_HTML.read_text(encoding="utf-8")
    m = re.search(r"const RAW_NODES = (\[.*?\]);", text)
    if not m:
        return {}
    raw = json.loads(m.group(1))
    return {
        n["id"]: n.get("color", {}).get("background", PALETTE[n.get("community", 0) % len(PALETTE)])
        for n in raw
    }


def _short_label(label: str, max_len: int = 34) -> str:
    label = label.replace("Bug-fix register: frontend audit 2026-11-26", "Bug-fix register (2026-11-26)")
    label = label.replace("Frontend inventory and architecture map (Phase 1)", "Frontend file inventory (Phase 1)")
    label = label.replace("Initial Risk and Issue Register (Phases 0-2)", "Initial Risk Register (Phases 0-2)")
    label = label.replace("Frontend Architecture Decision Records", "Frontend ADRs")
    label = label.replace("Bazaro frontend and system walkthrough guide", "Frontend Walkthrough Guide")
    label = label.replace("Data Exposure Audit (Phases 6 and 7)", "Data Exposure Audit")
    label = label.replace("Project README (introduction)", "Project README")
    if len(label) <= max_len:
        return label
    return label[: max_len - 1].rstrip() + "…"


def _compute_layout(nodes: list[dict], links: list[dict]) -> dict[str, tuple[float, float]]:
    G = nx.Graph()
    comm_of: dict[str, int] = {}
    for n in nodes:
        nid = n["id"]
        cid = int(n.get("community", 0))
        comm_of[nid] = cid
        G.add_node(nid, community=cid)
    for e in links:
        u, v = e["source"], e["target"]
        if u != v and u in comm_of and v in comm_of:
            same = comm_of[u] == comm_of[v]
            G.add_edge(u, v, weight=2.4 if same else 0.35)

    # Community meta-graph to arrange clusters cleanly
    comm_nodes: dict[int, list[str]] = defaultdict(list)
    for nid, cid in comm_of.items():
        comm_nodes[cid].append(nid)

    meta = nx.Graph()
    for cid, members in comm_nodes.items():
        meta.add_node(cid, size=len(members))
    inter_weights: Counter[tuple[int, int]] = Counter()
    for u, v in G.edges():
        cu, cv = comm_of[u], comm_of[v]
        if cu != cv:
            pair = (min(cu, cv), max(cu, cv))
            inter_weights[pair] += 1
    for (cu, cv), w in inter_weights.items():
        meta.add_edge(cu, cv, weight=min(6.0, math.sqrt(w)))

    # Place largest connected meta-component at center, isolated communities on outer ring
    meta_comps = sorted(nx.connected_components(meta), key=len, reverse=True)
    main_meta = meta.subgraph(meta_comps[0])
    meta_pos = nx.spring_layout(main_meta, k=1.35, iterations=250, seed=42, weight="weight")

    # Normalize main meta positions to [-0.72, 0.72]
    xs = [p[0] for p in meta_pos.values()]
    ys = [p[1] for p in meta_pos.values()]
    rx = max(max(xs) - min(xs), 1e-6)
    ry = max(max(ys) - min(ys), 1e-6)
    cx_m = (max(xs) + min(xs)) / 2
    cy_m = (max(ys) + min(ys)) / 2
    for cid in meta_pos:
        meta_pos[cid] = np.array([
            (meta_pos[cid][0] - cx_m) / (rx * 0.72),
            (meta_pos[cid][1] - cy_m) / (ry * 0.72),
        ])

    isolated_cids = [cid for comp in meta_comps[1:] for cid in comp]
    isolated_cids.sort(key=lambda c: -len(comm_nodes[c]))
    for idx, cid in enumerate(isolated_cids):
        angle = 2.0 * math.pi * idx / max(len(isolated_cids), 1) + 0.35
        rad = 0.94 + 0.05 * (idx % 2)
        meta_pos[cid] = np.array([rad * math.cos(angle), rad * math.sin(angle)])

    # Seed node coordinates around community centroid using golden-angle spiral (like graph.html)
    deg = dict(G.degree())
    seed_pos: dict[str, np.ndarray] = {}
    for cid, members in comm_nodes.items():
        members_sorted = sorted(members, key=lambda nid: (-deg.get(nid, 0), nid))
        center = meta_pos[cid]
        spread = 0.022 * math.sqrt(max(len(members_sorted), 1))
        for i, nid in enumerate(members_sorted):
            if i == 0:
                seed_pos[nid] = center.copy()
            else:
                theta = i * 2.399963229728653
                r = spread * math.sqrt(i / len(members_sorted))
                seed_pos[nid] = center + np.array([r * math.cos(theta), r * math.sin(theta)])

    # Refine nodes inside main component while keeping isolated communities compact
    pos = nx.spring_layout(
        G,
        pos=seed_pos,
        k=0.042,
        iterations=55,
        seed=42,
        weight="weight",
        fixed=[nid for cid in isolated_cids for nid in comm_nodes[cid]],
    )
    return {nid: (float(xy[0]), float(xy[1])) for nid, xy in pos.items()}


def _place_labels_collision_free(
    hubs: list[dict],
    pos: dict[str, tuple[float, float]],
    xlim: tuple[float, float],
    ylim: tuple[float, float],
) -> list[tuple[dict, float, float, float, float]]:
    """Greedy box-repulsion placement for hub pill labels."""
    xspan = xlim[1] - xlim[0]
    yspan = ylim[1] - ylim[0]
    placed: list[tuple[float, float, float, float]] = []
    results: list[tuple[dict, float, float, float, float]] = []

    # Candidate angle offsets in data coordinates
    angles = [0.0, 0.6, -0.6, 1.2, -1.2, 2.0, -2.0, 2.7, -2.7, math.pi]
    radii = [0.045, 0.075, 0.11, 0.145, 0.185]

    for h in hubs:
        nid = h["id"]
        nx0, ny0 = pos[nid]
        txt = _short_label(h["label"], 30)
        bw = (0.0115 * len(txt) + 0.03) * xspan * 0.5
        bh = 0.034 * yspan

        best_xy = None
        best_score = float("inf")
        for r in radii:
            for a in angles:
                lx = nx0 + r * xspan * math.cos(a)
                ly = ny0 + r * yspan * math.sin(a)
                x0, x1 = lx - bw / 2, lx + bw / 2
                y0, y1 = ly - bh / 2, ly + bh / 2
                # Stay safely inside graph viewport (below title header, away from edges)
                if x0 < xlim[0] + 0.025 * xspan or x1 > xlim[1] - 0.025 * xspan:
                    continue
                if y0 < ylim[0] + 0.03 * yspan or y1 > ylim[1] - 0.13 * yspan:
                    continue

                overlap_area = 0.0
                for px0, py0, px1, py1 in placed:
                    ox = max(0.0, min(x1, px1) - max(x0, px0))
                    oy = max(0.0, min(y1, py1) - max(y0, py0))
                    overlap_area += ox * oy

                # Prefer staying close to node and not sitting directly on top of another hub node
                node_penalty = 0.0
                for oh in hubs:
                    onx, ony = pos[oh["id"]]
                    if x0 - 0.01 * xspan <= onx <= x1 + 0.01 * xspan and y0 - 0.01 * yspan <= ony <= y1 + 0.01 * yspan:
                        node_penalty += 0.02

                score = overlap_area * 1000.0 + node_penalty + r
                if score < best_score:
                    best_score = score
                    best_xy = (lx, ly, x0, y0, x1, y1)
                if overlap_area == 0.0 and node_penalty == 0.0:
                    break
            if best_score == r:
                break

        if best_xy is not None:
            lx, ly, x0, y0, x1, y1 = best_xy
            placed.append((x0, y0, x1, y1))
            results.append((h, nx0, ny0, lx, ly))

    return results


def build() -> None:
    graph = json.loads(GRAPH_JSON.read_text(encoding="utf-8"))
    nodes: list[dict] = graph["nodes"]
    links: list[dict] = graph["links"]
    hyperedges: list[dict] = graph.get("hyperedges", [])
    html_colors = _load_html_colors()

    deg: Counter[str] = Counter()
    for e in links:
        if e["source"] != e["target"]:
            deg[e["source"]] += 1
            deg[e["target"]] += 1

    comm_counts: Counter[int] = Counter()
    comm_names: dict[int, str] = {}
    comm_colors: dict[int, str] = {}
    node_color: dict[str, str] = {}
    for n in nodes:
        nid = n["id"]
        cid = int(n.get("community", 0))
        comm_counts[cid] += 1
        comm_names[cid] = n.get("community_name", f"Community {cid}")
        col = html_colors.get(nid, PALETTE[cid % len(PALETTE)])
        comm_colors[cid] = col
        node_color[nid] = col

    pos = _compute_layout(nodes, links)
    xs = [p[0] for p in pos.values()]
    ys = [p[1] for p in pos.values()]
    pad_x = (max(xs) - min(xs)) * 0.07
    pad_y = (max(ys) - min(ys)) * 0.08
    xlim = (min(xs) - pad_x, max(xs) + pad_x)
    ylim = (min(ys) - pad_y * 0.85, max(ys) + pad_y * 1.95)

    # Top hubs for glowing highlight + callouts (top 10 overall + top hub of core Python clusters)
    hub_candidates = sorted(nodes, key=lambda n: (-deg[n["id"]], n["id"]))
    selected_hubs = list(hub_candidates[:10])
    selected_ids = {h["id"] for h in selected_hubs}
    for cid in (0, 1, 2, 5, 9):
        c_nodes = [n for n in nodes if int(n.get("community", -1)) == cid]
        c_nodes.sort(key=lambda n: (-deg[n["id"]], n["id"]))
        if c_nodes and c_nodes[0]["id"] not in selected_ids:
            selected_hubs.append(c_nodes[0])
            selected_ids.add(c_nodes[0]["id"])
    top_hubs = selected_hubs
    top_hub_ids = selected_ids

    # Canvas matching graph.html dark palette
    bg = "#0f0f1a"
    panel_bg = "#1a1a2e"
    border_col = "#2a2a4e"

    fig = plt.figure(figsize=(16, 9), dpi=150, facecolor=bg)
    ax = fig.add_axes([0.0, 0.0, 0.74, 1.0], facecolor=bg)
    ax.set_xlim(*xlim)
    ax.set_ylim(*ylim)
    ax.axis("off")

    # Subtle ambient glow behind graph center
    cx0 = (xlim[0] + xlim[1]) / 2
    cy0 = (ylim[0] + ylim[1]) / 2 - 0.05 * (ylim[1] - ylim[0])
    for rad_frac, alpha in [(0.42, 0.14), (0.28, 0.16), (0.16, 0.18)]:
        ell = mpatches.Ellipse(
            (cx0, cy0),
            width=(xlim[1] - xlim[0]) * rad_frac * 2,
            height=(ylim[1] - ylim[0]) * rad_frac * 2,
            facecolor="#1b1f3b",
            edgecolor="none",
            alpha=alpha,
            zorder=0,
        )
        ax.add_patch(ell)

    # Hyperedge convex hulls (matching graph.html's afterDrawing)
    for h in sorted(hyperedges, key=lambda x: -len(x.get("nodes", [])))[:9]:
        pts = [pos[nid] for nid in h.get("nodes", []) if nid in pos]
        if len(pts) < 3:
            continue
        hull = _convex_hull(pts)
        if len(hull) < 3:
            continue
        hcx = sum(p[0] for p in hull) / len(hull)
        hcy = sum(p[1] for p in hull) / len(hull)
        expanded = [(hcx + (p[0] - hcx) * 1.12, hcy + (p[1] - hcy) * 1.12) for p in hull]
        poly = mpatches.Polygon(
            expanded,
            closed=True,
            facecolor="#6366f1",
            edgecolor="#818cf8",
            linewidth=1.1,
            alpha=0.075,
            zorder=1,
        )
        ax.add_patch(poly)
        poly_edge = mpatches.Polygon(
            expanded,
            closed=True,
            facecolor="none",
            edgecolor="#6366f1",
            linewidth=0.9,
            alpha=0.22,
            zorder=1,
        )
        ax.add_patch(poly_edge)

    # Edges split into INFERRED (dashed) and EXTRACTED (solid)
    inferred_segs, inferred_cols = [], []
    extracted_segs, extracted_cols = [], []
    hub_segs, hub_cols = [], []

    for e in links:
        u, v = e["source"], e["target"]
        if u == v or u not in pos or v not in pos:
            continue
        seg = (pos[u], pos[v])
        if e.get("confidence") == "INFERRED":
            inferred_segs.append(seg)
            inferred_cols.append("#7c83db")
        elif u in top_hub_ids or v in top_hub_ids:
            hub_segs.append(seg)
            hub_cols.append(node_color[u if u in top_hub_ids else v])
        else:
            extracted_segs.append(seg)
            extracted_cols.append(node_color[u])

    if inferred_segs:
        ax.add_collection(LineCollection(
            inferred_segs, colors=inferred_cols, linewidths=0.55, linestyles="dashed", alpha=0.14, zorder=2
        ))
    if extracted_segs:
        ax.add_collection(LineCollection(
            extracted_segs, colors=extracted_cols, linewidths=0.65, alpha=0.17, zorder=2
        ))
    if hub_segs:
        ax.add_collection(LineCollection(
            hub_segs, colors=hub_cols, linewidths=0.9, alpha=0.27, zorder=3
        ))

    # Nodes
    node_x = [pos[n["id"]][0] for n in nodes]
    node_y = [pos[n["id"]][1] for n in nodes]
    node_c = [node_color[n["id"]] for n in nodes]
    node_s = [10.0 + 3.8 * (deg[n["id"]] ** 0.72) for n in nodes]
    ax.scatter(node_x, node_y, s=node_s, c=node_c, edgecolors=bg, linewidths=0.45, alpha=0.92, zorder=4)

    # Hub highlight halos
    hx = [pos[h["id"]][0] for h in top_hubs]
    hy = [pos[h["id"]][1] for h in top_hubs]
    hc = [node_color[h["id"]] for h in top_hubs]
    hs_halo = [(10.0 + 3.8 * (deg[h["id"]] ** 0.72)) * 2.5 for h in top_hubs]
    hs_core = [(10.0 + 3.8 * (deg[h["id"]] ** 0.72)) * 1.15 for h in top_hubs]
    ax.scatter(hx, hy, s=hs_halo, c=hc, edgecolors="none", alpha=0.28, zorder=5)
    ax.scatter(hx, hy, s=hs_core, c=hc, edgecolors="#ffffff", linewidths=1.4, alpha=1.0, zorder=6)

    # Collision-free labels for top hubs
    placed_labels = _place_labels_collision_free(top_hubs, pos, xlim, ylim)
    for h, nx0, ny0, lx, ly in placed_labels:
        col = node_color[h["id"]]
        ax.plot([nx0, lx], [ny0, ly], color=col, linewidth=0.9, alpha=0.65, zorder=7)
        ax.text(
            lx,
            ly,
            _short_label(h["label"], 30),
            fontsize=8.2,
            fontweight="bold",
            color="#f8fafc",
            ha="center",
            va="center",
            zorder=8,
            bbox=dict(
                boxstyle="round,pad=0.28,rounding_size=0.2",
                facecolor="#13162b",
                edgecolor=col,
                linewidth=1.0,
                alpha=0.94,
            ),
        )

    # Top-left canvas header overlay
    ax.text(
        0.025, 0.955,
        "GRAPHIFY KNOWLEDGE GRAPH  ·  commit 77836e08",
        transform=ax.transAxes,
        fontsize=9.2,
        fontweight="bold",
        color="#93c5fd",
        va="top",
        bbox=dict(boxstyle="round,pad=0.35", facecolor="#171b34", edgecolor="#313966", linewidth=1.0),
        zorder=10,
    )
    ax.text(
        0.025, 0.902,
        "Bazaro Propensity Engine — Docs, Audit & Code Network",
        transform=ax.transAxes,
        fontsize=15.5,
        fontweight="bold",
        color="#f8fafc",
        va="top",
        zorder=10,
    )
    ax.text(
        0.025, 0.862,
        "Interactive vis-network explorer: docs/knowledge-map/graph.html  ·  Tree view: GRAPH_TREE.html",
        transform=ax.transAxes,
        fontsize=9.5,
        color="#94a3b8",
        va="top",
        zorder=10,
    )

    # Right sidebar matching graph.html #sidebar
    sax = fig.add_axes([0.74, 0.0, 0.26, 1.0], facecolor=panel_bg)
    sax.set_xlim(0, 1)
    sax.set_ylim(0, 1)
    sax.axis("off")
    sax.plot([0, 0], [0, 1], color=border_col, linewidth=1.8)

    # Sidebar header
    sax.text(0.08, 0.945, "GRAPH OVERVIEW", fontsize=9.5, fontweight="bold", color="#94a3b8")
    sax.text(0.08, 0.908, "1,706 nodes · 3,967 edges", fontsize=13, fontweight="bold", color="#f8fafc")
    sax.text(0.08, 0.880, "94 communities · 21 hyperedges", fontsize=10, color="#cbd5e1")

    # Summary stat boxes
    stat_cards = [
        ("94%", "EXTRACTED", "#4E79A7"),
        ("6%", "INFERRED", "#818cf8"),
        ("0", "CUT-OFF DOCS", "#59A14F"),
    ]
    for idx, (val, lbl, col) in enumerate(stat_cards):
        bx = 0.08 + idx * 0.295
        rect = mpatches.FancyBboxPatch(
            (bx, 0.805), 0.26, 0.055,
            boxstyle="round,pad=0.01,rounding_size=0.015",
            facecolor="#121426", edgecolor=border_col, linewidth=1.0,
        )
        sax.add_patch(rect)
        sax.text(bx + 0.13, 0.838, val, fontsize=11.5, fontweight="bold", color=col, ha="center")
        sax.text(bx + 0.13, 0.814, lbl, fontsize=7.2, fontweight="bold", color="#94a3b8", ha="center")

    sax.plot([0.08, 0.92], [0.782, 0.782], color=border_col, linewidth=1.0)

    # Top communities legend (exact graph.html colors)
    sax.text(0.08, 0.752, "LARGEST COMMUNITIES", fontsize=9.5, fontweight="bold", color="#94a3b8")
    top_comms = sorted(comm_counts.items(), key=lambda kv: (-kv[1], kv[0]))[:13]
    y_cursor = 0.718
    for cid, cnt in top_comms:
        col = comm_colors[cid]
        cname = _short_label(comm_names[cid], 33)
        sax.scatter([0.10], [y_cursor + 0.005], s=55, c=[col], edgecolors="none", zorder=5)
        sax.text(0.145, y_cursor, cname, fontsize=8.3, color="#e2e8f0", va="bottom")
        sax.text(0.92, y_cursor, str(cnt), fontsize=8.3, color="#94a3b8", va="bottom", ha="right")
        y_cursor -= 0.032

    sax.plot([0.08, 0.92], [y_cursor + 0.01, y_cursor + 0.01], color=border_col, linewidth=1.0)
    y_cursor -= 0.022

    # God nodes list
    sax.text(0.08, y_cursor, "GOD NODES (MOST CONNECTED)", fontsize=9.5, fontweight="bold", color="#94a3b8")
    y_cursor -= 0.030
    for h in hub_candidates[:5]:
        col = node_color[h["id"]]
        sax.scatter([0.10], [y_cursor + 0.005], s=40, c=[col], edgecolors="#ffffff", linewidths=0.8)
        sax.text(0.145, y_cursor, _short_label(h["label"], 30), fontsize=8.3, color="#e2e8f0", va="bottom")
        sax.text(0.92, y_cursor, f"{deg[h['id']]}", fontsize=8.3, fontweight="bold", color="#93c5fd", va="bottom", ha="right")
        y_cursor -= 0.029

    # Bottom edge key
    sax.plot([0.08, 0.92], [0.105, 0.105], color=border_col, linewidth=1.0)
    sax.plot([0.08, 0.16], [0.075, 0.075], color="#76B7B2", linewidth=1.8)
    sax.text(0.19, 0.075, "Extracted edge (94%)", fontsize=8.4, color="#cbd5e1", va="center")
    sax.plot([0.08, 0.16], [0.048, 0.048], color="#818cf8", linewidth=1.6, linestyle="dashed")
    sax.text(0.19, 0.048, "Inferred edge (6%)", fontsize=8.4, color="#cbd5e1", va="center")
    sax.add_patch(mpatches.Rectangle((0.08, 0.016), 0.08, 0.016, facecolor="#6366f1", edgecolor="#818cf8", alpha=0.35))
    sax.text(0.19, 0.024, "Hyperedge cluster hull", fontsize=8.4, color="#cbd5e1", va="center")

    fig.savefig(OUT_PNG, dpi=150, facecolor=bg)
    plt.close(fig)
    print(f"wrote {OUT_PNG.relative_to(ROOT)} ({OUT_PNG.stat().st_size // 1024} KB)")


if __name__ == "__main__":
    build()

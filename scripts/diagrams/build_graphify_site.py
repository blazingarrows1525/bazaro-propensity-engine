"""Build the public Graphify knowledge map: a static site for GitHub Pages.

    python scripts/diagrams/build_graphify_site.py _site

GitHub renders README.md without scripts, so graphify's interactive graph.html cannot run on github.com;
opened there it only shows its source. This publishes it where it runs (.github/workflows/pages.yml), with
two changes to graphify's markup: a node's source file and community open on GitHub instead of showing a
bare path, and the sidebar links back to the landing page. Each patch must match exactly once, so a
graphify upgrade that moves the markup fails the build instead of publishing a half-patched page.

Standard library only.
"""
from __future__ import annotations

import html
import json
import re
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
KM = ROOT / "docs" / "knowledge-map"
REPO = "https://github.com/blazingarrows1525/bazaro-propensity-engine"
WEBSITE = "https://bazaro-propensity-engine-web.vercel.app"
COPIED = ["GRAPH_TREE.html", "graph.json", "knowledge-map-live.gif", "knowledge-map-network.png", "knowledge-map.svg"]
# Sources the graph names that are not in the repository: the two samples keyed by real household IDs
# are git-ignored since 2026-11-29 (R-01). The graph shows their path without a link to a missing file.
LOCAL_ONLY = ["reports/features/target_a_features_sample.csv", "reports/synthetic/target_b_membership_sample_SYNTHETIC.csv"]
# Sources the redesigns of 2026-12-22 and 2026-12-31 removed. The map records the November audit, so these link to its own commit.
REMOVED_SINCE = [
    "apps/web/e2e/app.spec.ts",
    "apps/web/src/app/(marketing)/methodology/page.tsx",
    "apps/web/src/app/(workspace)/app/data-quality/page.tsx",
    "apps/web/src/app/(workspace)/app/explainability/page.tsx",
    "apps/web/src/app/(workspace)/app/scoring/page.tsx",
    "apps/web/src/app/(workspace)/app/system/page.tsx",
    "apps/web/src/components/audit-regressions.test.tsx",
    "apps/web/src/components/charts/chart-frame.tsx",
    "apps/web/src/components/charts/charts.tsx",
    "apps/web/src/components/dashboard/planner.tsx",
    "apps/web/src/components/diagrams/architecture.tsx",
    "apps/web/src/components/diagrams/lineage.tsx",
    "apps/web/src/components/landing/hero-fallback.tsx",
    "apps/web/src/components/landing/hero-scene.tsx",
    "apps/web/src/components/landing/hero-visual.tsx",
    "apps/web/src/components/scoring/form-logic.test.ts",
    "apps/web/src/components/scoring/form-logic.ts",
    "apps/web/src/components/scoring/scoring-playground.tsx",
    "apps/web/src/components/shell/api-status.tsx",
    "apps/web/src/components/system/model-status.tsx",
    "apps/web/src/components/tables/data-table.tsx",
    "apps/web/src/components/ui/definition.tsx",
    "apps/web/src/lib/definitions.ts",
]


def patch_once(text: str, old: str, new: str) -> str:
    n = text.count(old)
    if n != 1:
        raise ValueError(f"graph.html patch anchor expected exactly once, found {n}: {old[:70]!r}")
    return text.replace(old, new)


def wiki_pages() -> dict[str, str]:
    """Community name -> wiki file, from the index graphify wrote."""
    pages = {}
    for line in (KM / "wiki" / "index.md").read_text(encoding="utf-8").splitlines():
        m = re.match(r"^- \[(.+)\]\(([^)]+\.md)\) — \d+ nodes", line)
        if m:
            pages[m.group(1)] = m.group(2)
    return pages


def patch_graph(src: str, wiki: dict[str, str], commit: str, loc: dict[str, str]) -> str:
    helpers = (
        "function esc(s) {",
        f"const KM_REPO = {json.dumps(REPO)};\n"
        f"const KM_WIKI = {json.dumps(wiki, ensure_ascii=False)};\n"
        f"const KM_LOC = {json.dumps(loc, separators=(',', ':'))};\n"
        f"const KM_LOCAL = {json.dumps(LOCAL_ONLY)};\n"
        f"const KM_REMOVED = {json.dumps(REMOVED_SINCE)};\n"
        "function kmSource(n) {\n"
        "  if (!n.source_file) return '-';\n"
        "  if (KM_LOCAL.includes(n.source_file)) return `${esc(n.source_file)} <em>(local only, not in the repository)</em>`;\n"
        "  const md = /\\.md$/i.test(n.source_file);\n"
        "  const at = n.source_location || KM_LOC[n.id];\n"
        "  const line = !md && at && /^L\\d+$/.test(at) ? '#' + at : '';\n"
        f"  const at_version = (KM_REMOVED.includes(n.source_file) ? '{commit}' : 'master');\n"
        "  const href = KM_REPO + '/blob/' + at_version + '/' + n.source_file.split('/').map(encodeURIComponent).join('/') + line;\n"
        "  return `<a href=\"${esc(href)}\" target=\"_blank\" rel=\"noopener\">${esc(n.source_file)}${line ? ' (' + esc(at) + ')' : ''}</a>`;\n"
        "}\n"
        "function kmCommunity(n) {\n"
        "  const page = KM_WIKI[n.community_name || ''];\n"
        "  if (!page) return esc(n.community_name || '');\n"
        "  const href = KM_REPO + '/blob/master/docs/knowledge-map/wiki/' + encodeURIComponent(page);\n"
        "  return `<a href=\"${esc(href)}\" target=\"_blank\" rel=\"noopener\">${esc(n.community_name)}</a>`;\n"
        "}\n"
        "function esc(s) {",
    )
    out = src
    out = patch_once(out, *helpers)
    out = patch_once(out, "Source: ${esc(n.source_file || '-')}", "Source: ${kmSource(n)}")
    out = patch_once(out, "Community: ${esc(n.community_name || '')}", "Community: ${kmCommunity(n)}")
    out = patch_once(out, "<title>graphify - graphify-out/graph.html</title>", "<title>Bazaro knowledge graph · interactive</title>")
    out = patch_once(out, "</head>", "<style>#info-content a { color: inherit; text-decoration: underline; }</style>\n</head>")
    out = patch_once(
        out,
        '<div id="sidebar">\n',
        '<div id="sidebar">\n'
        '  <div id="km-home" style="font:13px system-ui,sans-serif;margin:0 0 10px;line-height:1.5">'
        '<a href="./" style="color:inherit;font-weight:600">&larr; Bazaro knowledge map</a>'
        f' &middot; <a href="{REPO}" target="_blank" rel="noopener" style="color:inherit">GitHub</a>'
        f' &middot; <span style="opacity:.7">built at <code>{commit[:7]}</code></span></div>\n',
    )
    return out


def landing(g: dict, top: list[dict], commit: str) -> str:
    e = html.escape
    stats = [
        (f"{len(g['nodes']):,}", "nodes: files, functions, decisions, findings"),
        (f"{len(g['links']):,}", "links between them"),
        (str(len({n.get('community') for n in g['nodes']})), "communities"),
        (str(len(g.get("graph", {}).get("hyperedges", []))), "multi-way relations"),
    ]
    rows = "\n".join(
        f'<li><a href="{REPO}/blob/master/{e(c["wiki"])}">{e(c["name"])}</a><span>{c["nodes"]}</span></li>' for c in top
    )
    stat_html = "\n".join(f"<div><b>{v}</b><span>{e(t)}</span></div>" for v, t in stats)
    return f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Bazaro knowledge map</title>
<meta name="description" content="The Bazaro Propensity Engine's code, documents and audit findings as one interactive graph, built with graphify.">
<style>
:root {{ --bg:#fafaf7; --fg:#14213d; --muted:#5b6475; --line:#e3e1da; --card:#fff; --accent:#1f5f99; color-scheme: light dark; }}
@media (prefers-color-scheme: dark) {{ :root {{ --bg:#0e1420; --fg:#e8ecf3; --muted:#a3adbd; --line:#273246; --card:#151d2b; --accent:#7fb3e6; }} }}
* {{ box-sizing: border-box; }}
body {{ margin:0; background:var(--bg); color:var(--fg); font:16px/1.55 system-ui,-apple-system,"Segoe UI",sans-serif; }}
main {{ max-width:1080px; margin:0 auto; padding:40px 16px 64px; }}
.eyebrow {{ font-size:12px; letter-spacing:.12em; text-transform:uppercase; color:var(--muted); font-weight:600; }}
h1 {{ font-size:clamp(2rem,5vw,3.2rem); line-height:1.08; margin:.3em 0 .4em; letter-spacing:-.02em; }}
p.lede {{ color:var(--muted); max-width:62ch; font-size:1.1rem; }}
.cta {{ display:flex; flex-wrap:wrap; gap:12px; margin:24px 0 32px; }}
.btn {{ display:inline-flex; align-items:center; gap:8px; padding:12px 18px; border-radius:10px; font-weight:600; text-decoration:none; border:1px solid var(--line); color:var(--fg); background:var(--card); }}
.btn.primary {{ background:var(--fg); color:var(--bg); border-color:var(--fg); }}
.btn:hover {{ transform:translateY(-1px); }} .btn:focus-visible, a:focus-visible {{ outline:2px solid var(--accent); outline-offset:3px; }}
.preview {{ display:block; border:1px solid var(--line); border-radius:14px; overflow:hidden; background:#0b1220; }}
.preview img {{ display:block; width:100%; height:auto; }}
.stats {{ display:grid; grid-template-columns:repeat(auto-fit,minmax(200px,1fr)); gap:12px; margin:28px 0; }}
.stats div {{ background:var(--card); border:1px solid var(--line); border-radius:12px; padding:14px 16px; }}
.stats b {{ display:block; font-size:1.7rem; }} .stats span {{ color:var(--muted); font-size:.92rem; }}
h2 {{ font-size:1.3rem; margin:36px 0 10px; }}
ul.comm {{ list-style:none; padding:0; margin:0; display:grid; grid-template-columns:repeat(auto-fit,minmax(300px,1fr)); gap:8px; }}
ul.comm li {{ display:flex; justify-content:space-between; gap:12px; background:var(--card); border:1px solid var(--line); border-radius:10px; padding:10px 14px; }}
ul.comm span {{ color:var(--muted); font-variant-numeric:tabular-nums; }}
a {{ color:var(--accent); }}
.links {{ display:flex; flex-wrap:wrap; gap:8px 18px; }}
footer {{ margin-top:40px; color:var(--muted); font-size:.9rem; }}
</style>
</head>
<body>
<main>
<div class="eyebrow">Bazaro Propensity Engine · built with graphify</div>
<h1>The whole project as one interactive graph</h1>
<p class="lede">Every source file, document, design decision and audit finding, joined by the links between them.
Drag to explore, search for any name, and click a node to see its neighbours and open its source on GitHub.</p>
<div class="cta">
<a class="btn primary" href="graph.html">Open the interactive graph &rarr;</a>
<a class="btn" href="GRAPH_TREE.html">Browse it as a tree</a>
<a class="btn" href="{REPO}#graphify-knowledge-map">Back to the README</a>
</div>
<a class="preview" href="graph.html" aria-label="Open the interactive graph"><img src="knowledge-map-live.gif" alt="Animated preview of the knowledge graph: clusters of linked nodes drifting into place" width="1200" height="675"></a>
<div class="stats">
{stat_html}
</div>
<h2>Largest communities</h2>
<p class="lede" style="font-size:1rem">Each community is a cluster graphify found in the links. Its wiki page lists its members and how it connects to the rest.</p>
<ul class="comm">
{rows}
</ul>
<h2>Read more</h2>
<div class="links">
<a href="{REPO}/blob/master/docs/knowledge-map/wiki/index.md">Community wiki (all {len({n.get('community') for n in g['nodes']})})</a>
<a href="{REPO}/blob/master/docs/knowledge-map/GRAPH_REPORT.md">Graph report: hubs and surprising links</a>
<a href="{REPO}/blob/master/docs/knowledge-map/README.md">How the map was built</a>
<a href="{REPO}">Repository</a>
<a href="{WEBSITE}">Live website</a>
</div>
<footer>Built at commit <a href="{REPO}/commit/{commit}"><code>{commit[:7]}</code></a> from <code>docs/knowledge-map/</code>. The graph is graphify's own viewer; only its links to GitHub were added.</footer>
</main>
</body>
</html>
"""


def build(out: Path) -> dict:
    out.mkdir(parents=True, exist_ok=True)
    g = json.loads((KM / "graph.json").read_text(encoding="utf-8"))
    commit = g.get("built_at_commit") or "unknown"
    wiki = wiki_pages()
    sizes: dict[str, int] = {}
    for n in g["nodes"]:
        if n.get("community_name"):
            sizes[n["community_name"]] = sizes.get(n["community_name"], 0) + 1
    top = [
        {"name": name, "nodes": count, "wiki": f"docs/knowledge-map/wiki/{wiki[name]}"}
        for name, count in sorted(sizes.items(), key=lambda kv: (-kv[1], kv[0]))
        if name in wiki
    ][:12]
    # graphify's graph.html keeps no line positions; code links get them back from graph.json
    loc = {n["id"]: n["source_location"] for n in g["nodes"] if n.get("source_location") and not n["source_file"].endswith(".md")}
    (out / "graph.html").write_text(patch_graph((KM / "graph.html").read_text(encoding="utf-8"), wiki, commit, loc), encoding="utf-8")
    for name in COPIED:
        shutil.copyfile(KM / name, out / name)
    (out / "index.html").write_text(landing(g, top, commit), encoding="utf-8")
    (out / ".nojekyll").write_text("", encoding="utf-8")  # serve the files as they are
    return {"nodes": len(g["nodes"]), "links": len(g["links"]), "wiki": wiki, "top": top}


if __name__ == "__main__":
    target = Path(sys.argv[1] if len(sys.argv) > 1 else "_site")
    summary = build(target)
    print(f"graphify site: {summary['nodes']:,} nodes, {summary['links']:,} links -> {target}")

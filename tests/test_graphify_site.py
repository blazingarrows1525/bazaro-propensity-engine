"""The published Graphify knowledge map (GitHub Pages) and the website's summary of it.

scripts/diagrams/build_graphify_site.py turns docs/knowledge-map/ into a static site: graphify's own
interactive graph.html, patched so a node's source file and community open on GitHub instead of showing a
bare path, plus a landing page. It also writes the small summary the website's /graphify page reads.
"""
import importlib.util
import json
import re
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1]
KM = ROOT / "docs" / "knowledge-map"
REPO = "https://github.com/blazingarrows1525/bazaro-propensity-engine"


def _builder():
    spec = importlib.util.spec_from_file_location("build_graphify_site", ROOT / "scripts" / "diagrams" / "build_graphify_site.py")
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


@pytest.fixture(scope="module")
def site(tmp_path_factory):
    out = tmp_path_factory.mktemp("site")
    summary = _builder().build(out)
    return out, summary


def test_the_site_has_the_landing_page_the_graph_and_the_tree(site):
    out, _ = site
    for name in ("index.html", "graph.html", "GRAPH_TREE.html", "graph.json", "knowledge-map-live.gif", "knowledge-map.svg", ".nojekyll"):
        assert (out / name).is_file(), name


def test_the_landing_page_states_the_real_size_and_commit_and_links_the_graph(site):
    out, summary = site
    g = json.loads((KM / "graph.json").read_text(encoding="utf-8"))
    html = (out / "index.html").read_text(encoding="utf-8")
    assert summary["nodes"] == len(g["nodes"]) and summary["links"] == len(g["links"])
    assert f"{summary['nodes']:,}" in html and f"{summary['links']:,}" in html
    assert g["built_at_commit"][:7] in html
    assert 'href="graph.html"' in html and 'href="GRAPH_TREE.html"' in html
    assert f"{REPO}/blob/master/docs/knowledge-map/wiki/index.md" in html


def test_a_node_opens_its_source_and_community_on_github_instead_of_showing_a_path(site):
    out, _ = site
    html = (out / "graph.html").read_text(encoding="utf-8")
    assert "Source: ${esc(n.source_file || '-')}" not in html  # the bare path is gone
    assert "Source: ${kmSource(n)}" in html and "Community: ${kmCommunity(n)}" in html
    assert f"const KM_REPO = \"{REPO}\"" in html
    assert "function kmSource(n)" in html and "function kmCommunity(n)" in html
    # graphify's own renderer and data are kept as they are
    assert "https://unpkg.com/vis-network@9.1.6/standalone/umd/vis-network.min.js" in html
    assert html.count("const RAW_NODES = ") == 1
    assert re.search(r'<a href="\./"[^>]*>&larr; Bazaro knowledge map</a>', html)  # a way back to the landing page
    # the links read in both themes: the panel's own text colour, underlined
    assert re.search(r"#info-content a\s*\{[^}]*color:\s*inherit[^}]*text-decoration:\s*underline", html)


def test_code_sources_link_to_their_line(site):
    """graphify's graph.html drops each node's line, which graph.json keeps; code links carry it again."""
    out, _ = site
    g = json.loads((KM / "graph.json").read_text(encoding="utf-8"))
    html = (out / "graph.html").read_text(encoding="utf-8")
    m = re.search(r"const KM_LOC = (\{.*?\});\n", html)
    assert m, "line positions are embedded"
    loc = json.loads(m.group(1))
    code = [n for n in g["nodes"] if n.get("source_location") and not n["source_file"].endswith(".md")]
    assert code and all(loc.get(n["id"]) == n["source_location"] for n in code)
    assert "n.source_location || KM_LOC[n.id]" in html


def test_every_community_and_every_node_source_resolves_to_a_real_file(site):
    _, summary = site
    g = json.loads((KM / "graph.json").read_text(encoding="utf-8"))
    wiki = summary["wiki"]
    communities = {n.get("community_name") for n in g["nodes"] if n.get("community_name")}
    assert communities <= set(wiki), sorted(communities - set(wiki))[:5]
    for page in wiki.values():
        assert (KM / "wiki" / page).is_file(), page
    # a source is a file in the repository, or a local-only file (git-ignored, so never linked)
    ignored = {ln.strip() for ln in (ROOT / ".gitignore").read_text(encoding="utf-8").splitlines()}
    local = set(_builder().LOCAL_ONLY)
    assert local <= ignored, "every local-only source must be git-ignored"
    removed = set(_builder().REMOVED_SINCE)
    for n in g["nodes"]:
        assert n["source_file"] in local | removed or (ROOT / n["source_file"]).is_file(), n["source_file"]


def test_a_source_removed_since_links_to_the_version_the_map_was_built_from(site):
    """The map is a record of November; a file the redesign removed is only readable at the map's own commit."""
    out, _ = site
    g = json.loads((KM / "graph.json").read_text(encoding="utf-8"))
    removed = _builder().REMOVED_SINCE
    assert removed and not [f for f in removed if (ROOT / f).exists()], "a file that is back belongs in no list of removed files"
    assert set(removed) <= {n["source_file"] for n in g["nodes"]}
    html = (out / "graph.html").read_text(encoding="utf-8")
    assert f"const KM_REMOVED = {json.dumps(removed)};" in html
    assert f"(KM_REMOVED.includes(n.source_file) ? '{g['built_at_commit']}' : 'master')" in html


def test_a_local_only_source_is_shown_but_not_linked(site):
    """The household-keyed samples left the repository (R-01); a link to them would be a dead link."""
    out, _ = site
    html = (out / "graph.html").read_text(encoding="utf-8")
    m = re.search(r"const KM_LOCAL = (\[.*?\]);\n", html)
    assert m and set(json.loads(m.group(1))) == set(_builder().LOCAL_ONLY)
    assert "KM_LOCAL.includes(n.source_file)" in html and "local only, not in the repository" in html


def test_the_website_summary_lists_the_largest_communities_with_their_wiki_pages(site):
    _, summary = site
    web = summary["web"]
    assert web["pagesUrl"].startswith("https://blazingarrows1525.github.io/bazaro-propensity-engine/")
    assert len(web["topCommunities"]) == 12
    sizes = [c["nodes"] for c in web["topCommunities"]]
    assert sizes == sorted(sizes, reverse=True)
    for c in web["topCommunities"]:
        assert re.fullmatch(r"docs/knowledge-map/wiki/[^/]+\.md", c["wiki"]) and (ROOT / c["wiki"]).is_file()


def test_the_build_fails_closed_when_graphify_changes_the_markup_it_patches(tmp_path, monkeypatch):
    mod = _builder()
    with pytest.raises(ValueError, match="expected exactly once"):
        mod.patch_once("<html>no anchor here</html>", "Source: ${esc(n.source_file || '-')}", "x")


def test_the_committed_website_summary_matches_the_graph(site):
    """apps/web/src/data/graphify.json is what the website's /graphify page shows; it must not go stale."""
    _, summary = site
    committed = json.loads((ROOT / "apps" / "web" / "src" / "data" / "graphify.json").read_text(encoding="utf-8"))
    assert committed == summary["web"], "rerun: python scripts/diagrams/build_graphify_site.py _site --web-summary"


def test_the_website_shows_the_same_cluster_ring_as_the_knowledge_map():
    web = ROOT / "apps" / "web" / "public" / "graphify" / "knowledge-map.svg"
    assert web.read_bytes() == (KM / "knowledge-map.svg").read_bytes()

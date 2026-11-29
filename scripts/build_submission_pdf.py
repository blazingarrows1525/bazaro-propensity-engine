"""Build the submission pack: one PDF with the submission report and, step by step, every document behind it.

    python -I scripts/build_submission_pdf.py            # writes docs/project/BAZARO_SUBMISSION_PACK.pdf

One HTML document is printed once by Chromium in the pinned Playwright image (Docker), so pages are numbered
through and the PDF gets bookmarks from the headings. Mermaid blocks are drawn as diagrams. Links between
documents are rewritten to the file on GitHub, so they still work from the PDF. Reuses the styling of
scripts/build_docs_pdf.py. Needs: Docker, and the Python packages `markdown` and `pypdfium2` on the host.
"""
from __future__ import annotations

import html
import os
import re
import subprocess
import sys
from pathlib import Path
from posixpath import normpath

import markdown
import pypdfium2 as pdfium

sys.path.insert(0, str(Path(__file__).resolve().parent))
from build_docs_pdf import BRAND, CSS, ROOT, front_matter  # noqa: E402

REPO = "https://github.com/blazingarrows1525/bazaro-propensity-engine"
OUT = ROOT / "docs" / "project" / "BAZARO_SUBMISSION_PACK.pdf"
BUILD = ROOT / ".superpowers" / "submission-pdf"
REPORT = "docs/project/SUBMISSION_REPORT.md"

STEPS: list[tuple[str, list[str]]] = [
    ("Step 1. Data sourcing and feasibility", ["docs/data_sourcing/DATASET_FEASIBILITY_VERDICT.md", "docs/data_sourcing/DATA_STUDY_DUNNHUMBY.md"]),
    ("Step 2. Data collection and exploration", ["docs/project/DATA_COLLECTION_AND_EXPLORATION.md"]),
    ("Step 3. Data model and data quality", ["docs/architecture/CANONICAL_SCHEMA.md", "docs/architecture/ER_DIAGRAM.md", "docs/data_dictionary/DATA_DICTIONARY.md", "reports/data_quality/cleaning_report.md"]),
    ("Step 4. Features, labels and models", ["docs/model_card/MODEL_CARD_TARGET_A.md", "docs/model_card/MODEL_CARD_TARGET_B.md", "docs/synthetic/TARGET_B_SYNTHETIC_ASSUMPTIONS.md"]),
    ("Step 5. Engineering: architecture, API, dashboard", ["docs/architecture/ARCHITECTURE.md", "docs/api/API.md", "docs/dashboard/DASHBOARD.md"]),
    ("Step 6. The web application", ["docs/frontend/BAZARO_FRONTEND_GUIDE.md", "docs/frontend/visual-upgrade/POST_IMPLEMENTATION_AUDIT.md"]),
    ("Step 7. Deployment, publication and governance", ["docs/frontend/DEPLOYMENT_RUNBOOK.md", "docs/frontend/POST_DEPLOYMENT_AUDIT.md", "docs/frontend/PUBLICATION_PERMISSION_REVIEW.md", "docs/governance/DPDP_GOVERNANCE_NOTE.md"]),
    ("Step 8. Presentation and demo", ["docs/presentations/README.md", "docs/frontend/BAZARO_DEMO_SCRIPT.md"]),
    ("Appendix. Progress record", ["docs/project/PROJECT_PROGRESS.md"]),
]

EXTRA_CSS = """
.divider { break-before: page; padding-top: 60mm; }
.divider h1 { font-size: 22pt; border: 0; }
.divider ul { font-size: 11pt; } .divider li { margin: 4pt 0; }
.doc { break-before: page; }
.docmeta { font-size: 8.5pt; color: #4a5568; border: 0.6pt solid #b8c1cb; border-radius: 4px; padding: 4pt 8pt; margin: 0 0 8pt; }
pre.mermaid { background: none; border: 0; text-align: center; white-space: pre; }
pre.mermaid svg { max-width: 100%; height: auto; }
a { color: #1f5f99; }
"""

PRINT_JS = """
const { chromium } = require('@playwright/test');
(async () => {
  const [src, out] = process.argv.slice(1);
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto('file://' + src, { waitUntil: 'load' });
  await page.waitForFunction(() => [...document.querySelectorAll('pre.mermaid')].every(e => e.querySelector('svg') || e.dataset.failed), null, { timeout: 120000 });
  await page.pdf({
    path: out, format: 'A4', printBackground: true, preferCSSPageSize: true, outline: true, tagged: true,
    displayHeaderFooter: true, headerTemplate: '<span></span>',
    footerTemplate: '<div style="font-family: Liberation Sans, Arial; font-size: 7.5pt; color: #4a5568; width: 100%; padding: 0 17mm; display: flex; justify-content: space-between;"><span>Bazaro Propensity Engine · submission pack · 2026-11-29</span><span><span class="pageNumber"></span> / <span class="totalPages"></span></span></div>',
  });
  await browser.close();
})();
"""

MERMAID = (
    '<script src="https://cdn.jsdelivr.net/npm/mermaid@10.9.1/dist/mermaid.min.js"></script>'
    "<script>mermaid.initialize({ startOnLoad: false, theme: 'neutral', securityLevel: 'loose' });"
    "window.addEventListener('load', async () => { for (const e of document.querySelectorAll('pre.mermaid')) {"
    " try { await mermaid.run({ nodes: [e] }); } catch (err) { e.dataset.failed = '1'; } } });</script>"
)


def rel_to_github(href: str, doc: str) -> str:
    """A link between repository files, as the file on GitHub."""
    if re.match(r"^(https?:|mailto:|#)", href) or not href:
        return href
    path, _, anchor = href.partition("#")
    target = normpath(f"{Path(doc).parent.as_posix()}/{path}") if path else doc
    kind = "tree" if (ROOT / target).is_dir() else "blob"
    return f"{REPO}/{kind}/master/{target}" + (f"#{anchor}" if anchor else "")


def render(doc: str, demote: bool) -> tuple[str, str]:
    meta, body = front_matter((ROOT / doc).read_text(encoding="utf-8"))
    body = re.sub(r"\)\{width=(\d+%)\}", r'){: style="width:\1" }', body)
    out = markdown.markdown(body, extensions=["tables", "fenced_code", "attr_list", "sane_lists"])
    out = re.sub(r'<pre><code class="language-mermaid">(.*?)</code></pre>', r'<pre class="mermaid">\1</pre>', out, flags=re.S)
    out = re.sub(r'href="([^"]*)"', lambda m: f'href="{html.escape(rel_to_github(html.unescape(m.group(1)), doc))}"', out)
    out = re.sub(
        r'src="(?!https?:|data:)([^"]+)"',
        lambda m: f'src="file:///repo/{normpath(Path(doc).parent.as_posix() + "/" + html.unescape(m.group(1)))}"',
        out,
    )
    if demote:
        out = re.sub(r"<(/?)h([1-5])\b", lambda m: f"<{m.group(1)}h{int(m.group(2)) + 1}", out)
    first = re.search(r"<h[12][^>]*>(.*?)</h[12]>", out, re.S)
    title = meta.get("title") or (re.sub(r"<[^>]+>", "", first.group(1)) if first else doc)
    return title, out


def build_html() -> str:
    meta, _ = front_matter((ROOT / REPORT).read_text(encoding="utf-8"))
    _, report = render(REPORT, demote=False)
    cover = (
        f'<section class="cover"><div class="top">{BRAND}<p class="kicker">Bazaro Propensity Engine</p>'
        f'<h1 class="title">{html.escape(meta["title"].split(" — ")[-1])}</h1>'
        f'<p class="subtitle">{html.escape(meta["subtitle"])}</p><span class="label">{html.escape(meta["label"])}</span></div>'
        f'<div class="meta"><p>Live prototype: https://bazaro-propensity-engine-web.vercel.app</p>'
        f"<p>Repository: {REPO}</p><p>Generated: {html.escape(meta['date'])} from {REPORT}</p></div></section>"
    )
    parts = [cover, report]
    for step, docs in STEPS:
        rendered = [(d, *render(d, demote=True)) for d in docs]
        items = "".join(f"<li>{html.escape(t)} <code>{html.escape(d)}</code></li>" for d, t, _ in rendered)
        parts.append(f'<section class="divider"><h1>{html.escape(step)}</h1><ul>{items}</ul></section>')
        for d, _t, body in rendered:
            parts.append(
                f'<section class="doc"><p class="docmeta">{html.escape(step)} · source: '
                f'<a href="{REPO}/blob/master/{d}">{html.escape(d)}</a></p>{body}</section>'
            )
    return (
        '<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><title>Bazaro Propensity Engine — submission pack</title>'
        f"<style>{CSS}{EXTRA_CSS}</style>{MERMAID}</head><body>{''.join(parts)}</body></html>"
    )


def main() -> None:
    BUILD.mkdir(parents=True, exist_ok=True)
    page = BUILD / "pack.html"
    page.write_text(build_html(), encoding="utf-8")
    cmd = [
        "docker", "run", "--rm", "-v", f"{ROOT.resolve().as_posix()}:/repo", "-w", "/e2e", "bazaro-web-e2e:1.0",
        "node", "-e", PRINT_JS, "/repo/.superpowers/submission-pdf/pack.html", "/repo/.superpowers/submission-pdf/pack.pdf",
    ]
    subprocess.run(cmd, check=True, env={**os.environ, "MSYS_NO_PATHCONV": "1"})
    OUT.write_bytes((BUILD / "pack.pdf").read_bytes())
    pdf = pdfium.PdfDocument(str(OUT))
    for i in range(len(pdf)):
        if i < 6 or i % 15 == 0:
            pdf[i].render(scale=1.2).to_pil().save(BUILD / f"page-{i + 1:03d}.png")
    print(f"{OUT.relative_to(ROOT).as_posix()}: {len(pdf)} pages, {OUT.stat().st_size // 1024} KB; previews in {BUILD.relative_to(ROOT).as_posix()}/")


if __name__ == "__main__":
    main()

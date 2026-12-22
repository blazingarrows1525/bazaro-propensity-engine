"""Build the Final Project Report: one PDF with the report and, step by step, every document behind it,
and, on request, one PDF per step for sharing each step's documentation on its own.

    python -I scripts/build_final_report.py                 # docs/project/BAZARO_FINAL_PROJECT_REPORT.pdf
    python -I scripts/build_final_report.py --steps DIR     # also "Step 1 - ….pdf" … "Appendix - ….pdf" in DIR

Each document is HTML printed by Chromium in the pinned Playwright image (Docker), all in one run, so pages are
numbered through and every PDF gets bookmarks from its headings. Mermaid blocks are drawn as diagrams. Links
between documents are rewritten to the file on GitHub, so they still work from a PDF. Reuses the styling of
scripts/build_docs_pdf.py. Needs: Docker, and the Python packages `markdown` and `pypdfium2` on the host.
"""
from __future__ import annotations

import argparse
import html
import json
import os
import re
import shutil
import subprocess
import sys
from pathlib import Path
from posixpath import normpath

import markdown
import pypdfium2 as pdfium

sys.path.insert(0, str(Path(__file__).resolve().parent))
from build_docs_pdf import BRAND, CSS, ROOT, front_matter  # noqa: E402

REPO = "https://github.com/blazingarrows1525/bazaro-propensity-engine"
LIVE = "https://bazaro-propensity-engine-web.vercel.app"
OUT = ROOT / "docs" / "project" / "BAZARO_FINAL_PROJECT_REPORT.pdf"
BUILD = ROOT / ".superpowers" / "final-report"
REPORT = "docs/project/SUBMISSION_REPORT.md"
TITLE = "Final Project Report"

# (number, name, what the step's documents cover, documents)
STEPS: list[tuple[str, str, str, list[str]]] = [
    ("1", "Data sourcing and feasibility",
     "How the dataset was chosen: the candidates searched, the feasibility verdict and the study of dunnhumby "
     "The Complete Journey.",
     ["docs/data_sourcing/DATASET_FEASIBILITY_VERDICT.md", "docs/data_sourcing/DATA_STUDY_DUNNHUMBY.md"]),
    ("2", "Data collection and exploration",
     "How the raw files were collected, checked and explored before any modelling.",
     ["docs/project/DATA_COLLECTION_AND_EXPLORATION.md"]),
    ("3", "Data model and data quality",
     "The canonical schema, its ER diagram and data dictionary, and the data-quality report.",
     ["docs/architecture/CANONICAL_SCHEMA.md", "docs/architecture/ER_DIAGRAM.md", "docs/data_dictionary/DATA_DICTIONARY.md",
      "reports/data_quality/cleaning_report.md"]),
    ("4", "Features, labels and models",
     "The model cards for Target A (real data) and Target B (synthetic labels), and the assumptions behind the "
     "synthetic membership layer.",
     ["docs/model_card/MODEL_CARD_TARGET_A.md", "docs/model_card/MODEL_CARD_TARGET_B.md",
      "docs/synthetic/TARGET_B_SYNTHETIC_ASSUMPTIONS.md"]),
    ("5", "Engineering: architecture, API, dashboard",
     "How the system fits together, the scoring API's contract and the original dashboard.",
     ["docs/architecture/ARCHITECTURE.md", "docs/api/API.md", "docs/dashboard/DASHBOARD.md"]),
    ("6", "The web application",
     "The web application: its guide, the audit of the December 2026 redesign and the audit of the interface before it.",
     ["docs/frontend/BAZARO_FRONTEND_GUIDE.md", "docs/frontend/redesign-v3/AUDIT.md",
      "docs/frontend/visual-upgrade/POST_IMPLEMENTATION_AUDIT.md"]),
    ("7", "Deployment, publication and governance",
     "How the site is deployed, what was published and on whose decision, the production checks, and the DPDP "
     "governance note.",
     ["docs/frontend/DEPLOYMENT_RUNBOOK.md", "docs/frontend/POST_DEPLOYMENT_AUDIT.md",
      "docs/frontend/PUBLICATION_PERMISSION_REVIEW.md", "docs/governance/DPDP_GOVERNANCE_NOTE.md"]),
    ("8", "Presentation and demo",
     "The final presentation and the live demo script.",
     ["docs/presentations/README.md", "docs/frontend/BAZARO_DEMO_SCRIPT.md"]),
    ("", "Progress record",
     "The project's progress record: what was done, when, and what is still open.",
     ["docs/project/PROJECT_PROGRESS.md"]),
]

EXTRA_CSS = """
.divider { break-before: page; padding-top: 60mm; }
.divider h1 { font-size: 22pt; border: 0; }
.divider ul { font-size: 11pt; } .divider li { margin: 4pt 0; }
.doc { break-before: page; }
.cover + .doc { break-before: auto; }
.docmeta { font-size: 8.5pt; color: #4a5568; border: 0.6pt solid #b8c1cb; border-radius: 4px; padding: 4pt 8pt; margin: 0 0 8pt; }
.cover .contents { font-size: 10pt; margin: 14pt 0 0; padding-left: 14pt; color: #14213d; } .cover .contents li { margin: 3pt 0; }
pre.mermaid { background: none; border: 0; text-align: center; white-space: pre; }
pre.mermaid svg { max-width: 100%; height: auto; }
a { color: #1f5f99; }
h4 { break-after: avoid; }
"""

# Prints every job in jobs.json: [{"src": html path, "out": pdf path, "footer": left footer text}].
PRINT_JS = """
const { chromium } = require('@playwright/test');
const fs = require('fs');
(async () => {
  const jobs = JSON.parse(fs.readFileSync(process.argv[1], 'utf8'));
  const browser = await chromium.launch();
  for (const job of jobs) {
    const page = await browser.newPage();
    await page.goto('file://' + job.src, { waitUntil: 'load' });
    await page.waitForFunction(() => [...document.querySelectorAll('pre.mermaid')].every(e => e.querySelector('svg') || e.dataset.failed), null, { timeout: 120000 });
    const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
    await page.pdf({
      path: job.out, format: 'A4', printBackground: true, preferCSSPageSize: true, outline: true, tagged: true,
      displayHeaderFooter: true, headerTemplate: '<span></span>',
      footerTemplate: '<div style="font-family: Liberation Sans, Arial; font-size: 7.5pt; color: #4a5568; width: 100%; padding: 0 17mm; display: flex; justify-content: space-between;"><span>' + esc(job.footer) + '</span><span><span class="pageNumber"></span> / <span class="totalPages"></span></span></div>',
    });
    await page.close();
  }
  await browser.close();
})();
"""

MERMAID = (
    '<script src="https://cdn.jsdelivr.net/npm/mermaid@10.9.1/dist/mermaid.min.js" crossorigin="anonymous" '
    'integrity="sha384-WmdflGW9aGfoBdHc4rRyWzYuAjEmDwMdGdiPNacbwfGKxBW/SO6guzuQ76qjnSlr"></script>'
    "<script>mermaid.initialize({ startOnLoad: false, theme: 'neutral', securityLevel: 'loose' });"
    "window.addEventListener('load', async () => { for (const e of document.querySelectorAll('pre.mermaid')) {"
    " try { await mermaid.run({ nodes: [e] }); } catch (err) { e.dataset.failed = '1'; } } });</script>"
)


def step_heading(number: str, name: str) -> str:
    return f"Step {number}. {name}" if number else f"Appendix. {name}"


FILE_TITLES = {
    "1": "Data Sourcing and Feasibility", "2": "Data Collection and Exploration", "3": "Data Model and Data Quality",
    "4": "Features, Labels and Models", "5": "Architecture, API and Dashboard", "6": "Web Application",
    "7": "Deployment, Publication and Governance", "8": "Presentation and Demo", "": "Progress Record",
}


def step_file(number: str, name: str) -> str:
    title = FILE_TITLES[number]
    return f"Step {number} - {title}.pdf" if number else f"Appendix - {title}.pdf"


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


def cover(kicker: str, title: str, subtitle: str, label: str, source: str, date: str, contents: str = "") -> str:
    return (
        f'<section class="cover"><div class="top">{BRAND}<p class="kicker">{html.escape(kicker)}</p>'
        f'<h1 class="title">{html.escape(title)}</h1><p class="subtitle">{html.escape(subtitle)}</p>'
        f'<span class="label">{html.escape(label)}</span>{contents}</div>'
        f"<div class=\"meta\"><p>Live prototype: {LIVE}</p><p>Repository: {REPO}</p>"
        f"<p>Generated: {html.escape(date)} from {html.escape(source)}</p></div></section>"
    )


def step_documents(step: str, docs: list[str]) -> list[tuple[str, str, str]]:
    return [(d, *render(d, demote=True)) for d in docs]


def doc_sections(step: str, rendered: list[tuple[str, str, str]]) -> list[str]:
    return [
        f'<section class="doc"><p class="docmeta">{html.escape(step)} · source: '
        f'<a href="{REPO}/blob/master/{d}">{html.escape(d)}</a></p>{body}</section>'
        for d, _t, body in rendered
    ]


def page(title: str, parts: list[str]) -> str:
    return (
        f'<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><title>{html.escape(title)}</title>'
        f"<style>{CSS}{EXTRA_CSS}</style>{MERMAID}</head><body>{''.join(parts)}</body></html>"
    )


def report_html(meta: dict[str, str]) -> str:
    _, report = render(REPORT, demote=False)
    parts = [cover("Bazaro Propensity Engine", TITLE, meta["subtitle"], meta["label"], REPORT, meta["date"]), report]
    for number, name, _about, docs in STEPS:
        heading = step_heading(number, name)
        rendered = step_documents(heading, docs)
        items = "".join(f"<li>{html.escape(t)} <code>{html.escape(d)}</code></li>" for d, t, _ in rendered)
        parts.append(f'<section class="divider"><h1>{html.escape(heading)}</h1><ul>{items}</ul></section>')
        parts += doc_sections(heading, rendered)
    return page(f"Bazaro Propensity Engine — {TITLE}", parts)


def step_html(number: str, name: str, about: str, docs: list[str], date: str) -> str:
    heading = step_heading(number, name)
    rendered = step_documents(heading, docs)
    items = "".join(f"<li>{html.escape(t)} <code>{html.escape(d)}</code></li>" for d, t, _ in rendered)
    label = f"STEP {number} OF 8" if number else "APPENDIX"
    first = cover(f"Bazaro Propensity Engine · {TITLE}", heading, about, label, "the repository's documents", date,
                  f'<ul class="contents">{items}</ul>')
    return page(f"Bazaro Propensity Engine — {heading}", [first, *doc_sections(heading, rendered)])


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--steps", type=Path, help="also write one PDF per step into this folder")
    args = ap.parse_args()

    meta, _ = front_matter((ROOT / REPORT).read_text(encoding="utf-8"))
    shutil.rmtree(BUILD, ignore_errors=True)
    BUILD.mkdir(parents=True)
    jobs, outputs = [], []
    (BUILD / "report.html").write_text(report_html(meta), encoding="utf-8")
    jobs.append({"src": "/repo/.superpowers/final-report/report.html", "out": "/repo/.superpowers/final-report/report.pdf",
                 "footer": f"Bazaro Propensity Engine · {TITLE} · {meta['date']}"})
    outputs.append((BUILD / "report.pdf", OUT))
    if args.steps:
        for k, (number, name, about, docs) in enumerate(STEPS):
            (BUILD / f"step-{k}.html").write_text(step_html(number, name, about, docs, meta["date"]), encoding="utf-8")
            jobs.append({"src": f"/repo/.superpowers/final-report/step-{k}.html", "out": f"/repo/.superpowers/final-report/step-{k}.pdf",
                         "footer": f"Bazaro Propensity Engine · {step_heading(number, name)} · {meta['date']}"})
            outputs.append((BUILD / f"step-{k}.pdf", args.steps / step_file(number, name)))
    (BUILD / "jobs.json").write_text(json.dumps(jobs), encoding="utf-8")
    cmd = ["docker", "run", "--rm", "-v", f"{ROOT.resolve().as_posix()}:/repo", "-w", "/e2e", "bazaro-web-e2e:1.0",
           "node", "-e", PRINT_JS, "/repo/.superpowers/final-report/jobs.json"]
    subprocess.run(cmd, check=True, env={**os.environ, "MSYS_NO_PATHCONV": "1"})
    for built, target in outputs:
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(built.read_bytes())
        pdf = pdfium.PdfDocument(str(target))
        pdf[0].render(scale=1.2).to_pil().save(BUILD / f"{built.stem}-cover.png")
        print(f"{target.name}: {len(pdf)} pages, {target.stat().st_size // 1024} KB")


if __name__ == "__main__":
    main()

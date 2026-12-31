"""Build the easy-language frontend PDFs from their Markdown sources.

    python -I scripts/build_docs_pdf.py docs/frontend/BAZARO_FRONTEND_GUIDE.md docs/frontend/BAZARO_DEMO_SCRIPT.md

For each Markdown file this writes a styled HTML file next to it (so relative image paths work),
prints it to an A4 PDF with page numbers using Chromium in the pinned Playwright image (Docker),
and renders every page to PNG under docs/frontend/pdf-qa/ (gitignored) for visual inspection.

Needs: Docker, and the Python packages `markdown` and `pypdfium2` on the host.
"""
from __future__ import annotations

import html
import re
import subprocess
import sys
from pathlib import Path

import markdown
import pypdfium2 as pdfium

ROOT = Path(__file__).resolve().parents[1]
PLAYWRIGHT_IMAGE = "mcr.microsoft.com/playwright:v1.65.1-noble"
QA_DIR = ROOT / "docs/frontend/pdf-qa"

# the site's logo, apps/web/src/app/icon.svg
BRAND = (
    '<svg viewBox="0 0 32 32" width="56" height="56" aria-hidden="true"><rect width="32" height="32" rx="7.5" fill="#00694a"/>'
    '<path d="M0 7.5A7.5 7.5 0 0 1 7.5 0h17A7.5 7.5 0 0 1 32 7.5V8a4 4 0 0 1-8 0 4 4 0 0 1-8 0 4 4 0 0 1-8 0 4 4 0 0 1-8 0Z" fill="#ffb61e"/>'
    '<path d="M10 13.5v7" stroke="#fff" stroke-width="4.2" stroke-linecap="round"/>'
    '<circle cx="17" cy="21.4" r="4.9" fill="none" stroke="#fff" stroke-width="4.2"/></svg>'
)

CSS = """
@page { size: A4; margin: 18mm 17mm 20mm 17mm; }
html { font-family: "Liberation Sans", "DejaVu Sans", Arial, sans-serif; font-size: 10.2pt; color: #14213d; }
body { margin: 0; line-height: 1.5; }
h1 { font-size: 17pt; margin: 20pt 0 8pt; padding-top: 2pt; border-bottom: 2px solid #14213d; break-after: avoid; }
h1.newpage { break-before: page; margin-top: 0; }
h2 { font-size: 13pt; margin: 14pt 0 5pt; break-after: avoid; }
h3 { font-size: 11.2pt; margin: 13pt 0 4pt; break-after: avoid; color: #2a6f97; }
p { margin: 0 0 6pt; orphans: 3; widows: 3; }
ul, ol { margin: 0 0 7pt 0; padding-left: 16pt; }
li { margin: 1.5pt 0; }
table { border-collapse: collapse; width: 100%; margin: 4pt 0 10pt; font-size: 8.9pt; break-inside: auto; }
tr { break-inside: avoid; }
th, td { border: 0.6pt solid #b8c1cb; padding: 3.5pt 5pt; vertical-align: top; text-align: left; }
th { background: #eef1f4; }
code { font-family: "Liberation Mono", "DejaVu Sans Mono", monospace; font-size: 8.6pt; background: #eef1f4; padding: 0 2pt; border-radius: 2px; overflow-wrap: anywhere; }
pre { background: #f4f6f8; border: 0.6pt solid #d5dbe1; border-radius: 4px; padding: 6pt 8pt; font-size: 8.3pt; line-height: 1.35; white-space: pre-wrap; break-inside: avoid; }
pre code { background: none; padding: 0; }
blockquote { margin: 6pt 0 10pt; padding: 6pt 10pt; border-left: 3pt solid #8a4b00; background: #fbf1e0; }
blockquote p { margin: 0; }
img { display: block; max-width: 100%; margin: 6pt auto 3pt; border: 0.6pt solid #d5dbe1; border-radius: 4px; break-inside: avoid; }
p:has(> img) { break-inside: avoid; margin-bottom: 2pt; }
em { color: #4a5568; }
.box { display: inline-block; width: 8.5pt; height: 8.5pt; border: 1pt solid #14213d; border-radius: 1.5pt; margin-right: 6pt; vertical-align: -1pt; }
li:has(> .box) { list-style: none; margin-left: -12pt; padding: 2pt 0; }
.cover { height: 247mm; display: flex; flex-direction: column; justify-content: space-between; page-break-after: always; }
.cover .top { margin-top: 40mm; }
.cover .kicker { font-size: 9pt; letter-spacing: 0.14em; text-transform: uppercase; color: #4a5568; margin-top: 14pt; }
.cover h1.title { font-size: 26pt; border: 0; margin: 8pt 0 6pt; page-break-before: auto; line-height: 1.15; }
.cover .subtitle { font-size: 13pt; color: #2a6f97; margin: 0; }
.cover .label { display: inline-block; margin-top: 18pt; padding: 4pt 9pt; border: 1.2pt solid #8a4b00; color: #8a4b00; font-weight: bold; font-size: 9.5pt; letter-spacing: 0.06em; }
.cover .meta { font-size: 9pt; color: #4a5568; border-top: 0.6pt solid #b8c1cb; padding-top: 8pt; }
.cover .meta p { margin: 2pt 0; }
"""

PRINT_JS = """
const { chromium } = require('@playwright/test');
(async () => {
  const [src, out] = process.argv.slice(1);
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto('file://' + src, { waitUntil: 'load' });
  await page.pdf({
    path: out, format: 'A4', printBackground: true, preferCSSPageSize: true,
    displayHeaderFooter: true,
    headerTemplate: '<span></span>',
    footerTemplate: '<div style="font-family: Liberation Sans, Arial; font-size: 7.5pt; color: #4a5568; width: 100%; padding: 0 17mm; display: flex; justify-content: space-between;"><span>Bazaro Propensity Engine · research prototype · internal</span><span><span class="pageNumber"></span> / <span class="totalPages"></span></span></div>',
  });
  await browser.close();
})();
"""


def front_matter(text: str) -> tuple[dict[str, str], str]:
    meta: dict[str, str] = {}
    m = re.match(r"^---\n(.*?)\n---\n", text, re.S)
    if not m:
        return meta, text
    for line in m.group(1).splitlines():
        if ":" in line:
            k, v = line.split(":", 1)
            meta[k.strip()] = v.strip().strip('"')
    return meta, text[m.end():]


def to_html(md_path: Path) -> Path:
    meta, body = front_matter(md_path.read_text(encoding="utf-8"))
    body = re.sub(r"\)\{width=(\d+%)\}", r'){: style="width:\1" }', body)  # image width hints
    body = re.sub(r"^- \[ \] ", '- <span class="box"></span>', body, flags=re.M)  # printable checkboxes
    content = markdown.markdown(body, extensions=["tables", "fenced_code", "attr_list", "sane_lists"])
    cover = (
        f'<section class="cover"><div class="top">{BRAND}'
        f'<p class="kicker">Bazaro Propensity Engine</p>'
        f'<h1 class="title">{html.escape(meta.get("title", "").split(" — ")[-1])}</h1>'
        f'<p class="subtitle">{html.escape(meta.get("subtitle", ""))}</p>'
        f'<span class="label">{html.escape(meta.get("label", ""))}</span></div>'
        f'<div class="meta"><p>Build: {html.escape(meta.get("build", ""))}</p>'
        f'<p>Generated: {html.escape(meta.get("date", ""))}</p>'
        f'<p>Source: {md_path.relative_to(ROOT).as_posix()}</p></div></section>'
    )
    out = md_path.with_suffix(".print.html")
    out.write_text(
        f'<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><title>{html.escape(meta.get("title", ""))}</title>'
        f"<style>{CSS}</style></head><body>{cover}{content}</body></html>",
        encoding="utf-8",
    )
    return out


def docker_path(p: Path) -> str:
    """Absolute host path in a form `docker run -v` accepts on Windows and POSIX."""
    return p.resolve().as_posix()


def print_pdf(html_path: Path, pdf_path: Path) -> None:
    docs = html_path.parent
    cmd = [
        "docker", "run", "--rm", "-v", f"{docker_path(docs)}:/doc", "-w", "/e2e", "bazaro-web-e2e:1.0",
        "node", "-e", PRINT_JS, f"/doc/{html_path.name}", f"/doc/{pdf_path.name}",
    ]
    subprocess.run(cmd, check=True, env={**__import__("os").environ, "MSYS_NO_PATHCONV": "1"})


def render_pages(pdf_path: Path) -> int:
    QA_DIR.mkdir(parents=True, exist_ok=True)
    for old in QA_DIR.glob(f"{pdf_path.stem}-p*.png"):  # previews of an earlier, longer build
        old.unlink()
    pdf = pdfium.PdfDocument(str(pdf_path))
    for i in range(len(pdf)):
        pdf[i].render(scale=1.4).to_pil().save(QA_DIR / f"{pdf_path.stem}-p{i + 1:02d}.png")
    return len(pdf)


def main(paths: list[str]) -> None:
    for p in paths:
        md = (ROOT / p).resolve()
        html_file = to_html(md)
        pdf = md.with_suffix(".pdf")
        print_pdf(html_file, pdf)
        html_file.unlink()
        n = render_pages(pdf)
        print(f"{pdf.relative_to(ROOT).as_posix()}: {n} pages, previews in {QA_DIR.relative_to(ROOT).as_posix()}/")


if __name__ == "__main__":
    main(sys.argv[1:] or ["docs/frontend/BAZARO_FRONTEND_GUIDE.md", "docs/frontend/BAZARO_DEMO_SCRIPT.md"])

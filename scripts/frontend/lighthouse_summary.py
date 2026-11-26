"""Median Lighthouse lab results per page from reports/frontend/lighthouse-<name>-<form>-<n>.json."""
import glob
import json
import re
import statistics
import sys
from pathlib import Path

root = Path(sys.argv[1] if len(sys.argv) > 1 else "reports/frontend")
groups: dict[tuple[str, str], list[dict]] = {}
for f in sorted(glob.glob(str(root / "lighthouse-*-*-[0-9].json"))):
    m = re.search(r"lighthouse-(.+)-(mobile|desktop)-(\d)\.json$", f)
    if not m:
        continue
    d = json.loads(Path(f).read_text(encoding="utf-8"))
    a, c = d["audits"], d["categories"]
    groups.setdefault((m.group(1), m.group(2)), []).append({
        "perf": c["performance"]["score"] * 100, "a11y": c["accessibility"]["score"] * 100,
        "bp": c["best-practices"]["score"] * 100, "seo": c["seo"]["score"] * 100,
        "fcp": a["first-contentful-paint"]["numericValue"] / 1000, "lcp": a["largest-contentful-paint"]["numericValue"] / 1000,
        "cls": a["cumulative-layout-shift"]["numericValue"], "tbt": a["total-blocking-time"]["numericValue"],
        "kb": a["total-byte-weight"]["numericValue"] / 1024,
    })
print("| Page | Form | Runs | Perf | A11y | BP | SEO | FCP | LCP | CLS | TBT (median, range) | Transfer |")
print("|---|---|--:|--:|--:|--:|--:|--:|--:|--:|--:|--:|")
for (name, form), runs in groups.items():
    med = {k: statistics.median(r[k] for r in runs) for k in runs[0]}
    tbts = [r["tbt"] for r in runs]
    print(f"| {name} | {form} | {len(runs)} | {med['perf']:.0f} | {med['a11y']:.0f} | {med['bp']:.0f} | {med['seo']:.0f} | "
          f"{med['fcp']:.2f} s | {med['lcp']:.2f} s | {med['cls']:.3f} | {med['tbt']:.0f} ms ({min(tbts):.0f}–{max(tbts):.0f}) | {med['kb']:.0f} KB |")

"""Export allowlisted aggregate report data for the Next.js frontend (apps/web).

    docker compose --profile tools run --rm pipeline python -I scripts/export_web_data.py

Reads the committed reports, writes apps/web/src/data/generated/*.json and copies the allowlisted
aggregate figures to apps/web/src/data/generated/figures/. The privacy validator runs before anything is
written and stops the export on any identifier, row-level record, path or secret-like value.
See src/bazaro/webexport.py and docs/frontend/IMPLEMENTATION_ARCHITECTURE.md.
"""
from __future__ import annotations

import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src"))
from bazaro.webexport import OUT_DIR, export  # noqa: E402

if __name__ == "__main__":
    docs = export()
    for name, doc in docs.items():
        print(f"  {name:<22} provenance={doc['meta']['provenance']:<15} model_version={doc['meta']['model_version']}")
    print(f"wrote {len(docs)} documents to {OUT_DIR.relative_to(ROOT)}")

"""Score real feature rows with the Python API, for checking the website's own scorer on the real models.

    python -I scripts/make_parity_cases.py [N]     # in the tools image; N rows per target (default 400)

Samples N rows per target from the processed feature tables, keeps only the model's feature columns (no
household key, no label), and adds edge cases built from them: every feature missing, half the features
dropped, and an unseen category. Each set is scored by the API's own ScoringModel.score with every
reason (top_k = all features). Records and answers go to .superpowers/parity/<target>.json, which is
git-ignored: the rows are real customer features and never leave this computer.

apps/web/src/lib/api/embedded-scorer.parity.test.ts replays them through the website's scorer against
the exported models (artifacts/web/models.json); docs/frontend/PUBLICATION_PERMISSION_REVIEW.md records
the result.
"""
from __future__ import annotations

import json
import math
import sys
from pathlib import Path

import numpy as np
import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src"))
from bazaro.api.scoring import MODEL_SPECS, load_model  # noqa: E402
from bazaro.models import manifest as mf  # noqa: E402

OUT = ROOT / ".superpowers" / "parity"
FEATURES = {
    "target_a": ROOT / "data" / "processed" / "features" / "target_a_features.parquet",
    "target_b": ROOT / "data" / "processed" / "features" / "target_b_features.parquet",
}


def to_record(row: pd.Series, features: list, cat_cols: set) -> dict:
    rec = {}
    for f in features:
        v = row[f]
        if v is None or (isinstance(v, float) and math.isnan(v)) or (not isinstance(v, str) and pd.isna(v)):
            rec[f] = None
        elif f in cat_cols:
            rec[f] = str(int(v)) if isinstance(v, (float, np.floating)) and float(v).is_integer() else str(v)
        elif isinstance(v, (bool, np.bool_)):
            rec[f] = bool(v)
        else:
            rec[f] = float(v)
    return rec


def main(n: int) -> None:
    model_dir, report_dir = ROOT / "artifacts" / "models", ROOT / "reports" / "evaluation"
    manifest = mf.read_manifest(model_dir)
    OUT.mkdir(parents=True, exist_ok=True)
    for target in MODEL_SPECS:
        m = load_model(target, model_dir, report_dir, manifest)
        df = pd.read_parquet(FEATURES[target])
        absent = [f for f in m.features if f not in df.columns]
        assert not absent, f"{target}: features missing from the table: {absent}"
        rows = df[m.features].sample(n=min(n, len(df)), random_state=20261129)
        cats = set(m.cat_cols)
        records = [to_record(r, m.features, cats) for _, r in rows.iterrows()]
        rng = np.random.default_rng(7)
        edge = [{}]                                                   # every feature missing
        for r in records[:20]:                                        # half the features dropped
            keep = rng.choice(len(m.features), size=len(m.features) // 2, replace=False)
            edge.append({m.features[k]: r[m.features[k]] for k in sorted(keep)})
        for c in m.cat_cols:                                          # an unseen category
            edge.append({**records[0], c: "not-a-category"})
        records += edge
        expected = m.score(records, top_k=len(m.features))
        doc = {"target": target, "version": m.version, "n_sampled": len(rows), "n_edge": len(edge),
               "records": records, "expected": expected}
        path = OUT / f"{target}.json"
        path.write_text(json.dumps(doc), encoding="utf-8")
        print(f"{target}: {len(rows)} real rows + {len(edge)} edge cases, {len(m.features)} features, "
              f"{len(m.cat_cols)} categorical, version {m.version} -> {path.relative_to(ROOT)}")


if __name__ == "__main__":
    main(int(sys.argv[1]) if len(sys.argv) > 1 else 400)

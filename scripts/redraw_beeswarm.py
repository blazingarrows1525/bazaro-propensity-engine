"""Redraw only the SHAP beeswarm in the site palette (Loop 8, V-12): reports/figures/model/04_shap_beeswarm.png
and its web copy (apps/web/src/data/generated/figures/, as bazaro.webexport maps it).

It uses the same model bundle, test fold and seeded sample as scripts/explain_model.py, recomputes the
sample's SHAP values, and refuses to draw unless their global shares equal the committed
reports/evaluation/model_evaluation.json exactly: the picture may change, no number can.
Nothing else is written.

Run (Docker): docker compose --profile tools run --rm pipeline python -I scripts/redraw_beeswarm.py
"""
from __future__ import annotations

import json
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src"))
sys.path.insert(0, str(ROOT / "scripts"))

import numpy as np  # noqa: E402
import pandas as pd  # noqa: E402

from explain_model import FIG, REPORT_DIR, SEED, load_test_fold, shap_on_sample  # noqa: E402
from bazaro.evaluation.figures import draw_beeswarm  # noqa: E402
from bazaro.webexport import FIG_DIR, FIGURES  # noqa: E402

NAME = "04_shap_beeswarm.png"


def main() -> int:
    committed = json.loads((REPORT_DIR / "model_evaluation.json").read_text(encoding="utf-8"))["shap"]
    model, _, _, _, Xte_l = load_test_fold()
    idx, Xs, _, sv = shap_on_sample(model, Xte_l)
    mean_abs = pd.Series(np.abs(sv).mean(axis=0), index=Xs.columns).sort_values(ascending=False)
    share = mean_abs / mean_abs.sum()
    now = [{"feature": k, "share": round(float(v), 4)} for k, v in share.head(25).items()]
    same = committed["seed"] == SEED and committed["sample_rows"] == len(idx) and committed["global_mean_abs_share"] == now
    if not same:
        print("redraw-beeswarm: REFUSED, the recomputed SHAP sample differs from model_evaluation.json; nothing was written")
        return 1
    out = FIG / NAME
    draw_beeswarm(sv, Xs, out)
    web = FIG_DIR / FIGURES[NAME]
    shutil.copyfile(out, web)
    print(f"redraw-beeswarm: SHAP shares match model_evaluation.json ({len(now)} features, {len(idx):,} rows, seed {SEED})")
    print(f"redraw-beeswarm: wrote {out.relative_to(ROOT)} and {web.relative_to(ROOT)}")
    return 0


if __name__ == "__main__":
    sys.exit(main())

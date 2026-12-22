"""The campaign planner's curves, one per offered category (brief: "choose the top-N members for each offer").

Scores the same out-of-time test fold with the same model bundle as scripts/explain_model.py and refuses to
write unless the fold's metrics equal the committed reports/evaluation/model_evaluation.json: the ranking inside a
category is new, no published number may move.

Outputs: reports/evaluation/offers_by_category.json + .md   (committed; totals over at least 10 households a step)
Run:  python -I scripts/evaluate_offers.py
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src"))
sys.path.insert(0, str(ROOT / "scripts"))

from explain_model import REPORT_DIR, load_test_fold  # noqa: E402  (lightgbm before sklearn)
from bazaro.evaluation.metrics import evaluate_scores  # noqa: E402
from bazaro.evaluation.offers import MIN_HOUSEHOLDS, MIN_PURCHASES, NOT_AN_OFFER, offers_by_category  # noqa: E402


def main() -> int:
    committed = json.loads((REPORT_DIR / "model_evaluation.json").read_text(encoding="utf-8"))["test_metrics"]
    model, _, iso, test, Xte_l = load_test_fold()
    y, p = test["label"].to_numpy(), iso.predict(model.predict_proba(Xte_l)[:, 1])
    now = evaluate_scores(y, p)
    moved = [k for k, v in committed.items() if abs(now[k] - v) > 1e-9]
    if moved:
        print(f"not written: the test fold no longer gives the published {', '.join(moved)}", file=sys.stderr)
        return 1
    r = {"source": "dunnhumby The Complete Journey (real data) — calibrated LightGBM, test fold, ranked inside each offered category",
         "rules": {"min_purchases": MIN_PURCHASES, "min_households_per_step": MIN_HOUSEHOLDS, "not_an_offer": NOT_AN_OFFER},
         **offers_by_category(test["target_commodity"].astype(str), test["customer_id"], y, p)}
    (REPORT_DIR / "offers_by_category.json").write_text(json.dumps(r, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    lines = ["# Target A — ranking inside each offered category", "",
             "> The published test fold (real dunnhumby data) and the published scores, ranked inside one category at a time: what a list for",
             f"> one offer would have reached. Categories with at least {MIN_PURCHASES} purchases in the fold; fuel and gift cards are not an offer.", "",
             "| Category | Offers | Purchases | Base rate | Top-decile lift | Purchases in the top 30% |", "|---|--:|--:|--:|--:|--:|"]
    for c in r["categories"]:
        top30 = sum(d["positives"] for d in c["deciles"][:3]) / c["purchases"]
        lines.append(f"| {c['key']} | {c['offers']:,} | {c['purchases']:,} | {c['base_rate']:.1%} | {c['top_decile_lift']:.2f}× | {top30:.0%} |")
    left = r["left_out"]
    lines += ["", f"Left out: {left['categories']} categories with {left['offers']:,} offers and {left['purchases']:,} purchases.", ""]
    (REPORT_DIR / "offers_by_category.md").write_text("\n".join(lines), encoding="utf-8")
    print(f"{len(r['categories'])} categories written, {left['categories']} left out")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

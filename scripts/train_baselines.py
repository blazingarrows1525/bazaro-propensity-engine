"""Day 12 — baseline models for Target A on a chronological split (real data).

Models:  dummy_prior (DummyClassifier) · logistic_regression (raw) · logistic_regression_calibrated
         (isotonic, fitted on the VALIDATION fold only — never on test).
Split:   bazaro.evaluation.split.time_split (train <= 477 < valid <= 575 < test), purged so every
         training/validation label window closes before the next fold's first scoring day.
Metrics: bazaro.evaluation.metrics (PR-AUC, top-decile lift, ECE, ROC-AUC) vs brief targets.

Outputs:
  artifacts/models/baseline_*.joblib                       (gitignored)
  reports/evaluation/baseline_report.json + .md            (committed)
Run:  python -I scripts/train_baselines.py
"""
from __future__ import annotations

import json
import sys
import time
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.calibration import CalibratedClassifierCV

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src"))
from bazaro.evaluation.metrics import evaluate_scores  # noqa: E402
from bazaro.evaluation.split import describe_split, purge_report, time_split  # noqa: E402
from bazaro.models.baselines import make_dummy_pipeline, make_logistic_pipeline, prepare_xy  # noqa: E402

FEATURES = ROOT / "data/processed/features/target_a_features.parquet"
LABELS = ROOT / "data/processed/target_a_labels.parquet"
MODEL_DIR = ROOT / "artifacts/models"
REPORT_DIR = ROOT / "reports/evaluation"
TARGETS = {"top_decile_lift": 3.0, "pr_auc_over_base_rate": 4.0, "ece": 0.02}


def log(msg):
    print(f"[{time.strftime('%H:%M:%S')}] {msg}", flush=True)


def segment_metrics(part: pd.DataFrame, scores: np.ndarray) -> dict:
    out = {}
    seg = {"prior_premium_buyers": part["cc_premium_lines_ever"] > 0,
           "new_to_premium_in_commodity": part["cc_premium_lines_ever"] == 0,
           "earliest_in_group_only": part["is_earliest_in_group"] == 1}
    for t in sorted(part["campaign_type"].unique()):
        seg[f"campaign_{t}"] = part["campaign_type"] == t
    for name, m in seg.items():
        m = m.fillna(False).astype(bool).to_numpy()
        if m.sum() > 100 and 0 < part.loc[m, "label"].mean() < 1:
            out[name] = evaluate_scores(part.loc[m, "label"].to_numpy(), scores[m])
    return out


def main():
    MODEL_DIR.mkdir(parents=True, exist_ok=True)
    REPORT_DIR.mkdir(parents=True, exist_ok=True)
    log("loading features + labels ...")
    feats = pd.read_parquet(FEATURES)
    lab = pd.read_parquet(LABELS)[["observation_id", "label", "is_earliest_in_group"]]
    df = feats.merge(lab, on="observation_id", how="inner")
    assert len(df) == len(feats)

    train, valid, test = time_split(df)
    split_info = describe_split(train, valid, test)
    split_info["purge"] = purge_report(df)
    log(f"split: train={len(train):,} valid={len(valid):,} test={len(test):,} "
        f"(purged: train {split_info['purge']['train']['purged_rows']}, valid {split_info['purge']['valid']['purged_rows']})")

    meta_cols = ["label", "is_earliest_in_group"]
    Xtr, num_cols, cat_cols = prepare_xy(train.drop(columns=meta_cols))
    Xva, _, _ = prepare_xy(valid.drop(columns=meta_cols))
    Xte, _, _ = prepare_xy(test.drop(columns=meta_cols))
    ytr, yva, yte = (p["label"].to_numpy() for p in (train, valid, test))

    report = {"source": "dunnhumby The Complete Journey (real data) — Target A features v1",
              "split": split_info, "n_features_in": len(num_cols) + len(cat_cols),
              "numeric_features": len(num_cols), "categorical_features": cat_cols,
              "targets_from_brief": TARGETS, "models": {},
              "calibration": {"method": "isotonic", "fit_on": "valid"}}

    # --- dummy
    log("fitting dummy_prior ...")
    dummy = make_dummy_pipeline().fit(Xtr, ytr)
    report["models"]["dummy_prior"] = {
        "valid": evaluate_scores(yva, dummy.predict_proba(Xva)[:, 1]),
        "test": evaluate_scores(yte, dummy.predict_proba(Xte)[:, 1])}
    joblib.dump(dummy, MODEL_DIR / "baseline_dummy.joblib")

    # --- logistic regression (raw)
    log("fitting logistic_regression ...")
    t0 = time.time()
    lr = make_logistic_pipeline(num_cols, cat_cols).fit(Xtr, ytr)
    fit_s = round(time.time() - t0, 1)
    s_va, s_te = lr.predict_proba(Xva)[:, 1], lr.predict_proba(Xte)[:, 1]
    report["models"]["logistic_regression"] = {
        "fit_seconds": fit_s,
        "valid": evaluate_scores(yva, s_va), "test": evaluate_scores(yte, s_te),
        "test_segments": segment_metrics(test, s_te)}
    joblib.dump(lr, MODEL_DIR / "baseline_logistic.joblib")

    names = list(lr.named_steps["prep"].get_feature_names_out())
    coef = lr.named_steps["clf"].coef_[0]
    order = np.argsort(-np.abs(coef))
    report["models"]["logistic_regression"]["top_coefficients"] = [
        {"feature": names[i], "coef": round(float(coef[i]), 4)} for i in order[:20]]

    # --- calibrated LR: isotonic fitted on VALID only
    log("calibrating on validation fold (isotonic) ...")
    cal = CalibratedClassifierCV(estimator=lr, method="isotonic", cv="prefit").fit(Xva, yva)
    c_va, c_te = cal.predict_proba(Xva)[:, 1], cal.predict_proba(Xte)[:, 1]
    report["models"]["logistic_regression_calibrated"] = {
        "valid_in_sample_for_calibrator": evaluate_scores(yva, c_va),
        "test": evaluate_scores(yte, c_te),
        "test_segments": segment_metrics(test, c_te)}
    joblib.dump(cal, MODEL_DIR / "baseline_logistic_calibrated.joblib")

    # --- verdict vs brief targets (on TEST, calibrated model)
    t = report["models"]["logistic_regression_calibrated"]["test"]
    report["verdict_vs_targets"] = {
        "top_decile_lift": {"value": t["top_decile_lift"], "target": TARGETS["top_decile_lift"],
                            "met": t["top_decile_lift"] >= TARGETS["top_decile_lift"]},
        "pr_auc_over_base_rate": {"value": t["pr_auc_over_base_rate"], "target": TARGETS["pr_auc_over_base_rate"],
                                  "met": t["pr_auc_over_base_rate"] >= TARGETS["pr_auc_over_base_rate"]},
        "ece": {"value": t["ece"], "target": TARGETS["ece"], "met": t["ece"] <= TARGETS["ece"]},
    }
    (REPORT_DIR / "baseline_report.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
    write_markdown(report)
    log("done. " + json.dumps({k: round(v["value"], 4) for k, v in report["verdict_vs_targets"].items()}))


def _row(name, m):
    return (f"| {name} | {m['n']:,} | {m['base_rate']:.4f} | {m['pr_auc']:.4f} | {m['pr_auc_over_base_rate']:.2f}x | "
            f"{m['roc_auc']:.4f} | {m['top_decile_lift']:.2f}x | {m['ece']:.4f} |")


HDR = ["| Model / slice | n | Base rate | PR-AUC | PR-AUC ÷ base | ROC-AUC | Top-decile lift | ECE |",
       "|---|--:|--:|--:|--:|--:|--:|--:|"]


def write_markdown(r):
    s = r["split"]
    L = ["# Target A — Baseline Models (Day 12)", "",
         "> Real dunnhumby data, chronological split on campaign start day. Calibration fitted on the "
         "validation fold only. Definitions: `src/bazaro/evaluation/metrics.py`; design: `docs/models/BASELINE_MODELS.md`.", "",
         "## Split", "", "| Fold | Cutoff days | Campaigns | n | Positives | Base rate |", "|---|---|--:|--:|--:|--:|"]
    for f in ("train", "valid", "test"):
        d = s[f]
        L.append(f"| {f} | {d['min_cutoff']}–{d['max_cutoff']} | {d['n_campaigns']} | {d['n']:,} | {d['positives']:,} | {d['base_rate']:.4f} |")
    p = s["purge"]
    L += ["", f"Purged so every label window closes before the next fold starts: {p['train']['purged_rows']:,} training rows "
          f"(cutoffs {p['train']['purged_cutoffs']}) and {p['valid']['purged_rows']:,} validation rows "
          f"(cutoffs {p['valid']['purged_cutoffs']}) removed; no test rows removed."]
    L += ["", f"Inputs: {r['numeric_features']} numeric + {len(r['categorical_features'])} categorical features "
          f"({', '.join(r['categorical_features'])}).", "",
          "## Test-set results (out-of-time)", ""] + HDR
    for name in ("dummy_prior", "logistic_regression", "logistic_regression_calibrated"):
        L.append(_row(name, r["models"][name]["test"]))
    L += ["", "## Validation-fold results", ""] + HDR
    L.append(_row("dummy_prior", r["models"]["dummy_prior"]["valid"]))
    L.append(_row("logistic_regression", r["models"]["logistic_regression"]["valid"]))
    L.append(_row("logistic_regression_calibrated (in-sample for calibrator)",
                  r["models"]["logistic_regression_calibrated"]["valid_in_sample_for_calibrator"]))
    L += ["", "## Verdict vs brief targets (calibrated LR, test)", "", "| Metric | Value | Target | Met |", "|---|--:|--:|---|"]
    for k, v in r["verdict_vs_targets"].items():
        op = "≤" if k == "ece" else "≥"
        L.append(f"| {k} | {v['value']:.4f} | {op} {v['target']} | {'✅' if v['met'] else '❌'} |")
    L += ["", "## Test segments (calibrated LR)", ""] + HDR
    for name, m in r["models"]["logistic_regression_calibrated"]["test_segments"].items():
        L.append(_row(name, m))
    L += ["", "## Largest logistic coefficients (standardised inputs)", "", "| Feature | Coef |", "|---|--:|"]
    for c in r["models"]["logistic_regression"]["top_coefficients"]:
        L.append(f"| `{c['feature']}` | {c['coef']:+.3f} |")
    (REPORT_DIR / "baseline_report.md").write_text("\n".join(L), encoding="utf-8")


if __name__ == "__main__":
    main()

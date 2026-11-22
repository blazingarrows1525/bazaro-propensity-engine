"""Day 13 — LightGBM for Target A, compared against the Day 12 baselines (real data).

Same split (bazaro.evaluation.split) and metrics (bazaro.evaluation.metrics) as the baselines.
Early stopping on the validation fold; isotonic calibration on the validation fold; test untouched.
Also runs a regularisation sweep for the logistic baseline (C in {0.01, 0.1, 1}) — chosen on VALID —
to check whether the large demographic coefficients survive.

Outputs:
  artifacts/models/lightgbm{,_calibrated}.joblib        (gitignored)
  reports/evaluation/gbm_report.json + .md              (committed)
Run:  python -I scripts/train_gbm.py
"""
from __future__ import annotations

import json
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src"))
# bazaro.models.gbm imports lightgbm BEFORE any sklearn import — required on Windows (OpenMP clash)
from bazaro.models.gbm import DEFAULT_PARAMS, fit_lgbm, to_lgbm_frame  # noqa: E402

import joblib  # noqa: E402
import numpy as np  # noqa: E402
import pandas as pd  # noqa: E402
from sklearn.isotonic import IsotonicRegression  # noqa: E402

from bazaro.evaluation.metrics import evaluate_scores  # noqa: E402
from bazaro.evaluation.split import describe_split, purge_report, time_split  # noqa: E402
from bazaro.models.baselines import make_logistic_pipeline, prepare_xy  # noqa: E402
from bazaro.models.manifest import write_manifest  # noqa: E402

FEATURES = ROOT / "data/processed/features/target_a_features.parquet"
LABELS = ROOT / "data/processed/target_a_labels.parquet"
BASELINE_REPORT = ROOT / "reports/evaluation/baseline_report.json"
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


def verdict(m: dict) -> dict:
    return {"top_decile_lift": {"value": m["top_decile_lift"], "target": TARGETS["top_decile_lift"],
                                "met": m["top_decile_lift"] >= TARGETS["top_decile_lift"]},
            "pr_auc_over_base_rate": {"value": m["pr_auc_over_base_rate"], "target": TARGETS["pr_auc_over_base_rate"],
                                      "met": m["pr_auc_over_base_rate"] >= TARGETS["pr_auc_over_base_rate"]},
            "ece": {"value": m["ece"], "target": TARGETS["ece"], "met": m["ece"] <= TARGETS["ece"]}}


def main():
    MODEL_DIR.mkdir(parents=True, exist_ok=True)
    log("loading features + labels ...")
    feats = pd.read_parquet(FEATURES)
    lab = pd.read_parquet(LABELS)[["observation_id", "label", "is_earliest_in_group"]]
    df = feats.merge(lab, on="observation_id", how="inner")
    train, valid, test = time_split(df)
    meta = ["label", "is_earliest_in_group"]
    Xtr, num_cols, cat_cols = prepare_xy(train.drop(columns=meta))
    Xva, _, _ = prepare_xy(valid.drop(columns=meta))
    Xte, _, _ = prepare_xy(test.drop(columns=meta))
    ytr, yva, yte = (p["label"].to_numpy() for p in (train, valid, test))
    report = {"source": "dunnhumby The Complete Journey (real data) — Target A features v1",
              "split": describe_split(train, valid, test), "purge": purge_report(df), "models": {},
              "calibration": {"method": "isotonic", "fit_on": "valid"}, "targets_from_brief": TARGETS}

    # ---------------- LightGBM
    log("fitting LightGBM (early stopping on valid) ...")
    t0 = time.time()
    model, info = fit_lgbm(Xtr, ytr, Xva, yva, cat_cols)
    fit_s = round(time.time() - t0, 1)
    cats = info["categories"]
    Xva_l, Xte_l = to_lgbm_frame(Xva, cat_cols, cats), to_lgbm_frame(Xte, cat_cols, cats)
    s_va, s_te = model.predict_proba(Xva_l)[:, 1], model.predict_proba(Xte_l)[:, 1]
    gain = pd.Series(model.booster_.feature_importance("gain"), index=Xva_l.columns).sort_values(ascending=False)
    gain = gain / gain.sum()
    report["models"]["lightgbm"] = {
        "fit_seconds": fit_s, "best_iteration": info["best_iteration"], "early_stopping_on": "valid",
        "params": {k: v for k, v in info["params"].items() if k != "n_jobs"},
        "valid": evaluate_scores(yva, s_va), "test": evaluate_scores(yte, s_te),
        "test_segments": segment_metrics(test, s_te),
        "feature_importance_gain_share": [{"feature": k, "share": round(float(v), 4)} for k, v in gain.head(25).items()],
        "n_features_with_zero_gain": int((gain == 0).sum())}
    joblib.dump({"model": model, "categories": cats, "cat_cols": cat_cols}, MODEL_DIR / "lightgbm.joblib")
    log(f"  best_iter={info['best_iteration']}  test PR-AUC={report['models']['lightgbm']['test']['pr_auc']:.4f}")

    # isotonic calibration on VALID scores only
    iso = IsotonicRegression(out_of_bounds="clip").fit(s_va, yva)
    c_te = iso.predict(s_te)
    report["models"]["lightgbm_calibrated"] = {
        "test": evaluate_scores(yte, c_te), "test_segments": segment_metrics(test, c_te),
        "verdict_vs_targets": verdict(evaluate_scores(yte, c_te))}
    joblib.dump({"model": model, "categories": cats, "cat_cols": cat_cols, "calibrator": iso},
                MODEL_DIR / "lightgbm_calibrated.joblib")
    write_manifest(MODEL_DIR, ["target_a"])  # version + SHA256 of the served bundle

    # ---------------- LR regularisation sweep (chosen on VALID)
    log("logistic regularisation sweep (C chosen on valid) ...")
    sweep = []
    for C in (0.01, 0.1, 1.0):
        lr = make_logistic_pipeline(num_cols, cat_cols, C=C).fit(Xtr, ytr)
        names = list(lr.named_steps["prep"].get_feature_names_out())
        coef = lr.named_steps["clf"].coef_[0]
        demo_abs = np.abs([c for n, c in zip(names, coef) if n.startswith("cat__demo")])
        sweep.append({"C": C, "valid": evaluate_scores(yva, lr.predict_proba(Xva)[:, 1]),
                      "test": evaluate_scores(yte, lr.predict_proba(Xte)[:, 1]),
                      "max_abs_demo_coef": round(float(demo_abs.max()), 4),
                      "mean_abs_demo_coef": round(float(demo_abs.mean()), 4)})
    best = max(sweep, key=lambda r: r["valid"]["pr_auc"])
    report["logistic_regularisation_sweep"] = {"selected_on": "valid pr_auc", "best_C": best["C"], "rows": sweep}

    # ---------------- comparison against the committed baseline report
    base = json.loads(BASELINE_REPORT.read_text(encoding="utf-8"))
    report["comparison_test"] = {
        "dummy_prior": base["models"]["dummy_prior"]["test"],
        "logistic_regression_calibrated": base["models"]["logistic_regression_calibrated"]["test"],
        "lightgbm": report["models"]["lightgbm"]["test"],
        "lightgbm_calibrated": report["models"]["lightgbm_calibrated"]["test"]}
    report["comparison_test_segments"] = {
        "logistic_regression_calibrated": base["models"]["logistic_regression_calibrated"]["test_segments"],
        "lightgbm_calibrated": report["models"]["lightgbm_calibrated"]["test_segments"]}

    (REPORT_DIR / "gbm_report.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
    write_markdown(report)
    log("done. " + json.dumps({k: round(v["value"], 4) for k, v in
                               report["models"]["lightgbm_calibrated"]["verdict_vs_targets"].items()}))


HDR = ["| Model / slice | n | Base rate | PR-AUC | PR-AUC ÷ base | ROC-AUC | Top-decile lift | ECE |",
       "|---|--:|--:|--:|--:|--:|--:|--:|"]


def _row(name, m):
    return (f"| {name} | {m['n']:,} | {m['base_rate']:.4f} | {m['pr_auc']:.4f} | {m['pr_auc_over_base_rate']:.2f}x | "
            f"{m['roc_auc']:.4f} | {m['top_decile_lift']:.2f}x | {m['ece']:.4f} |")


def write_markdown(r):
    g = r["models"]["lightgbm"]
    L = ["# Target A — LightGBM vs Baselines (Day 13)", "",
         "> Real dunnhumby data, same chronological split and metric code as Day 12. Early stopping and "
         "isotonic calibration use the validation fold only; the test fold is untouched until final scoring. "
         "Design: `docs/models/GBM_MODEL.md`.", "",
         f"LightGBM: best iteration {g['best_iteration']} (early stopping on valid, PR-AUC), fit {g['fit_seconds']}s, "
         f"params `num_leaves={g['params']['num_leaves']}, lr={g['params']['learning_rate']}, "
         f"min_child_samples={g['params']['min_child_samples']}, lambda_l2={g['params']['lambda_l2']}`.", "",
         "## Test-set comparison (out-of-time)", ""] + HDR
    for k, m in r["comparison_test"].items():
        L.append(_row(k, m))
    L += ["", "## Verdict vs brief targets (calibrated LightGBM, test)", "", "| Metric | Value | Target | Met |", "|---|--:|--:|---|"]
    for k, v in r["models"]["lightgbm_calibrated"]["verdict_vs_targets"].items():
        op = "≤" if k == "ece" else "≥"
        L.append(f"| {k} | {v['value']:.4f} | {op} {v['target']} | {'✅' if v['met'] else '❌'} |")
    L += ["", "## Test segments — calibrated LR vs calibrated LightGBM", "",
          "| Segment | n | Base rate | LR PR-AUC | LGBM PR-AUC | LR lift | LGBM lift | LR ECE | LGBM ECE |",
          "|---|--:|--:|--:|--:|--:|--:|--:|--:|"]
    lrS, gbS = r["comparison_test_segments"]["logistic_regression_calibrated"], r["comparison_test_segments"]["lightgbm_calibrated"]
    for k in gbS:
        a, b = lrS.get(k), gbS[k]
        if a:
            L.append(f"| {k} | {b['n']:,} | {b['base_rate']:.4f} | {a['pr_auc']:.4f} | {b['pr_auc']:.4f} | "
                     f"{a['top_decile_lift']:.2f}x | {b['top_decile_lift']:.2f}x | {a['ece']:.4f} | {b['ece']:.4f} |")
    L += ["", "## Logistic regularisation sweep (C chosen on valid)", "",
          "| C | valid PR-AUC | test PR-AUC | test lift | test ECE | max |demo coef| | mean |demo coef| |",
          "|--:|--:|--:|--:|--:|--:|--:|"]
    for s in r["logistic_regularisation_sweep"]["rows"]:
        L.append(f"| {s['C']} | {s['valid']['pr_auc']:.4f} | {s['test']['pr_auc']:.4f} | {s['test']['top_decile_lift']:.2f}x | "
                 f"{s['test']['ece']:.4f} | {s['max_abs_demo_coef']:.3f} | {s['mean_abs_demo_coef']:.3f} |")
    L += ["", f"Best C on valid: **{r['logistic_regularisation_sweep']['best_C']}**", "",
          "## LightGBM feature importance (share of total gain, top 25)", "", "| Feature | Gain share |", "|---|--:|"]
    for f in g["feature_importance_gain_share"]:
        L.append(f"| `{f['feature']}` | {f['share']:.3f} |")
    L += ["", f"Features with zero gain: {g['n_features_with_zero_gain']}"]
    (REPORT_DIR / "gbm_report.md").write_text("\n".join(L), encoding="utf-8")


if __name__ == "__main__":
    main()

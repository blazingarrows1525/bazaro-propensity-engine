"""Train and evaluate Target B (SYNTHETIC membership signup within 90 days).

Models, all on the same embargoed chronological split (bazaro.evaluation.split.TARGET_B_SPLIT):
    dummy          prior rate (chance)
    rule baseline  rank by real 90-day spend (cust_spend_90): the simple "target big spenders" rule
    logistic       calibrated logistic regression (C chosen on valid)
    LightGBM       early stopping + isotonic calibration on valid
The test fold is scored once. Household-cluster bootstrap intervals are reported because the
test fold has only ~180 positive rows from ~120 households.

Outputs: artifacts/models/target_b_lightgbm_calibrated.joblib   (gitignored)
         reports/evaluation/target_b_report.json + .md           (committed)
Run:  python -I scripts/train_target_b.py
"""
from __future__ import annotations

import json
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src"))
from bazaro.models.gbm import DEFAULT_PARAMS, fit_lgbm, to_lgbm_frame  # noqa: E402  (lightgbm first)
from bazaro.models.manifest import write_manifest  # noqa: E402

import joblib  # noqa: E402
import numpy as np  # noqa: E402
import pandas as pd  # noqa: E402
from sklearn.isotonic import IsotonicRegression  # noqa: E402

from bazaro.evaluation.metrics import evaluate_scores, pr_auc, top_decile_lift  # noqa: E402
from bazaro.evaluation.split import TARGET_B_SPLIT, embargo_split  # noqa: E402
from bazaro.models.baselines import make_logistic_pipeline, prepare_xy  # noqa: E402
from bazaro.synthetic.membership import COEF  # noqa: E402

FEATURES = ROOT / "data/processed/features/target_b_features.parquet"
LABELS = ROOT / "data/synthetic/target_b_labels_SYNTHETIC.parquet"
MODEL_DIR = ROOT / "artifacts/models"
REPORT_DIR = ROOT / "reports/evaluation"
N_BOOT = 500
SEED = 42
BANNER = ("SYNTHETIC labels. These metrics show whether the pipeline can learn the simulated Bazaro Plus "
          "signup process built on real dunnhumby behaviour. They do NOT measure performance on real "
          "membership signups.")


def log(msg):
    print(f"[{time.strftime('%H:%M:%S')}] {msg}", flush=True)


def cluster_bootstrap(y, s, groups, n=N_BOOT, seed=SEED):
    """Resample households (not rows): rows of one household move together."""
    rng = np.random.default_rng(seed)
    uniq, inv = np.unique(groups, return_inverse=True)
    idx_by = [np.nonzero(inv == g)[0] for g in range(len(uniq))]
    pr, lift = [], []
    for _ in range(n):
        pick = rng.integers(0, len(uniq), len(uniq))
        ix = np.concatenate([idx_by[g] for g in pick])
        if 0 < y[ix].sum() < len(ix):
            pr.append(pr_auc(y[ix], s[ix]))
            lift.append(top_decile_lift(y[ix], s[ix]))
    q = lambda a: [round(float(np.percentile(a, 2.5)), 4), round(float(np.percentile(a, 97.5)), 4)]  # noqa: E731
    return {"pr_auc_95ci": q(pr), "top_decile_lift_95ci": q(lift), "replicates": len(pr)}


def main():
    MODEL_DIR.mkdir(parents=True, exist_ok=True)
    feats = pd.read_parquet(FEATURES)
    lab = pd.read_parquet(LABELS)[["observation_id", "label"]]
    df = feats.merge(lab, on="observation_id", how="inner")
    assert len(df) == len(feats)
    tr, va, te = embargo_split(df, **TARGET_B_SPLIT)
    Xtr, num_cols, cat_cols = prepare_xy(tr.drop(columns="label"))
    Xva, _, _ = prepare_xy(va.drop(columns="label"))
    Xte, _, _ = prepare_xy(te.drop(columns="label"))
    ytr, yva, yte = (p["label"].to_numpy() for p in (tr, va, te))
    log(f"train {len(tr):,} ({ytr.mean():.3f}) | valid {len(va):,} ({yva.mean():.3f}) | test {len(te):,} ({yte.mean():.3f})")

    scores, info = {}, {}
    scores["dummy (prior rate)"] = np.full(len(yte), ytr.mean())
    scores["rule: rank by 90-day spend"] = te["cust_spend_90"].fillna(0).rank(pct=True).to_numpy()

    best = None
    for C in (0.01, 0.1, 1.0):
        lr = make_logistic_pipeline(num_cols, cat_cols, C=C).fit(Xtr, ytr)
        v = pr_auc(yva, lr.predict_proba(Xva)[:, 1])
        log(f"  logistic C={C}: valid PR-AUC {v:.4f}")
        if best is None or v > best[0]:
            best = (v, C, lr)
    _, C, lr = best
    iso_lr = IsotonicRegression(out_of_bounds="clip").fit(lr.predict_proba(Xva)[:, 1], yva)
    scores["logistic (calibrated)"] = iso_lr.predict(lr.predict_proba(Xte)[:, 1])
    info["logistic_C"] = C

    gbm, ginfo = fit_lgbm(Xtr, ytr, Xva, yva, cat_cols)
    cats = ginfo["categories"]
    raw_va = gbm.predict_proba(to_lgbm_frame(Xva, cat_cols, cats))[:, 1]
    iso = IsotonicRegression(out_of_bounds="clip").fit(raw_va, yva)
    scores["LightGBM (calibrated)"] = iso.predict(gbm.predict_proba(to_lgbm_frame(Xte, cat_cols, cats))[:, 1])
    info["lightgbm_best_iteration"] = ginfo["best_iteration"]
    joblib.dump({"model": gbm, "calibrator": iso, "categories": cats, "cat_cols": cat_cols,
                 "num_cols": num_cols, "target": "B (SYNTHETIC)", "split": TARGET_B_SPLIT},
                MODEL_DIR / "target_b_lightgbm_calibrated.joblib")
    write_manifest(MODEL_DIR, ["target_b"])  # version + SHA256 of the served bundle

    groups = te["customer_id"].to_numpy()
    first = (te.sort_values("cutoff_day").drop_duplicates("customer_id").index)
    first_mask = te.index.isin(first)
    results = {}
    for name, s in scores.items():
        m = evaluate_scores(yte, s)
        if name.startswith("rule"):
            m["ece"] = None   # a rank is not a probability
        r = {"test": m, "per_scoring_day": {}, "one_row_per_household": evaluate_scores(yte[first_mask], s[first_mask])}
        if name.startswith("rule"):
            r["one_row_per_household"]["ece"] = None
        for d in sorted(te["cutoff_day"].unique()):
            k = (te["cutoff_day"] == d).to_numpy()
            r["per_scoring_day"][str(int(d))] = evaluate_scores(yte[k], s[k])
        if not name.startswith("dummy"):
            r["bootstrap"] = cluster_bootstrap(yte, s, groups)
        results[name] = r
        log(f"  {name:30s} PR-AUC {m['pr_auc']:.4f} ({m['pr_auc_over_base_rate']:.2f}x)  lift {m['top_decile_lift']:.2f}")

    gain = pd.Series(gbm.booster_.feature_importance("gain"), index=gbm.booster_.feature_name())
    gain = (gain / gain.sum()).sort_values(ascending=False)
    rep = {"banner": BANNER, "split": TARGET_B_SPLIT,
           "folds": {f: {"rows": int(len(p)), "positives": int(p["label"].sum()), "base_rate": round(float(p["label"].mean()), 4)}
                     for f, p in (("train", tr), ("valid", va), ("test", te))},
           "model_info": info, "results": results,
           "lightgbm_gain_share_top15": {k: round(float(v), 4) for k, v in gain.head(15).items()},
           "generator_drivers": {k: COEF[k] for k in ("log_spend_60", "baskets_60", "coupon_line_share_180",
                                                       "premium_line_share_180", "recent_membership_offer",
                                                       "household_sd")}}
    (REPORT_DIR / "target_b_report.json").write_text(json.dumps(rep, indent=2, default=str), encoding="utf-8")
    write_md(rep)
    log("done.")


def _f(x, fmt):
    return "n/a" if x is None else format(x, fmt)


def write_md(r):
    L = ["# Target B — model evaluation (SYNTHETIC labels)", "", f"> **{r['banner']}**", "",
         "Split (scoring days): train <= 316, valid 428–456, test 568–596, with 90-day embargo gaps. "
         "Build details and integrity checks: `reports/synthetic/target_b_build_report.md`.", "",
         "| Fold | Rows | Positives | Base rate |", "|---|--:|--:|--:|"]
    L += [f"| {f} | {v['rows']:,} | {v['positives']:,} | {v['base_rate']:.1%} |" for f, v in r["folds"].items()]
    L += ["", "## Test fold (scored once)", "",
          "| Model | PR-AUC | ÷ base rate | ROC-AUC | Top-decile lift | ECE | PR-AUC 95% CI | Lift 95% CI |",
          "|---|--:|--:|--:|--:|--:|---|---|"]
    for name, x in r["results"].items():
        m, b = x["test"], x.get("bootstrap")
        ci = (f"{b['pr_auc_95ci'][0]:.3f}–{b['pr_auc_95ci'][1]:.3f}", f"{b['top_decile_lift_95ci'][0]:.2f}–{b['top_decile_lift_95ci'][1]:.2f}") if b else ("—", "—")
        L.append(f"| {name} | {m['pr_auc']:.3f} | {m['pr_auc_over_base_rate']:.2f}× | {m['roc_auc']:.3f} | "
                 f"{m['top_decile_lift']:.2f}× | {_f(m['ece'], '.4f')} | {ci[0]} | {ci[1]} |")
    L += ["", "Intervals: 500 household-cluster bootstrap replicates of the test fold. The dummy's lift is not "
          "meaningful: every score ties, so its top decile is an arbitrary slice of rows.", "",
          "## One row per household (each household's first test scoring day only)", "",
          "| Model | Rows | PR-AUC | ÷ base rate | Top-decile lift |", "|---|--:|--:|--:|--:|"]
    for name, x in r["results"].items():
        m = x["one_row_per_household"]
        L.append(f"| {name} | {m['n']:,} | {m['pr_auc']:.3f} | {m['pr_auc_over_base_rate']:.2f}× | {m['top_decile_lift']:.2f}× |")
    L += ["", "## By test scoring day", "", "| Model | Day | Rows | Base rate | PR-AUC | Lift | ECE |", "|---|--:|--:|--:|--:|--:|--:|"]
    for name, x in r["results"].items():
        for d, m in x["per_scoring_day"].items():
            L.append(f"| {name} | {d} | {m['n']:,} | {m['base_rate']:.1%} | {m['pr_auc']:.3f} | {m['top_decile_lift']:.2f}× | "
                     f"{'n/a' if name.startswith('rule') else format(m['ece'], '.4f')} |")
    L += ["", "## What the LightGBM learned vs what the generator used", "",
          "| Feature (gain share) | Share |", "|---|--:|"]
    L += [f"| `{k}` | {v:.3f} |" for k, v in r["lightgbm_gain_share_top15"].items()]
    L += ["", "Generator drivers (log-odds per SD): " + ", ".join(f"{k} {v}" for k, v in r["generator_drivers"].items()) + ".",
          "The household taste term is invisible to every feature, which caps how well any model can rank."]
    (REPORT_DIR / "target_b_report.md").write_text("\n".join(L) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()

"""Day 14 — evaluation figures + SHAP explanations for the calibrated LightGBM (real data, test fold).

Inputs : artifacts/models/lightgbm_calibrated.joblib (from scripts/train_gbm.py),
         data/processed/features/target_a_features.parquet, data/processed/target_a_labels.parquet
Outputs: reports/figures/model/*.png                     (committed)
         reports/evaluation/model_evaluation.json + .md   (committed)
Run:  python -I scripts/explain_model.py
"""
from __future__ import annotations

import json
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src"))
from bazaro.models.gbm import to_lgbm_frame  # noqa: E402  (lightgbm before sklearn/shap)

import joblib  # noqa: E402
import matplotlib  # noqa: E402
matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402
import numpy as np  # noqa: E402
import pandas as pd  # noqa: E402
import shap  # noqa: E402
from sklearn.metrics import precision_recall_curve  # noqa: E402

from bazaro.evaluation.curves import decile_table, reliability_table  # noqa: E402
from bazaro.evaluation.figures import draw_beeswarm  # noqa: E402
from bazaro.evaluation.metrics import evaluate_scores  # noqa: E402
from bazaro.evaluation.split import time_split  # noqa: E402
from bazaro.models.baselines import prepare_xy  # noqa: E402

FEATURES = ROOT / "data/processed/features/target_a_features.parquet"
LABELS = ROOT / "data/processed/target_a_labels.parquet"
MODEL = ROOT / "artifacts/models/lightgbm_calibrated.joblib"
FIG = ROOT / "reports/figures/model"
REPORT_DIR = ROOT / "reports/evaluation"
SHAP_SAMPLE = 20_000
SEED = 42


def log(msg):
    print(f"[{time.strftime('%H:%M:%S')}] {msg}", flush=True)


def load_test_fold():
    """The calibrated model bundle and the test fold: (model, cat_cols, calibrator, test, Xte_l)."""
    # joblib/pickle load is safe here: the artifact is produced locally by scripts/train_gbm.py
    # in this repo (gitignored, never downloaded), not from an untrusted source.
    bundle = joblib.load(MODEL)
    model, cats, cat_cols, iso = bundle["model"], bundle["categories"], bundle["cat_cols"], bundle["calibrator"]
    feats = pd.read_parquet(FEATURES)
    lab = pd.read_parquet(LABELS)[["observation_id", "label", "is_earliest_in_group"]]
    df = feats.merge(lab, on="observation_id", how="inner")
    _, _, test = time_split(df)
    Xte, _, _ = prepare_xy(test.drop(columns=["label", "is_earliest_in_group"]))
    return model, cat_cols, iso, test, to_lgbm_frame(Xte, cat_cols, cats)


def shap_on_sample(model, Xte_l):
    """SHAP log-odds contributions on the seeded test sample: (idx, Xs, explainer, sv)."""
    rng = np.random.default_rng(SEED)
    idx = rng.choice(len(Xte_l), size=min(SHAP_SAMPLE, len(Xte_l)), replace=False)
    Xs = Xte_l.iloc[idx]
    explainer = shap.TreeExplainer(model)
    sv = explainer.shap_values(Xs)
    return idx, Xs, explainer, (sv[1] if isinstance(sv, list) else sv)


def main():
    FIG.mkdir(parents=True, exist_ok=True)
    log("loading model + test fold ...")
    model, cat_cols, iso, test, Xte_l = load_test_fold()
    yte = test["label"].to_numpy()
    raw = model.predict_proba(Xte_l)[:, 1]
    p = iso.predict(raw)
    metrics = evaluate_scores(yte, p)
    log(f"test n={len(yte):,} PR-AUC={metrics['pr_auc']:.4f} lift={metrics['top_decile_lift']:.2f} ECE={metrics['ece']:.4f}")

    # ---------------- tables
    dec = decile_table(yte, p)
    rel = reliability_table(yte, p)

    # ---------------- figures: lift by decile, cumulative capture, PR curve, reliability
    fig, ax = plt.subplots(1, 2, figsize=(11, 4))
    ax[0].bar(dec["decile"], dec["lift"], color="#2a6f97"); ax[0].axhline(1, color="grey", ls="--", lw=1)
    ax[0].set_xlabel("score decile (1 = highest)"); ax[0].set_ylabel("lift vs base rate"); ax[0].set_title("Lift by decile (test)")
    ax[1].plot(dec["decile"], dec["cum_capture"] * 100, marker="o", color="#2a6f97")
    ax[1].plot([1, 10], [10, 100], color="grey", ls="--", lw=1, label="random")
    ax[1].set_xlabel("deciles targeted"); ax[1].set_ylabel("% of positives captured"); ax[1].set_title("Cumulative capture (test)"); ax[1].legend()
    fig.tight_layout(); fig.savefig(FIG / "01_lift_and_capture.png", dpi=130); plt.close(fig)

    prec, recall, _ = precision_recall_curve(yte, p)
    # 101-point interpolated curve for the frontend: precision(r) = max precision at recall >= r
    grid = np.round(np.linspace(0, 1, 101), 2)
    pr_points = [{"recall": float(g), "precision": round(float(prec[recall >= g].max()), 5)} for g in grid]
    fig, ax = plt.subplots(1, 2, figsize=(11, 4))
    ax[0].plot(recall, prec, color="#2a6f97"); ax[0].axhline(metrics["base_rate"], color="grey", ls="--", lw=1, label=f"base rate {metrics['base_rate']:.3f}")
    ax[0].set_xlabel("recall"); ax[0].set_ylabel("precision"); ax[0].set_title(f"Precision–recall (PR-AUC {metrics['pr_auc']:.3f})"); ax[0].legend()
    r = rel[rel["n"] > 0]
    ax[1].plot([0, 1], [0, 1], color="grey", ls="--", lw=1)
    ax[1].plot(r["mean_predicted"], r["observed_rate"], marker="o", color="#2a6f97")
    for _, row in r.iterrows():
        ax[1].annotate(f"n={int(row['n']):,}", (row["mean_predicted"], row["observed_rate"]), fontsize=7, xytext=(4, -8), textcoords="offset points")
    ax[1].set_xlabel("mean predicted probability"); ax[1].set_ylabel("observed positive rate"); ax[1].set_title(f"Reliability (ECE {metrics['ece']:.4f})")
    fig.tight_layout(); fig.savefig(FIG / "02_pr_and_reliability.png", dpi=130); plt.close(fig)

    # ---------------- SHAP (TreeExplainer on the uncalibrated booster; log-odds contributions)
    log(f"SHAP on a {SHAP_SAMPLE:,}-row test sample ...")
    idx, Xs, explainer, sv = shap_on_sample(model, Xte_l)
    mean_abs = pd.Series(np.abs(sv).mean(axis=0), index=Xs.columns).sort_values(ascending=False)
    share = mean_abs / mean_abs.sum()

    plt.figure(figsize=(8, 7))
    shap.summary_plot(sv, Xs, plot_type="bar", max_display=20, show=False)
    plt.title("Global importance — mean |SHAP| (log-odds), test sample"); plt.tight_layout()
    plt.savefig(FIG / "03_shap_global_bar.png", dpi=130); plt.close()

    draw_beeswarm(sv, Xs, FIG / "04_shap_beeswarm.png")  # site palette, no title (Loop 8, V-12)

    # ---------------- two local explanations: a high-scored and a low-scored real observation
    locals_ = {}
    ps = p[idx]
    for name, pos in (("high_score", int(np.argmax(ps))), ("low_score", int(np.argmin(ps)))):
        contrib = pd.Series(sv[pos], index=Xs.columns)
        top = contrib.reindex(contrib.abs().sort_values(ascending=False).index).head(10)
        obs = test.iloc[idx[pos]]
        locals_[name] = {"observation_id": int(obs["observation_id"]), "campaign_type": str(obs["campaign_type"]),
                         "target_commodity": str(obs["target_commodity"]), "label": int(obs["label"]),
                         "calibrated_probability": round(float(ps[pos]), 4),
                         "base_value_log_odds": round(float(explainer.expected_value if np.isscalar(explainer.expected_value) else explainer.expected_value[-1]), 4),
                         "top_contributions": [{"feature": f, "value": (None if pd.isna(Xs.iloc[pos][f]) else (str(Xs.iloc[pos][f]) if f in cat_cols else round(float(Xs.iloc[pos][f]), 4))),
                                                "shap_log_odds": round(float(v), 4)} for f, v in top.items()]}
        fig, ax = plt.subplots(figsize=(8, 4.5))
        colors = ["#c0392b" if v > 0 else "#2a6f97" for v in top.values[::-1]]
        ax.barh([f"{f}" for f in top.index[::-1]], top.values[::-1], color=colors)
        ax.axvline(0, color="black", lw=0.8); ax.set_xlabel("SHAP contribution (log-odds)")
        ax.set_title(f"Local explanation — {name.replace('_', ' ')} observation (p={ps[pos]:.3f}, label={int(obs['label'])})")
        fig.tight_layout(); fig.savefig(FIG / f"05_shap_local_{name}.png", dpi=130); plt.close(fig)

    # ---------------- report
    rep = {"source": "dunnhumby The Complete Journey (real data) — calibrated LightGBM, test fold",
           "test_metrics": metrics, "decile_table": dec.round(5).to_dict(orient="records"),
           "reliability_table": rel.round(5).to_dict(orient="records"),
           "pr_curve": {"kind": "interpolated precision at 101 recall levels, test fold", "points": pr_points},
           "shap": {"sample_rows": int(len(idx)), "seed": SEED,
                    "global_mean_abs_share": [{"feature": k, "share": round(float(v), 4)} for k, v in share.head(25).items()],
                    "local_examples": locals_},
           "figures": sorted(f.name for f in FIG.glob("*.png"))}
    (REPORT_DIR / "model_evaluation.json").write_text(json.dumps(rep, indent=2), encoding="utf-8")
    write_markdown(rep)
    log(f"done. figures -> {FIG}")


def write_markdown(r):
    m = r["test_metrics"]
    L = ["# Target A — Model Evaluation & Explanations (Day 14)", "",
         "> Calibrated LightGBM scored once on the out-of-time test fold (real dunnhumby data). "
         "Figures in `reports/figures/model/`. Model card: `docs/model_card/MODEL_CARD_TARGET_A.md`.", "",
         f"Test: n={m['n']:,}, positives={m['positives']:,}, base rate {m['base_rate']:.4f} · PR-AUC {m['pr_auc']:.4f} "
         f"({m['pr_auc_over_base_rate']:.2f}× base) · ROC-AUC {m['roc_auc']:.4f} · top-decile lift {m['top_decile_lift']:.2f}× · ECE {m['ece']:.4f}", "",
         "## Decile table (1 = highest scores)", "",
         "| Decile | n | Positives | Positive rate | Lift | Cum. capture | Mean score |", "|--:|--:|--:|--:|--:|--:|--:|"]
    for d in r["decile_table"]:
        L.append(f"| {d['decile']} | {d['n']:,} | {d['positives']:,} | {d['positive_rate']:.4f} | {d['lift']:.2f}× | {d['cum_capture']:.1%} | {d['mean_score']:.4f} |")
    L += ["", "## Reliability (10 equal-width bins)", "", "| Bin | Range | n | Mean predicted | Observed |", "|--:|---|--:|--:|--:|"]
    for b in r["reliability_table"]:
        if b["n"]:
            L.append(f"| {b['bin']} | {b['lo']:.1f}–{b['hi']:.1f} | {b['n']:,} | {b['mean_predicted']:.4f} | {b['observed_rate']:.4f} |")
    L += ["", f"## Global SHAP importance (mean |SHAP| share, {r['shap']['sample_rows']:,}-row test sample)", "",
          "| Feature | Share |", "|---|--:|"]
    for f in r["shap"]["global_mean_abs_share"][:20]:
        L.append(f"| `{f['feature']}` | {f['share']:.3f} |")
    for name, ex in r["shap"]["local_examples"].items():
        L += ["", f"## Local explanation — {name.replace('_', ' ')} observation", "",
              f"observation {ex['observation_id']} · {ex['campaign_type']} · `{ex['target_commodity']}` · "
              f"calibrated p = {ex['calibrated_probability']} · actual label = {ex['label']}", "",
              "| Feature | Value | SHAP (log-odds) |", "|---|---|--:|"]
        for c in ex["top_contributions"]:
            L.append(f"| `{c['feature']}` | {c['value']} | {c['shap_log_odds']:+.3f} |")
    L += ["", "## Figures", ""] + [f"- `{f}`" for f in r["figures"]]
    (REPORT_DIR / "model_evaluation.md").write_text("\n".join(L), encoding="utf-8")


if __name__ == "__main__":
    main()

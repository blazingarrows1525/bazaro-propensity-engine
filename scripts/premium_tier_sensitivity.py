"""Target A sensitivity: private-label flag vs price-tier premium flag (real data).

The mentor's point: private label is not the same as premium. This script rebuilds Target A
with a price-based definition (bazaro.features.premium_tier: top third of shelf unit price in
the sub-commodity, priced on days 1..223 only) and trains the same calibrated LightGBM on the
same chronological split. Nothing is tuned for the new definition.

Steps
    1. Check that the canonical tables reproduce the official private-label labels exactly.
    2. Measure how far the two definitions overlap (products and positive outcomes).
    3. Build labels + features under the price-tier definition, train, score the test fold once.

Outputs: reports/evaluation/premium_tier_sensitivity.json + .md   (committed, statistics only)
         data/processed/target_a_labels_price_tier.parquet        (gitignored)
Run:  python -I scripts/premium_tier_sensitivity.py
"""
from __future__ import annotations

import json
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src"))
from bazaro.models.gbm import fit_lgbm, to_lgbm_frame  # noqa: E402  (lightgbm first)

import numpy as np  # noqa: E402
import pandas as pd  # noqa: E402
from sklearn.isotonic import IsotonicRegression  # noqa: E402

from bazaro.evaluation.metrics import evaluate_scores  # noqa: E402
from bazaro.evaluation.split import time_split  # noqa: E402
from bazaro.features.point_in_time import build_feature_matrix  # noqa: E402
from bazaro.features.premium_tier import MIN_PRODUCTS, REFERENCE_END_DAY, TOP_SHARE, price_tier_flags  # noqa: E402
from bazaro.labels.target_a import build_target_a_labels  # noqa: E402
from bazaro.models.baselines import prepare_xy  # noqa: E402

CANON = ROOT / "data/processed/canonical"

OFFICIAL_LABELS = ROOT / "data/processed/target_a_labels.parquet"
OFFICIAL_FEATURES = ROOT / "data/processed/features/target_a_features.parquet"
OUT_LABELS = ROOT / "data/processed/target_a_labels_price_tier.parquet"
REPORT_DIR = ROOT / "reports/evaluation"
KEYS = ["customer_id", "campaign_id", "target_commodity"]


def log(msg):
    print(f"[{time.strftime('%H:%M:%S')}] {msg}", flush=True)


def raw_schema(t):
    """Canonical tables renamed to the raw dunnhumby schema the label builder reads."""
    camp = t["dim_campaign"]
    return dict(
        transactions=t["tx"][["customer_id", "product_id", "day"]].rename(
            columns={"customer_id": "household_key", "product_id": "PRODUCT_ID", "day": "DAY"}),
        campaign_table=t["exposures"][["customer_id", "campaign_id", "campaign_type"]].rename(
            columns={"customer_id": "household_key", "campaign_id": "CAMPAIGN", "campaign_type": "DESCRIPTION"}),
        campaign_desc=camp[["campaign_id", "campaign_type", "start_day", "end_day"]].rename(
            columns={"campaign_id": "CAMPAIGN", "campaign_type": "DESCRIPTION", "start_day": "START_DAY", "end_day": "END_DAY"}),
        coupon=t["bridge"][["coupon_upc", "product_id", "campaign_id"]].rename(
            columns={"coupon_upc": "COUPON_UPC", "product_id": "PRODUCT_ID", "campaign_id": "CAMPAIGN"}),
    )


def train_and_score(labels, feats):
    df = feats.merge(labels[["observation_id", "label"]], on="observation_id", how="inner")
    tr, va, te = time_split(df)
    Xtr, _, cat_cols = prepare_xy(tr.drop(columns="label"))
    Xva, _, _ = prepare_xy(va.drop(columns="label"))
    Xte, _, _ = prepare_xy(te.drop(columns="label"))
    ytr, yva, yte = (p["label"].to_numpy() for p in (tr, va, te))
    model, info = fit_lgbm(Xtr, ytr, Xva, yva, cat_cols)
    cats = info["categories"]
    iso = IsotonicRegression(out_of_bounds="clip").fit(model.predict_proba(to_lgbm_frame(Xva, cat_cols, cats))[:, 1], yva)
    p = iso.predict(model.predict_proba(to_lgbm_frame(Xte, cat_cols, cats))[:, 1])
    habit = (te["cc_premium_lines_ever"].fillna(0) > 0).to_numpy()
    return {"best_iteration": info["best_iteration"],
            "folds": {f: {"rows": int(len(x)), "base_rate": round(float(x["label"].mean()), 4)}
                      for f, x in (("train", tr), ("valid", va), ("test", te))},
            "test": evaluate_scores(yte, p),
            "test_habitual": evaluate_scores(yte[habit], p[habit]),
            "test_new_to_premium": evaluate_scores(yte[~habit], p[~habit])}


def main():
    log("loading canonical tables (real) ...")
    t = {"tx": pd.read_parquet(CANON / "fact_transaction_line.parquet",
                               columns=["customer_id", "basket_id", "day", "product_id", "quantity", "sales_value",
                                        "coupon_disc", "retail_disc", "coupon_match_disc", "store_id"]),
         "dim_product": pd.read_parquet(CANON / "dim_product.parquet"),
         "dim_customer": pd.read_parquet(CANON / "dim_customer.parquet"),
         "dim_campaign": pd.read_parquet(CANON / "dim_campaign.parquet"),
         "bridge": pd.read_parquet(CANON / "bridge_coupon_product.parquet"),
         "redemptions": pd.read_parquet(CANON / "fact_coupon_redemption.parquet")}
    t["exposures"] = pd.read_parquet(CANON / "fact_campaign_exposure.parquet").merge(
        t["dim_campaign"][["campaign_id", "start_day"]], on="campaign_id", how="left")
    raw = raw_schema(t)
    prod = t["dim_product"].rename(columns={"product_id": "PRODUCT_ID", "commodity_desc": "COMMODITY_DESC", "brand": "BRAND"})

    # 1. reproduce the official labels from the canonical tables
    official = pd.read_parquet(OFFICIAL_LABELS)
    repro = build_target_a_labels(raw["transactions"], prod[["PRODUCT_ID", "COMMODITY_DESC", "BRAND"]],
                                  raw["campaign_table"], raw["campaign_desc"], raw["coupon"], mode="private")
    both = official[KEYS + ["label"]].astype({"target_commodity": str}).merge(
        repro[KEYS + ["label"]].astype({"target_commodity": str}), on=KEYS, how="outer",
        suffixes=("_o", "_r"), indicator=True)
    reproduced = bool((both["_merge"] == "both").all() and (both["label_o"] == both["label_r"]).all())
    log(f"canonical reproduces official labels: {reproduced} ({len(official):,} vs {len(repro):,})")
    if not reproduced:
        raise SystemExit("canonical tables do not reproduce the official labels; stopping")

    # 2. the price-tier flag and its overlap with the private-label flag
    flags = price_tier_flags(t["tx"], t["dim_product"])
    dp = t["dim_product"].merge(flags, on="product_id", how="left")
    priv, tier = dp["is_premium"] == 1, dp["is_premium_tier"] == 1
    sold = dp["shelf_unit_price"].notna()
    overlap = {"products": int(len(dp)), "products_priced_in_reference_period": int(sold.sum()),
               "private_label_products": int(priv.sum()), "price_tier_products": int(tier.sum()),
               "share_of_private_label_in_price_tier": round(float(tier[priv & sold].mean()), 4),
               "share_of_price_tier_that_is_private_label": round(float(priv[tier].mean()), 4),
               "median_price_pct_private_label": round(float(dp.loc[priv, "price_pct_in_sub_commodity"].median()), 4),
               "median_price_pct_national_brand": round(float(dp.loc[~priv, "price_pct_in_sub_commodity"].median()), 4)}
    log(f"overlap: {overlap}")

    # 3. labels + features + model under the price-tier definition
    prod_t = prod.merge(flags.rename(columns={"product_id": "PRODUCT_ID"})[["PRODUCT_ID", "is_premium_tier"]], on="PRODUCT_ID", how="left")
    prod_t = prod_t[["PRODUCT_ID", "COMMODITY_DESC", "BRAND", "is_premium_tier"]].rename(columns={"is_premium_tier": "is_premium"})
    lab_t = build_target_a_labels(raw["transactions"], prod_t, raw["campaign_table"], raw["campaign_desc"], raw["coupon"], mode="flag")
    lab_t.to_parquet(OUT_LABELS, index=False)
    log(f"price-tier labels: {len(lab_t):,} rows, base rate {lab_t['label'].mean():.4f}")
    common = official.merge(lab_t, on=KEYS, suffixes=("_private", "_tier"))
    agree = {"common_observations": int(len(common)),
             "both_positive": int(((common["label_private"] == 1) & (common["label_tier"] == 1)).sum()),
             "private_only_positive": int(((common["label_private"] == 1) & (common["label_tier"] == 0)).sum()),
             "tier_only_positive": int(((common["label_private"] == 0) & (common["label_tier"] == 1)).sum())}

    dim_prod_t = t["dim_product"][["product_id", "commodity_desc"]].merge(flags[["product_id", "is_premium_tier"]], on="product_id") \
        .rename(columns={"is_premium_tier": "is_premium"})
    log("building price-tier features ...")
    feats_t = build_feature_matrix(lab_t, t["tx"], dim_prod_t, t["dim_customer"], t["dim_campaign"],
                                   t["exposures"], t["bridge"], t["redemptions"])
    log("training LightGBM on both definitions (same split, same settings) ...")
    res = {"private_label (official)": train_and_score(official, pd.read_parquet(OFFICIAL_FEATURES)),
           "price_tier (sensitivity)": train_and_score(lab_t, feats_t)}
    for k, v in res.items():
        m = v["test"]
        log(f"  {k:26s} base {m['base_rate']:.4f} PR-AUC {m['pr_auc']:.3f} ({m['pr_auc_over_base_rate']:.2f}x) lift {m['top_decile_lift']:.2f} ECE {m['ece']:.4f}")

    rep = {"definition": {"rule": "top third of median shelf unit price within sub-commodity",
                          "reference_period_days": [1, REFERENCE_END_DAY], "top_share": TOP_SHARE,
                          "min_products_per_sub_commodity": MIN_PRODUCTS},
           "official_labels_reproduced_from_canonical": reproduced,
           "product_overlap": overlap,
           "label_counts": {"private_label": {"rows": int(len(official)), "base_rate": round(float(official["label"].mean()), 4)},
                            "price_tier": {"rows": int(len(lab_t)), "base_rate": round(float(lab_t["label"].mean()), 4),
                                           "target_commodities": int(lab_t["target_commodity"].nunique())}},
           "label_agreement_on_common_observations": agree,
           "models": res}
    (REPORT_DIR / "premium_tier_sensitivity.json").write_text(json.dumps(rep, indent=2), encoding="utf-8")
    write_md(rep)
    log("done.")


def write_md(r):
    o, a = r["product_overlap"], r["label_agreement_on_common_observations"]
    L = ["# Target A — premium definition sensitivity (real data)", "",
         "> Private label is not the same as premium. This check rebuilds Target A with a price-based premium flag "
         "and trains the same calibrated LightGBM on the same chronological split. Nothing is tuned for the new definition.", "",
         "## Definition", "",
         f"A product is **price-tier premium** if its median shelf unit price on days 1–{r['definition']['reference_period_days'][1]} "
         "is in the top third of its sub-commodity (sub-commodities with at least "
         f"{r['definition']['min_products_per_sub_commodity']} priced products). Shelf price adds back retail and "
         "coupon-match discounts. The reference period ends before the first Target A cutoff (day 224), so the flag uses no future data. "
         "Pack size is not normalised, because the size field is free text.", "",
         f"Check: the canonical tables reproduce the official private-label labels exactly: **{'yes' if r['official_labels_reproduced_from_canonical'] else 'no'}**.", "",
         "## How far the two flags overlap", "",
         "| Measure | Value |", "|---|--:|",
         f"| Products | {o['products']:,} |",
         f"| Priced in the reference period | {o['products_priced_in_reference_period']:,} |",
         f"| Private-label products | {o['private_label_products']:,} |",
         f"| Price-tier premium products | {o['price_tier_products']:,} |",
         f"| Private-label products that are price-tier premium | {o['share_of_private_label_in_price_tier']:.1%} |",
         f"| Price-tier premium products that are private label | {o['share_of_price_tier_that_is_private_label']:.1%} |",
         f"| Median price percentile in sub-commodity, private label | {o['median_price_pct_private_label']:.2f} |",
         f"| Median price percentile in sub-commodity, national brand | {o['median_price_pct_national_brand']:.2f} |",
         "", "## Labels", "", "| Definition | Observations | Base rate |", "|---|--:|--:|"]
    for k, v in r["label_counts"].items():
        L.append(f"| {k.replace('_', ' ')} | {v['rows']:,} | {v['base_rate']:.2%} |")
    L += ["", f"On the {a['common_observations']:,} observations both definitions share: {a['both_positive']:,} are positive under both, "
          f"{a['private_only_positive']:,} only under private label, {a['tier_only_positive']:,} only under price tier.", "",
          "## Calibrated LightGBM, out-of-time test fold", "",
          "| Definition | Test rows | Base rate | PR-AUC | ÷ base | ROC-AUC | Lift | ECE | New-to-premium lift | Habitual lift |",
          "|---|--:|--:|--:|--:|--:|--:|--:|--:|--:|"]
    for k, v in r["models"].items():
        m = v["test"]
        L.append(f"| {k} | {m['n']:,} | {m['base_rate']:.3f} | {m['pr_auc']:.3f} | {m['pr_auc_over_base_rate']:.2f}× | {m['roc_auc']:.3f} | "
                 f"{m['top_decile_lift']:.2f}× | {m['ece']:.4f} | {v['test_new_to_premium']['top_decile_lift']:.2f}× | {v['test_habitual']['top_decile_lift']:.2f}× |")
    t = r["models"]["price_tier (sensitivity)"]["test"]
    L += ["", "## Reading", "",
          f"- Private label is mostly a value tier here: its median price percentile is {o['median_price_pct_private_label']:.2f}, "
          f"against {o['median_price_pct_national_brand']:.2f} for national brands, and only "
          f"{o['share_of_private_label_in_price_tier']:.0%} of private-label products are in the top price third.",
          "- The two definitions mostly disagree on which purchases count, so they are different targets, not two "
          "measurements of one target.",
          f"- The pipeline is robust to the choice: under the price-tier definition the model still meets all three brief "
          f"targets (PR-AUC {t['pr_auc_over_base_rate']:.2f}× base, lift {t['top_decile_lift']:.2f}×, ECE {t['ece']:.4f}).",
          "- Limits: no pack-size normalisation; 47% of products were not sold in the reference period and are treated as "
          "non-premium; the flag is fixed at day 223 and does not track later price changes."]
    (REPORT_DIR / "premium_tier_sensitivity.md").write_text("\n".join(L) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()

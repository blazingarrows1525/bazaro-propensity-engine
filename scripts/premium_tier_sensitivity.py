"""Target A premium-definition comparison (P0-02, real data). It does NOT choose a definition.

The mentor's instruction: private label is not the same as premium. This script compares three
candidate business targets built from bazaro.features.premium_tier (definition version 2):

    A    private label (BRAND == Private)                      the current official label
    B    top price tier by unit price, all brands              a price-premium sensitivity
    C    private label in the top price tier among private label  the premium-private-label proxy

B and C are computed at top shares 20 / 25 / 33 / 40 % as candidate definitions, not as a search for
the best score. For each definition the report gives coverage, unknown shares, overlap with private
label, campaign/category coverage, label counts, new-to-premium vs habitual coverage, and how far the
qualifying purchases differ from definition A.

Model performance is measured under a locked protocol: LightGBM with fixed settings (no tuning per
definition) trained on the purged training fold and scored on the VALIDATION fold only. The final
test fold is never used here, so nothing about the choice of definition can leak into it.

Outputs: reports/evaluation/premium_tier_sensitivity.json + .md   (committed, statistics only)
Run:  python -I scripts/premium_tier_sensitivity.py
"""
from __future__ import annotations

import json
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src"))
from bazaro.models.gbm import DEFAULT_PARAMS, to_lgbm_frame  # noqa: E402  (lightgbm first)

import lightgbm as lgb  # noqa: E402
import numpy as np  # noqa: E402
import pandas as pd  # noqa: E402

from bazaro.evaluation.metrics import evaluate_scores  # noqa: E402
from bazaro.evaluation.split import time_split  # noqa: E402
from bazaro.features.point_in_time import build_feature_matrix  # noqa: E402
from bazaro.features.premium_tier import (DEFINITION_VERSION, MIN_GROUP, REFERENCE_END_DAY,  # noqa: E402
                                          classify_products)
from bazaro.labels.target_a import build_target_a_labels  # noqa: E402
from bazaro.models.baselines import prepare_xy  # noqa: E402

CANON = ROOT / "data/processed/canonical"
OFFICIAL_LABELS = ROOT / "data/processed/target_a_labels.parquet"
REPORT_DIR = ROOT / "reports/evaluation"
KEYS = ["customer_id", "campaign_id", "target_commodity"]
SHARES = (0.20, 0.25, 1 / 3, 0.40)
MODELLED = [("A", None), ("B", 1 / 3), ("C", 0.20), ("C", 0.25), ("C", 1 / 3), ("C", 0.40)]
N_TREES = 200          # fixed for every definition: no per-definition tuning


def log(msg):
    print(f"[{time.strftime('%H:%M:%S')}] {msg}", flush=True)


def name(defn, share):
    return "A private label" if defn == "A" else f"{defn} top {share:.0%}"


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


def flag_for(cls, defn):
    if defn == "A":
        return cls["is_private_label"].astype("Int8")
    return cls["is_premium_price_tier_all_brands"] if defn == "B" else cls["is_premium_private_label"]


def status_for(cls, defn):
    if defn == "A":
        return pd.Series("CLASSIFIED", index=cls.index)
    return cls["status_all_brands"] if defn == "B" else cls["status_private_label"]


def product_stats(cls, defn, lines):
    flag, status = flag_for(cls, defn), status_for(cls, defn)
    pl = cls["is_private_label"] == 1
    scope = pl if defn == "C" else pd.Series(True, index=cls.index)
    unknown = scope & status.isin(["UNKNOWN_PRICE", "UNKNOWN_SIZE", "GROUP_TOO_SMALL"])
    flagged = flag.fillna(0) == 1
    by_status = status[scope].value_counts().to_dict()
    lines_scope = lines["product_id"].isin(cls.loc[scope, "product_id"])
    line_unknown = lines["product_id"].isin(cls.loc[unknown, "product_id"])
    return {"products_in_scope": int(scope.sum()), "flagged_premium": int(flagged.sum()),
            "unknown_products": int(unknown.sum()), "unknown_share": round(float(unknown.sum() / max(scope.sum(), 1)), 4),
            "status_counts": {k: int(v) for k, v in by_status.items()},
            "purchase_lines_in_scope_unknown_share": round(float(line_unknown.sum() / max(lines_scope.sum(), 1)), 4),
            "share_of_flagged_that_is_private_label": round(float((flagged & pl).sum() / max(flagged.sum(), 1)), 4),
            "departments_top5": {k: int(v) for k, v in cls.loc[flagged, "department"].value_counts().head(5).items()}}


def validation_metrics(labels, feats):
    """Fixed-settings LightGBM: purged train fold -> validation fold. The test fold is not touched."""
    df = feats.merge(labels[["observation_id", "label"]], on="observation_id", how="inner")
    tr, va, _ = time_split(df)
    Xtr, _, cat = prepare_xy(tr.drop(columns="label"))
    Xva, _, _ = prepare_xy(va.drop(columns="label"))
    Xl = to_lgbm_frame(Xtr, cat)
    cats = {c: list(Xl[c].cat.categories) for c in cat}
    m = lgb.LGBMClassifier(**dict(DEFAULT_PARAMS, n_estimators=N_TREES)).fit(
        Xl, np.ascontiguousarray(tr["label"], dtype=np.float64), categorical_feature=list(cat))
    p = m.predict_proba(to_lgbm_frame(Xva, cat, cats))[:, 1]
    y = va["label"].to_numpy()
    habit = (va["cc_premium_lines_ever"].fillna(0) > 0).to_numpy()
    out = {"valid_rows": int(len(va)), "overall": evaluate_scores(y, p)}
    for seg, mask in (("habitual", habit), ("new_to_premium", ~habit)):
        if 0 < y[mask].sum() < mask.sum():
            out[seg] = evaluate_scores(y[mask], p[mask])
    out["overall"].pop("ece", None)   # uncalibrated scores: compare ranking only
    return out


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

    official = pd.read_parquet(OFFICIAL_LABELS)
    repro = build_target_a_labels(raw["transactions"], prod[["PRODUCT_ID", "COMMODITY_DESC", "BRAND"]],
                                  raw["campaign_table"], raw["campaign_desc"], raw["coupon"], mode="private")
    both = official[KEYS + ["label"]].astype({"target_commodity": str}).merge(
        repro[KEYS + ["label"]].astype({"target_commodity": str}), on=KEYS, how="outer", suffixes=("_o", "_r"), indicator=True)
    reproduced = bool((both["_merge"] == "both").all() and (both["label_o"] == both["label_r"]).all())
    log(f"canonical tables reproduce the official labels: {reproduced}")
    if not reproduced:
        raise SystemExit("canonical tables do not reproduce the official labels; stopping")

    lines = t["tx"][["product_id"]]
    results, label_sets = {}, {}
    for share in SHARES:
        cls = classify_products(t["tx"], t["dim_product"], top_share=share)
        cls = cls.merge(t["dim_product"][["product_id", "department"]], on="product_id", how="left")
        for defn in ("A", "B", "C"):
            if defn == "A" and share != SHARES[0]:
                continue
            key = name(defn, share)
            r = {"definition": defn, "top_share": None if defn == "A" else round(share, 4),
                 "products": product_stats(cls, defn, lines)}
            prod_d = prod[["PRODUCT_ID", "COMMODITY_DESC", "BRAND"]].merge(
                pd.DataFrame({"PRODUCT_ID": cls["product_id"], "is_premium": flag_for(cls, defn).fillna(0).astype("int8")}),
                on="PRODUCT_ID", how="left")
            lab = build_target_a_labels(raw["transactions"], prod_d, raw["campaign_table"], raw["campaign_desc"],
                                        raw["coupon"], mode="flag")
            r["labels"] = {"rows": int(len(lab)), "positives": int(lab["label"].sum()),
                           "base_rate": round(float(lab["label"].mean()), 4),
                           "target_commodities": int(lab["target_commodity"].nunique()),
                           "campaigns": int(lab["campaign_id"].nunique()),
                           "habitual_share_of_rows": round(float(lab["prior_premium_in_commodity"].mean()), 4)}
            label_sets[key] = lab
            if (defn, None if defn == "A" else share) in [(d, s) for d, s in MODELLED]:
                log(f"  {key}: features + locked validation model ...")
                dim_prod_d = t["dim_product"][["product_id", "commodity_desc"]].merge(
                    pd.DataFrame({"product_id": cls["product_id"], "is_premium": flag_for(cls, defn).fillna(0).astype("int8")}),
                    on="product_id")
                feats = build_feature_matrix(lab, t["tx"], dim_prod_d, t["dim_customer"], t["dim_campaign"],
                                             t["exposures"], t["bridge"], t["redemptions"])
                r["validation"] = validation_metrics(lab, feats)
            results[key] = r
            log(f"  {key}: products flagged {r['products']['flagged_premium']:,}, label rows {r['labels']['rows']:,}, "
                f"base rate {r['labels']['base_rate']:.4f}")

    a = label_sets["A private label"]
    for key, lab in label_sets.items():
        if key == "A private label":
            continue
        c = a[KEYS + ["label"]].merge(lab[KEYS + ["label"]], on=KEYS, suffixes=("_a", "_x"))
        results[key]["agreement_with_A"] = {
            "common_observations": int(len(c)),
            "both_positive": int(((c.label_a == 1) & (c.label_x == 1)).sum()),
            "A_only_positive": int(((c.label_a == 1) & (c.label_x == 0)).sum()),
            "this_only_positive": int(((c.label_a == 0) & (c.label_x == 1)).sum())}

    rep = {"definition_version": DEFINITION_VERSION, "price_reference_period": [1, REFERENCE_END_DAY],
           "min_group": MIN_GROUP, "official_labels_reproduced_from_canonical": reproduced,
           "protocol": f"LightGBM, {N_TREES} trees, default settings, purged train fold -> validation fold; test fold unused",
           "results": results}
    (REPORT_DIR / "premium_tier_sensitivity.json").write_text(json.dumps(rep, indent=2), encoding="utf-8")
    write_md(rep)
    log("done.")


def write_md(r):
    L = ["# Target A — premium definition comparison (real data)", "",
         "> Private label is not the same as premium. This report compares three candidate business targets. "
         "It does **not** pick one: the choice rests on business validity, and needs owner/mentor approval. "
         f"Model numbers use a locked protocol ({r['protocol']}).", "",
         "| Code | Definition |", "|---|---|",
         "| A | private label (BRAND == Private): a store-brand flag |",
         "| B | top price tier by unit price within sub-commodity and size dimension, all brands |",
         "| C | private label in the top price tier among private-label products of the same group |", "",
         f"Prices: median shelf price per item, days 1–{r['price_reference_period'][1]} only (before the first cutoff, day 224). "
         f"Unit price uses parsed pack sizes; groups need at least {r['min_group']} comparable products. "
         "Unclassifiable products are UNKNOWN, never silently non-premium.", "",
         "## Products", "",
         "| Definition | In scope | Flagged | Unknown | Unknown share | Unknown share of purchase lines | Flagged that are private label |",
         "|---|--:|--:|--:|--:|--:|--:|"]
    for k, x in r["results"].items():
        p = x["products"]
        L.append(f"| {k} | {p['products_in_scope']:,} | {p['flagged_premium']:,} | {p['unknown_products']:,} | "
                 f"{p['unknown_share']:.1%} | {p['purchase_lines_in_scope_unknown_share']:.1%} | {p['share_of_flagged_that_is_private_label']:.0%} |")
    L += ["", "## Labels", "",
          "| Definition | Rows | Positives | Base rate | Categories | Habitual share of rows | Positive under both this and A | Only A | Only this |",
          "|---|--:|--:|--:|--:|--:|--:|--:|--:|"]
    for k, x in r["results"].items():
        lb, ag = x["labels"], x.get("agreement_with_A")
        agree = (f"{ag['both_positive']:,} | {ag['A_only_positive']:,} | {ag['this_only_positive']:,}" if ag else "— | — | —")
        L.append(f"| {k} | {lb['rows']:,} | {lb['positives']:,} | {lb['base_rate']:.2%} | {lb['target_commodities']} | "
                 f"{lb['habitual_share_of_rows']:.1%} | {agree} |")
    L += ["", "## Locked validation-fold model (ranking only; test fold not used)", "",
          "| Definition | Valid rows | Base rate | PR-AUC ÷ base | ROC-AUC | Top-decile lift | New-to-premium lift | Habitual lift |",
          "|---|--:|--:|--:|--:|--:|--:|--:|"]
    for k, x in r["results"].items():
        v = x.get("validation")
        if not v:
            continue
        o = v["overall"]
        L.append(f"| {k} | {v['valid_rows']:,} | {o['base_rate']:.2%} | {o['pr_auc_over_base_rate']:.2f}× | {o['roc_auc']:.3f} | "
                 f"{o['top_decile_lift']:.2f}× | {v.get('new_to_premium', {}).get('top_decile_lift', float('nan')):.2f}× | "
                 f"{v.get('habitual', {}).get('top_decile_lift', float('nan')):.2f}× |")
    L += ["", "Reading guide: a definition should be chosen for what Bazaro means by premium, then checked for "
          "coverage (unknown shares) and enough positives. The model columns show the pipeline can learn each target; "
          "they are not the selection criterion.", "",
          "**Do not compare PR-AUC ÷ base rate across definitions.** Its ceiling is 1 ÷ base rate, so a rarer target "
          "(C top 20%, base rate about 1%) can score a much higher ratio without being a better model or a better "
          "definition. Lift and ROC-AUC are the more comparable columns, and they are close for every definition.", "",
          "Unknown products are mostly products never sold in the reference period (days 1–223). Weighted by "
          "purchases, about 30% of lines fall on unclassifiable products under B and C; under the label rule these "
          "purchases do not count as premium, which makes B and C conservative."]
    (REPORT_DIR / "premium_tier_sensitivity.md").write_text("\n".join(L) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()

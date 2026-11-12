"""Build Target A labels from the real dunnhumby data and write outputs + stats.

Usage:
    python -I scripts/build_target_a_labels.py <csv_dir> [--mode private|any]
"""
import sys, os, json
import pandas as pd

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "src"))
from bazaro.labels.target_a import build_target_a_labels  # noqa: E402


def main():
    d = sys.argv[1]
    mode = "private"
    if "--mode" in sys.argv:
        mode = sys.argv[sys.argv.index("--mode") + 1]

    print("loading source tables ...")
    tx = pd.read_csv(f"{d}/transaction_data.csv",
                     usecols=["household_key", "PRODUCT_ID", "DAY"],
                     dtype={"household_key": "int32", "PRODUCT_ID": "int32", "DAY": "int16"})
    product = pd.read_csv(f"{d}/product.csv", usecols=["PRODUCT_ID", "COMMODITY_DESC", "BRAND"])
    campaign_table = pd.read_csv(f"{d}/campaign_table.csv")
    campaign_desc = pd.read_csv(f"{d}/campaign_desc.csv")
    coupon = pd.read_csv(f"{d}/coupon.csv", usecols=["COUPON_UPC", "PRODUCT_ID", "CAMPAIGN"])

    print(f"building labels (mode={mode}) ...")
    labels = build_target_a_labels(tx, product, campaign_table, campaign_desc, coupon, mode=mode)

    os.makedirs("data/processed", exist_ok=True)
    os.makedirs("reports/evaluation", exist_ok=True)
    labels.to_parquet("data/processed/target_a_labels.parquet", index=False)
    labels.head(50).to_csv("data/processed/target_a_labels_sample.csv", index=False)

    pos = int(labels["label"].sum()); n = int(len(labels))
    stats = {
        "mode": mode,
        "observations": n,
        "positives": pos,
        "positive_base_rate": round(pos / n, 5) if n else None,
        "unique_customers": int(labels["customer_id"].nunique()),
        "unique_commodities": int(labels["target_commodity"].nunique()),
        "unique_campaigns": int(labels["campaign_id"].nunique()),
        "censored_excluded": labels.attrs.get("censored_excluded"),
        "max_day": labels.attrs.get("max_day"),
        "overlap_multi_group_obs": int((labels["overlap_group_size"] > 1).sum()),
        "earliest_in_group_obs": int(labels["is_earliest_in_group"].sum()),
        "prior_premium_rate": round(float(labels["prior_premium_in_commodity"].mean()), 5),
        "by_campaign_type": {k: {"n": int(v), "pos_rate": round(float(labels.loc[labels.campaign_type == k, "label"].mean()), 5)}
                              for k, v in labels["campaign_type"].value_counts().items()},
        "base_rate_earliest_only": round(float(labels.loc[labels.is_earliest_in_group == 1, "label"].mean()), 5),
        "pos_rate_prior_buyers": round(float(labels.loc[labels.prior_premium_in_commodity == 1, "label"].mean()), 5),
        "pos_rate_non_prior_buyers": round(float(labels.loc[labels.prior_premium_in_commodity == 0, "label"].mean()), 5),
    }
    with open("reports/evaluation/target_a_label_stats.json", "w") as f:
        json.dump(stats, f, indent=2)
    print("\n== Target A label stats ==")
    print(json.dumps(stats, indent=2))


if __name__ == "__main__":
    main()

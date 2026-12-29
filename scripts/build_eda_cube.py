"""Build the aggregate cube behind the website's interactive EDA (src/bazaro/eda_cube.py).

    python -I scripts/build_eda_cube.py <csv_dir>

Reads the raw dunnhumby CSV files and the Target A labels and features (data/processed/), so run
build_target_a_labels.py and build_features.py first. Writes reports/eda/eda_dashboard.json: totals over
many households only, no identifiers. Then run scripts/export_web_data.py to pass it to the web app.
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src"))
from bazaro import eda_cube as ec  # noqa: E402

OUT = ROOT / "reports/eda/eda_dashboard.json"


def load(d: Path):
    tx = pd.read_csv(d / "transaction_data.csv", usecols=["household_key", "BASKET_ID", "DAY", "PRODUCT_ID", "SALES_VALUE", "TRANS_TIME", "WEEK_NO", "RETAIL_DISC", "COUPON_DISC", "COUPON_MATCH_DISC"],
                     dtype={"household_key": "int32", "DAY": "int16", "PRODUCT_ID": "int32", "TRANS_TIME": "int16", "WEEK_NO": "int16"})
    product = pd.read_csv(d / "product.csv", usecols=["PRODUCT_ID", "BRAND", "DEPARTMENT", "COMMODITY_DESC"]).set_index("PRODUCT_ID")
    tx = pd.DataFrame({"household": tx["household_key"], "basket": tx["BASKET_ID"], "day": tx["DAY"], "week": tx["WEEK_NO"],
                       "hour": (tx["TRANS_TIME"] // 100).clip(0, 23), "department": tx["PRODUCT_ID"].map(product["DEPARTMENT"]),
                       "category": tx["PRODUCT_ID"].map(product["COMMODITY_DESC"]), "sales": tx["SALES_VALUE"], "own_brand": tx["PRODUCT_ID"].map(product["BRAND"]) == "Private",
                       "store_discount": tx["RETAIL_DISC"], "coupon_discount": tx["COUPON_DISC"], "match_discount": tx["COUPON_MATCH_DISC"]})
    given = pd.read_csv(d / "campaign_table.csv")
    desc = pd.read_csv(d / "campaign_desc.csv").set_index("CAMPAIGN")
    campaigns = pd.DataFrame({"type": desc["DESCRIPTION"], "start": desc["START_DAY"], "end": desc["END_DAY"],
                              "households": given.groupby("CAMPAIGN")["household_key"].nunique()})
    mailed = pd.DataFrame({"household": given["household_key"], "campaign": given["CAMPAIGN"], "type": given["CAMPAIGN"].map(desc["DESCRIPTION"])})
    red = pd.read_csv(d / "coupon_redempt.csv")
    # a coupon is good for many products: it counts for the department most of them are in
    coupon = pd.read_csv(d / "coupon.csv")
    coupon["department"] = coupon["PRODUCT_ID"].map(product["DEPARTMENT"])
    home = coupon.groupby("COUPON_UPC")["department"].agg(lambda s: s.mode().iat[0])
    redemptions = pd.DataFrame({"household": red["household_key"], "campaign": red["CAMPAIGN"], "day": red["DAY"], "start": red["CAMPAIGN"].map(desc["START_DAY"]),
                                "department": red["COUPON_UPC"].map(home)})
    keys = ["customer_id", "campaign_id", "target_commodity"]
    labels = pd.read_parquet(ROOT / "data/processed/target_a_labels.parquet", columns=keys + ["exposure_day", "label"])
    features = pd.read_parquet(ROOT / "data/processed/features/target_a_features.parquet",
                               columns=keys + ["cc_recency_days", "cc_premium_recency_days", "comm_premium_spend_share_365"])
    train = labels[labels["exposure_day"] < ec.TRAIN_BEFORE_DAY].merge(features, on=keys, validate="one_to_one")
    return tx, campaigns, mailed, redemptions, train


if __name__ == "__main__":
    cube = ec.build(*load(Path(sys.argv[1])))
    OUT.write_text(json.dumps(cube, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    print(f"wrote {OUT.relative_to(ROOT)} ({OUT.stat().st_size / 1024:.0f} KB)")
    print("month start:", {k: cube["month_days"][k] for k in ("first_five", "middle", "last_week", "p_value")})
    print("withheld days:", cube["calendar"]["withheld_days"])

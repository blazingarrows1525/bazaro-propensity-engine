"""EDA on the REAL dunnhumby Complete Journey data.

Produces figures in reports/figures/ and prints key numbers (captured into EDA_FINDINGS.md).
Loads transaction_data once with compact dtypes, joins product metadata for premium/category.

Usage:
    python -I scripts/eda_dunnhumby.py <csv_dir> reports/figures
"""
import sys, os, json
import numpy as np
import pandas as pd
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt

plt.rcParams.update({"figure.dpi": 110, "axes.grid": True, "grid.alpha": 0.3, "font.size": 10})


def save(fig, out_dir, name):
    p = os.path.join(out_dir, name)
    fig.tight_layout(); fig.savefig(p, bbox_inches="tight"); plt.close(fig)
    print("  fig:", name)


def main():
    d, out = sys.argv[1], sys.argv[2]
    os.makedirs(out, exist_ok=True)
    print("loading transactions ...")
    tx = pd.read_csv(f"{d}/transaction_data.csv",
                     usecols=["household_key", "BASKET_ID", "DAY", "PRODUCT_ID", "QUANTITY",
                              "SALES_VALUE", "STORE_ID", "RETAIL_DISC", "TRANS_TIME", "WEEK_NO"],
                     dtype={"household_key": "int32", "BASKET_ID": "int64", "DAY": "int16",
                            "PRODUCT_ID": "int32", "QUANTITY": "int32", "SALES_VALUE": "float32",
                            "STORE_ID": "int32", "RETAIL_DISC": "float32", "TRANS_TIME": "int16",
                            "WEEK_NO": "int16"})
    prod = pd.read_csv(f"{d}/product.csv", usecols=["PRODUCT_ID", "BRAND", "DEPARTMENT", "COMMODITY_DESC"])
    tx = tx.merge(prod, on="PRODUCT_ID", how="left")
    tx["is_private"] = (tx["BRAND"] == "Private").astype("int8")
    stats = {}

    # 1. Customer total spend
    hh_spend = tx.groupby("household_key")["SALES_VALUE"].sum()
    fig, ax = plt.subplots(figsize=(7, 4))
    ax.hist(hh_spend, bins=60, color="#2b6cb0")
    ax.set(title="Customer total spend over 2 years", xlabel="SALES_VALUE ($)", ylabel="households")
    save(fig, out, "01_customer_spend.png")
    stats["spend_median"] = float(hh_spend.median()); stats["spend_mean"] = float(hh_spend.mean())

    # 2. Baskets per household
    bph = tx.groupby("household_key")["BASKET_ID"].nunique()
    fig, ax = plt.subplots(figsize=(7, 4))
    ax.hist(bph, bins=60, color="#2f855a")
    ax.set(title="Baskets (shopping trips) per household", xlabel="baskets", ylabel="households")
    save(fig, out, "02_baskets_per_household.png")
    stats["baskets_median"] = float(bph.median())

    # 3. Basket value + size
    bval = tx.groupby("BASKET_ID")["SALES_VALUE"].sum()
    bsize = tx.groupby("BASKET_ID")["PRODUCT_ID"].count()
    fig, axs = plt.subplots(1, 2, figsize=(11, 4))
    axs[0].hist(bval.clip(upper=bval.quantile(0.99)), bins=60, color="#6b46c1")
    axs[0].set(title="Basket value (99% clip)", xlabel="$", ylabel="baskets")
    axs[1].hist(bsize.clip(upper=bsize.quantile(0.99)), bins=60, color="#b7791f")
    axs[1].set(title="Items per basket (99% clip)", xlabel="lines", ylabel="baskets")
    save(fig, out, "03_basket_value_size.png")
    stats["basket_value_median"] = float(bval.median()); stats["basket_size_median"] = float(bsize.median())

    # 4. Top departments by sales
    dep = tx.groupby("DEPARTMENT")["SALES_VALUE"].sum().sort_values(ascending=False).head(15)
    fig, ax = plt.subplots(figsize=(8, 5))
    dep[::-1].plot.barh(ax=ax, color="#2b6cb0")
    ax.set(title="Top 15 departments by sales", xlabel="SALES_VALUE ($)")
    save(fig, out, "04_top_departments.png")

    # 5. Private-label share overall + by top departments
    priv_rev = tx.loc[tx.is_private == 1, "SALES_VALUE"].sum()
    tot_rev = tx["SALES_VALUE"].sum()
    stats["private_label_revenue_share"] = float(priv_rev / tot_rev)
    top_dep = dep.index[:12]
    share = (tx[tx.DEPARTMENT.isin(top_dep)].groupby("DEPARTMENT")
             .apply(lambda g: g.loc[g.is_private == 1, "SALES_VALUE"].sum() / g["SALES_VALUE"].sum())
             .sort_values())
    fig, ax = plt.subplots(figsize=(8, 5))
    (share * 100).plot.barh(ax=ax, color="#2f855a")
    ax.set(title="Private-label $ share within top departments", xlabel="% of dept sales")
    save(fig, out, "05_private_label_share.png")

    # 6. Weekly sales trend
    wk = tx.groupby("WEEK_NO")["SALES_VALUE"].sum()
    fig, ax = plt.subplots(figsize=(9, 4))
    ax.plot(wk.index, wk.values, color="#c53030")
    ax.set(title="Weekly sales trend (week 1-102)", xlabel="WEEK_NO", ylabel="SALES_VALUE ($)")
    save(fig, out, "06_weekly_trend.png")

    # 7. Hour of day + relative weekday
    tx["hour"] = (tx["TRANS_TIME"] // 100).clip(0, 23)
    tx["rel_weekday"] = (tx["DAY"] - 1) % 7
    fig, axs = plt.subplots(1, 2, figsize=(11, 4))
    tx.groupby("hour")["SALES_VALUE"].sum().plot.bar(ax=axs[0], color="#b7791f")
    axs[0].set(title="Sales by hour of day", xlabel="hour", ylabel="$")
    tx.groupby("rel_weekday")["SALES_VALUE"].sum().plot.bar(ax=axs[1], color="#6b46c1")
    axs[1].set(title="Sales by relative weekday (0-6; absolute dow unknown)", xlabel="rel weekday", ylabel="$")
    save(fig, out, "07_hour_weekday.png")

    # 8. Campaign exposure -> premium purchase signal (Target A motivation)
    camp = pd.read_csv(f"{d}/campaign_table.csv")  # household_key, CAMPAIGN, DESCRIPTION
    exposed = set(camp["household_key"].unique())
    tx["exposed_hh"] = tx["household_key"].isin(exposed)
    prem_rate = (tx.groupby("exposed_hh")
                 .apply(lambda g: g.loc[g.is_private == 1, "SALES_VALUE"].sum() / g["SALES_VALUE"].sum()))
    fig, ax = plt.subplots(figsize=(6, 4))
    (prem_rate * 100).rename({False: "never exposed", True: "campaign-exposed"}).plot.bar(ax=ax, color=["#718096", "#2b6cb0"])
    ax.set(title="Private-label $ share: exposed vs not", ylabel="% of sales"); ax.tick_params(axis="x", rotation=0)
    save(fig, out, "08_exposure_premium_share.png")
    stats["private_share_exposed"] = float(prem_rate.get(True, np.nan))
    stats["private_share_not_exposed"] = float(prem_rate.get(False, np.nan))

    # 9. Redemption lag (coupon_redempt DAY - campaign START_DAY)
    cr = pd.read_csv(f"{d}/coupon_redempt.csv")
    cd = pd.read_csv(f"{d}/campaign_desc.csv")[["CAMPAIGN", "START_DAY", "END_DAY"]]
    cr = cr.merge(cd, on="CAMPAIGN", how="left")
    cr["lag"] = cr["DAY"] - cr["START_DAY"]
    fig, ax = plt.subplots(figsize=(7, 4))
    ax.hist(cr["lag"].clip(0, cr["lag"].quantile(0.99)), bins=40, color="#2f855a")
    ax.set(title="Coupon redemption lag (days after campaign start)", xlabel="days", ylabel="redemptions")
    save(fig, out, "09_redemption_lag.png")
    stats["redemption_lag_median_days"] = float(cr["lag"].median())

    with open(os.path.join(out, "..", "profiling", "dunnhumby_eda_stats.json"), "w") as f:
        json.dump(stats, f, indent=2)
    print("\n== EDA key numbers ==")
    print(json.dumps(stats, indent=2))


if __name__ == "__main__":
    main()

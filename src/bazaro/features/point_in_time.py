"""Point-in-time (as-of) features for Target A — leakage-safe by construction.

Grain of the label table (see docs/features/TARGET_A_LABEL_SPEC.md):
    (customer_id, campaign_id, target_commodity)  with  cutoff_day = feature_cutoff_day

THE RULE: a feature for an observation with cutoff day C uses ONLY rows with day < C.
Rows at day == C or later belong to the outcome window / future and are invisible.
Every helper below filters on `day < cutoff` before aggregating; `tests/features/
test_point_in_time.py` proves the assembled matrix is invariant to any change at or
after the cutoff.

Windows: a window W covers days [C-W, C)  (lower bound inclusive, upper exclusive).

Feature families (prefix -> builder):
    cust_   customer_features              RFM / breadth / premium share / discount sensitivity
    cc_     commodity_features             customer x target_commodity history
    comm_   commodity_population_features  category-level context across all customers
    hist_   exposure_history_features      prior campaign exposures and coupon redemptions
    camp_ / campaign_type
            campaign_context_features      what the campaign offered (known at exposure time)
    demo_   demographic_features           static, anonymised household classifications

All functions are pure pandas, importable, and work on tiny frames (unit-testable).
Real-data definitions and null semantics: docs/features/FEATURE_DICTIONARY.md.
"""
from __future__ import annotations

from typing import Iterable

import numpy as np
import pandas as pd

WINDOWS: tuple[int, ...] = (90, 365)
FEATURE_PREFIXES: tuple[str, ...] = ("cust_", "cc_", "comm_", "hist_", "camp_", "campaign_type", "demo_")

OBS_KEYS = ["observation_id", "customer_id", "campaign_id", "target_commodity", "cutoff_day"]
DEMO_COLS = {
    "classification_1": "demo_classification_1",
    "classification_2": "demo_classification_2",
    "classification_3": "demo_classification_3",
    "classification_4": "demo_classification_4",
    "classification_5": "demo_classification_5",
    "HOMEOWNER_DESC": "demo_homeowner",
    "KID_CATEGORY_DESC": "demo_kid_category",
    "has_demographics": "demo_has_demographics",
}


# ---------------------------------------------------------------- internals
def _safe_ratio(num: pd.Series, den: pd.Series) -> pd.Series:
    """num/den with NaN where den is 0/NaN (an unknown share is NaN, never 0)."""
    den = den.astype("float64")
    out = num.astype("float64") / den.where(den > 0)
    return out


def _history_before(tx_sorted: pd.DataFrame, day_arr: np.ndarray, cutoff: int) -> pd.DataFrame:
    """Rows with day < cutoff from a frame pre-sorted by day (O(log n) slice)."""
    return tx_sorted.iloc[: int(np.searchsorted(day_arr, cutoff, side="left"))]


def _sorted_by_day(tx: pd.DataFrame) -> tuple[pd.DataFrame, np.ndarray]:
    s = tx.sort_values("day", kind="stable").reset_index(drop=True)
    return s, s["day"].to_numpy()


def _fill_zero(df: pd.DataFrame, cols: Iterable[str]) -> pd.DataFrame:
    for c in cols:
        if c in df.columns:
            df[c] = df[c].fillna(0)
    return df


# ---------------------------------------------------------------- cust_
def customer_features(pairs: pd.DataFrame, tx: pd.DataFrame, windows: tuple[int, ...] = WINDOWS) -> pd.DataFrame:
    """One row per (customer_id, cutoff_day) in `pairs`.

    tx columns: customer_id, basket_id, day, commodity_desc, is_premium, sales_value,
                coupon_disc, retail_disc, store_id
    """
    pairs = pairs[["customer_id", "cutoff_day"]].drop_duplicates().reset_index(drop=True)
    tx_s, day_arr = _sorted_by_day(tx)
    parts = []
    count_cols: list[str] = []
    for cutoff in sorted(pairs["cutoff_day"].unique()):
        custs = pairs.loc[pairs["cutoff_day"] == cutoff, "customer_id"].unique()
        hist = _history_before(tx_s, day_arr, int(cutoff))
        hist = hist[hist["customer_id"].isin(custs)]
        f = pd.DataFrame(index=pd.Index(custs, name="customer_id"))
        g_all = hist.groupby("customer_id")["day"]
        f["cust_tenure_days"] = cutoff - g_all.min()
        f["cust_recency_days"] = cutoff - g_all.max()
        for w in windows:
            win = hist[hist["day"] >= cutoff - w]
            g = win.groupby("customer_id")
            f[f"cust_n_baskets_{w}"] = g["basket_id"].nunique()
            f[f"cust_n_lines_{w}"] = g.size()
            f[f"cust_spend_{w}"] = g["sales_value"].sum()
            prem = win[win["is_premium"] == 1].groupby("customer_id")
            f[f"cust_premium_spend_{w}"] = prem["sales_value"].sum()
            f[f"cust_premium_lines_{w}"] = prem.size()
            count_cols += [f"cust_n_baskets_{w}", f"cust_n_lines_{w}", f"cust_spend_{w}",
                           f"cust_premium_spend_{w}", f"cust_premium_lines_{w}"]
            if w == max(windows):
                f[f"cust_n_commodities_{w}"] = g["commodity_desc"].nunique()
                f[f"cust_n_stores_{w}"] = g["store_id"].nunique()
                f[f"cust_coupon_disc_{w}"] = -g["coupon_disc"].sum()
                f[f"cust_retail_disc_{w}"] = -g["retail_disc"].sum()
                f[f"cust_coupon_lines_{w}"] = (win["coupon_disc"] < 0).groupby(win["customer_id"]).sum()
                count_cols += [f"cust_n_commodities_{w}", f"cust_n_stores_{w}", f"cust_coupon_disc_{w}",
                               f"cust_retail_disc_{w}", f"cust_coupon_lines_{w}"]
        f["cutoff_day"] = cutoff
        parts.append(f.reset_index())
    out = pd.concat(parts, ignore_index=True) if parts else pd.DataFrame(columns=["customer_id", "cutoff_day"])
    out = _fill_zero(out, dict.fromkeys(count_cols))
    for w in windows:
        out[f"cust_premium_spend_share_{w}"] = _safe_ratio(out[f"cust_premium_spend_{w}"], out[f"cust_spend_{w}"])
        out[f"cust_premium_line_share_{w}"] = _safe_ratio(out[f"cust_premium_lines_{w}"], out[f"cust_n_lines_{w}"])
        out[f"cust_avg_basket_value_{w}"] = _safe_ratio(out[f"cust_spend_{w}"], out[f"cust_n_baskets_{w}"])
    wmax = max(windows)
    out[f"cust_coupon_disc_share_{wmax}"] = _safe_ratio(out[f"cust_coupon_disc_{wmax}"], out[f"cust_spend_{wmax}"])
    out[f"cust_retail_disc_share_{wmax}"] = _safe_ratio(out[f"cust_retail_disc_{wmax}"], out[f"cust_spend_{wmax}"])
    out[f"cust_coupon_line_share_{wmax}"] = _safe_ratio(out[f"cust_coupon_lines_{wmax}"], out[f"cust_n_lines_{wmax}"])
    out = out.drop(columns=[f"cust_coupon_disc_{wmax}", f"cust_retail_disc_{wmax}", f"cust_coupon_lines_{wmax}"])
    out["cust_has_history"] = out["cust_recency_days"].notna().astype("int8")
    return pairs.merge(out, on=["customer_id", "cutoff_day"], how="left")


# ---------------------------------------------------------------- cc_
def commodity_features(triplets: pd.DataFrame, tx: pd.DataFrame, windows: tuple[int, ...] = WINDOWS) -> pd.DataFrame:
    """One row per (customer_id, target_commodity, cutoff_day) in `triplets`."""
    keys = ["customer_id", "target_commodity", "cutoff_day"]
    triplets = triplets[keys].drop_duplicates().reset_index(drop=True)
    tx_s, day_arr = _sorted_by_day(tx)
    parts = []
    count_cols: list[str] = []
    gk = ["customer_id", "commodity_desc"]
    for cutoff in sorted(triplets["cutoff_day"].unique()):
        sub = triplets[triplets["cutoff_day"] == cutoff]
        hist = _history_before(tx_s, day_arr, int(cutoff))
        hist = hist[hist["customer_id"].isin(sub["customer_id"].unique())
                    & hist["commodity_desc"].isin(sub["target_commodity"].unique())]
        idx = pd.MultiIndex.from_frame(sub[["customer_id", "target_commodity"]].rename(
            columns={"target_commodity": "commodity_desc"}))
        f = pd.DataFrame(index=idx)
        f["cc_recency_days"] = cutoff - hist.groupby(gk)["day"].max()
        prem_all = hist[hist["is_premium"] == 1].groupby(gk)
        f["cc_premium_recency_days"] = cutoff - prem_all["day"].max()
        f["cc_premium_lines_ever"] = prem_all.size()
        f["cc_lines_ever"] = hist.groupby(gk).size()
        count_cols += ["cc_premium_lines_ever", "cc_lines_ever"]
        for w in windows:
            win = hist[hist["day"] >= cutoff - w]
            g = win.groupby(gk)
            f[f"cc_n_lines_{w}"] = g.size()
            f[f"cc_n_baskets_{w}"] = g["basket_id"].nunique()
            f[f"cc_spend_{w}"] = g["sales_value"].sum()
            f[f"cc_premium_spend_{w}"] = win[win["is_premium"] == 1].groupby(gk)["sales_value"].sum()
            count_cols += [f"cc_n_lines_{w}", f"cc_n_baskets_{w}", f"cc_spend_{w}", f"cc_premium_spend_{w}"]
        f["cutoff_day"] = cutoff
        parts.append(f.reset_index().rename(columns={"commodity_desc": "target_commodity"}))
    out = pd.concat(parts, ignore_index=True) if parts else pd.DataFrame(columns=keys)
    out = _fill_zero(out, dict.fromkeys(count_cols))
    for w in windows:
        out[f"cc_premium_spend_share_{w}"] = _safe_ratio(out[f"cc_premium_spend_{w}"], out[f"cc_spend_{w}"])
    out["cc_premium_line_share_ever"] = _safe_ratio(out["cc_premium_lines_ever"], out["cc_lines_ever"])
    out["cc_has_history"] = out["cc_recency_days"].notna().astype("int8")
    return triplets.merge(out, on=keys, how="left")


# ---------------------------------------------------------------- comm_
def commodity_population_features(keys: pd.DataFrame, tx: pd.DataFrame, window: int = max(WINDOWS)) -> pd.DataFrame:
    """Category-level context across ALL customers in [cutoff-window, cutoff).
    One row per (target_commodity, cutoff_day)."""
    k = ["target_commodity", "cutoff_day"]
    keys = keys[k].drop_duplicates().reset_index(drop=True)
    tx_s, day_arr = _sorted_by_day(tx)
    parts = []
    for cutoff in sorted(keys["cutoff_day"].unique()):
        comms = keys.loc[keys["cutoff_day"] == cutoff, "target_commodity"].unique()
        hist = _history_before(tx_s, day_arr, int(cutoff))
        win = hist[(hist["day"] >= cutoff - window) & hist["commodity_desc"].isin(comms)]
        g = win.groupby("commodity_desc")
        f = pd.DataFrame(index=pd.Index(comms, name="commodity_desc"))
        spend = g["sales_value"].sum()
        prem = win[win["is_premium"] == 1].groupby("commodity_desc")["sales_value"].sum()
        f[f"comm_spend_{window}"] = spend
        f[f"comm_premium_spend_{window}"] = prem
        f[f"comm_n_buyers_{window}"] = g["customer_id"].nunique()
        f["cutoff_day"] = cutoff
        parts.append(f.reset_index().rename(columns={"commodity_desc": "target_commodity"}))
    out = pd.concat(parts, ignore_index=True) if parts else pd.DataFrame(columns=k)
    out = _fill_zero(out, [f"comm_spend_{window}", f"comm_premium_spend_{window}", f"comm_n_buyers_{window}"])
    out[f"comm_premium_spend_share_{window}"] = _safe_ratio(out[f"comm_premium_spend_{window}"], out[f"comm_spend_{window}"])
    out = out.drop(columns=[f"comm_spend_{window}", f"comm_premium_spend_{window}"])
    return keys.merge(out, on=k, how="left")


# ---------------------------------------------------------------- hist_
def exposure_history_features(pairs: pd.DataFrame, exposures: pd.DataFrame, redemptions: pd.DataFrame) -> pd.DataFrame:
    """Prior campaign exposures (start_day < cutoff) and coupon redemptions (day < cutoff).

    exposures columns:   customer_id, campaign_id, start_day
    redemptions columns: customer_id, day
    """
    k = ["customer_id", "cutoff_day"]
    pairs = pairs[k].drop_duplicates().reset_index(drop=True)

    e = pairs.merge(exposures[["customer_id", "campaign_id", "start_day"]], on="customer_id", how="inner")
    e = e[e["start_day"] < e["cutoff_day"]]
    n_camp = e.groupby(k)["campaign_id"].nunique().rename("hist_n_prior_campaigns")

    r = pairs.merge(redemptions[["customer_id", "day"]], on="customer_id", how="inner")
    r = r[r["day"] < r["cutoff_day"]]
    gr = r.groupby(k)["day"]
    n_red = gr.size().rename("hist_n_prior_redemptions")
    rec = (gr.max().rsub(r.groupby(k)["cutoff_day"].first())).rename("hist_redemption_recency_days")

    out = pairs.set_index(k).join([n_camp, n_red, rec]).reset_index()
    out = _fill_zero(out, ["hist_n_prior_campaigns", "hist_n_prior_redemptions"])
    out["hist_prior_redemption_rate"] = _safe_ratio(out["hist_n_prior_redemptions"], out["hist_n_prior_campaigns"])
    return out


# ---------------------------------------------------------------- camp_
def campaign_context_features(keys: pd.DataFrame, dim_campaign: pd.DataFrame, bridge: pd.DataFrame,
                              dim_product: pd.DataFrame) -> pd.DataFrame:
    """What the campaign offered — fixed at campaign design time, so known at exposure.
    One row per (campaign_id, target_commodity)."""
    k = ["campaign_id", "target_commodity"]
    keys = keys[k].drop_duplicates().reset_index(drop=True)
    pool = bridge.merge(dim_product[["product_id", "commodity_desc", "is_premium"]], on="product_id", how="left")

    n_coupons = pool.groupby("campaign_id")["coupon_upc"].nunique().rename("camp_n_coupons")
    pc = pool.groupby(["campaign_id", "commodity_desc"])
    n_prod = pc["product_id"].nunique().rename("camp_n_products_in_commodity")
    n_prem = (pool[pool["is_premium"] == 1].groupby(["campaign_id", "commodity_desc"])["product_id"]
              .nunique().rename("camp_n_premium_products_in_commodity"))
    n_cp_comm = pc["coupon_upc"].nunique().rename("camp_n_coupons_in_commodity")
    per_cc = pd.concat([n_prod, n_prem, n_cp_comm], axis=1).reset_index().rename(
        columns={"commodity_desc": "target_commodity"})

    out = keys.merge(dim_campaign[["campaign_id", "campaign_type", "window_len"]]
                     .rename(columns={"window_len": "camp_window_len"}), on="campaign_id", how="left")
    out = out.merge(n_coupons.reset_index(), on="campaign_id", how="left")
    out = out.merge(per_cc, on=k, how="left")
    out = _fill_zero(out, ["camp_n_coupons", "camp_n_products_in_commodity",
                           "camp_n_premium_products_in_commodity", "camp_n_coupons_in_commodity"])
    out["camp_premium_product_share_in_commodity"] = _safe_ratio(
        out["camp_n_premium_products_in_commodity"], out["camp_n_products_in_commodity"])
    return out


# ---------------------------------------------------------------- demo_
def demographic_features(customers: pd.DataFrame, dim_customer: pd.DataFrame) -> pd.DataFrame:
    """Static anonymised household classifications (time-invariant -> no cutoff needed)."""
    cols = [c for c in DEMO_COLS if c in dim_customer.columns]
    d = dim_customer[["customer_id"] + cols].rename(columns=DEMO_COLS)
    out = customers[["customer_id"]].drop_duplicates().merge(d, on="customer_id", how="left")
    if "demo_has_demographics" in out.columns:
        out["demo_has_demographics"] = out["demo_has_demographics"].fillna(0).astype("int8")
    return out


# ---------------------------------------------------------------- assembly
def build_feature_matrix(labels: pd.DataFrame, tx: pd.DataFrame, dim_product: pd.DataFrame,
                         dim_customer: pd.DataFrame, dim_campaign: pd.DataFrame, exposures: pd.DataFrame,
                         bridge: pd.DataFrame, redemptions: pd.DataFrame,
                         windows: tuple[int, ...] = WINDOWS) -> pd.DataFrame:
    """Assemble the Target A feature matrix aligned 1:1 to `labels` (same row order).

    Returns OBS_KEYS + feature columns only — no label / window columns are carried over,
    so the matrix cannot leak the outcome by construction.
    """
    obs = labels[["observation_id", "customer_id", "campaign_id", "target_commodity", "feature_cutoff_day"]] \
        .rename(columns={"feature_cutoff_day": "cutoff_day"}).reset_index(drop=True)

    # transactions enriched with product attributes (the only product columns features need)
    tx_cols = ["customer_id", "basket_id", "day", "product_id", "sales_value", "coupon_disc", "retail_disc", "store_id"]
    txp = tx[tx_cols].merge(dim_product[["product_id", "commodity_desc", "is_premium"]], on="product_id", how="left")
    txp["is_premium"] = txp["is_premium"].fillna(0).astype("int8")
    txp = txp.drop(columns="product_id")

    cust = customer_features(obs[["customer_id", "cutoff_day"]], txp, windows)
    cc = commodity_features(obs[["customer_id", "target_commodity", "cutoff_day"]], txp, windows)
    comm = commodity_population_features(obs[["target_commodity", "cutoff_day"]], txp, max(windows))
    hist = exposure_history_features(obs[["customer_id", "cutoff_day"]], exposures, redemptions)
    camp = campaign_context_features(obs[["campaign_id", "target_commodity"]], dim_campaign, bridge, dim_product)
    demo = demographic_features(obs[["customer_id"]], dim_customer)

    m = (obs.merge(cust, on=["customer_id", "cutoff_day"], how="left")
            .merge(cc, on=["customer_id", "target_commodity", "cutoff_day"], how="left")
            .merge(comm, on=["target_commodity", "cutoff_day"], how="left")
            .merge(hist, on=["customer_id", "cutoff_day"], how="left")
            .merge(camp, on=["campaign_id", "target_commodity"], how="left")
            .merge(demo, on="customer_id", how="left"))
    assert len(m) == len(obs), "feature merge changed row count (duplicate keys?)"

    wmax = max(windows)
    m[f"cc_share_of_wallet_{wmax}"] = _safe_ratio(m[f"cc_spend_{wmax}"], m[f"cust_spend_{wmax}"])

    feature_cols = [c for c in m.columns if c not in OBS_KEYS]
    m = m[OBS_KEYS + feature_cols]
    m.attrs["feature_columns"] = feature_cols
    m.attrs["windows"] = list(windows)
    return m


def feature_columns(matrix: pd.DataFrame) -> list[str]:
    return [c for c in matrix.columns if c not in OBS_KEYS]

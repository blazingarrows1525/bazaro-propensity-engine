"""Point-in-time features for Target B (SYNTHETIC membership signup) — built from REAL data only.

Grain: one row per (customer_id, scoring_day); cutoff_day = scoring_day.
THE RULE is the same as Target A: a feature at cutoff C uses only rows with day < C.

The features are real dunnhumby behaviour. They reuse the Target A household builders
(cust_, hist_, demo_) and add one exposure-recency flag. Nothing about the synthetic
membership itself is a feature: the matrix has no signup, status or label column.

Note for readers of the results: the synthetic generator decides signups from behaviour
measures that overlap with these features (by design, since the point is to test whether
the pipeline can learn a plausible process). Target B scores therefore show that the
pipeline can recover the simulated process. They say nothing about real Bazaro Plus signups.
"""
from __future__ import annotations

import pandas as pd

from bazaro.features.point_in_time import (WINDOWS, customer_features, demographic_features,
                                           exposure_history_features)

TB_KEYS = ["observation_id", "customer_id", "cutoff_day"]
RECENT_EXPOSURE_DAYS = 30


def recent_exposure_features(pairs: pd.DataFrame, exposures: pd.DataFrame,
                             days: int = RECENT_EXPOSURE_DAYS) -> pd.DataFrame:
    """hist_exposed_last_30 = number of real campaigns that started in [cutoff - 30, cutoff)."""
    k = ["customer_id", "cutoff_day"]
    pairs = pairs[k].drop_duplicates().reset_index(drop=True)
    e = pairs.merge(exposures[["customer_id", "start_day"]], on="customer_id", how="inner")
    e = e[(e["start_day"] < e["cutoff_day"]) & (e["start_day"] >= e["cutoff_day"] - days)]
    n = e.groupby(k).size().rename(f"hist_exposed_last_{days}")
    out = pairs.set_index(k).join(n).reset_index()
    out[f"hist_exposed_last_{days}"] = out[f"hist_exposed_last_{days}"].fillna(0).astype("int64")
    return out


def build_target_b_features(labels: pd.DataFrame, tx: pd.DataFrame, dim_product: pd.DataFrame,
                            dim_customer: pd.DataFrame, exposures: pd.DataFrame, redemptions: pd.DataFrame,
                            windows: tuple[int, ...] = WINDOWS) -> pd.DataFrame:
    """Feature matrix aligned 1:1 with `labels` (same row order). Keys + features only."""
    obs = labels[["observation_id", "customer_id", "scoring_day"]] \
        .rename(columns={"scoring_day": "cutoff_day"}).reset_index(drop=True)
    pairs = obs[["customer_id", "cutoff_day"]]

    tx_cols = ["customer_id", "basket_id", "day", "product_id", "sales_value", "coupon_disc", "retail_disc", "store_id"]
    txp = tx[tx_cols].merge(dim_product[["product_id", "commodity_desc", "is_premium"]], on="product_id", how="left")
    txp["is_premium"] = txp["is_premium"].fillna(0).astype("int8")
    txp = txp.drop(columns="product_id")

    k = ["customer_id", "cutoff_day"]
    m = (obs.merge(customer_features(pairs, txp, windows), on=k, how="left")
            .merge(exposure_history_features(pairs, exposures, redemptions), on=k, how="left")
            .merge(recent_exposure_features(pairs, exposures), on=k, how="left")
            .merge(demographic_features(obs[["customer_id"]], dim_customer), on="customer_id", how="left"))
    assert len(m) == len(obs), "feature merge changed row count (duplicate keys?)"
    feature_cols = [c for c in m.columns if c not in TB_KEYS]
    m = m[TB_KEYS + feature_cols]
    m.attrs["feature_columns"] = feature_cols
    return m

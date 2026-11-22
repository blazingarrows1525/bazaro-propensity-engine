"""Target A label construction — premium trade-up within 30 days of coupon exposure.

Outcome window (label definition v2, 2026-11-22): the half-open interval
[exposure_day, exposure_day + 30), i.e. 30 day indices, exposure_day .. exposure_day + 29.
`window_end` is exclusive. A row is kept only if its last window day (window_end - 1) is in the data.
(v1 used [exposure_day, exposure_day + 30] inclusive, 31 day indices; see the decision log, D-20.)

Leakage-safe by construction. See docs/features/TARGET_A_LABEL_SPEC.md.
Importable (build_target_a_labels) and unit-testable on small fixtures.
"""
from __future__ import annotations
import numpy as np
import pandas as pd

OUTCOME_WINDOW_DAYS = 30


def campaign_target_commodities(coupon: pd.DataFrame, product: pd.DataFrame, mode: str = "private") -> pd.DataFrame:
    """Map each campaign -> set of target commodities from its coupon pool.

    mode='private' (default): commodities with >=1 private-label product in the pool.
    mode='flag': commodities with >=1 product whose precomputed `is_premium` flag is 1
                 (e.g. the price-tier flag from bazaro.features.premium_tier).
    mode='any': all commodities in the pool.
    Returns columns [CAMPAIGN, COMMODITY_DESC].
    """
    cols = ["PRODUCT_ID", "COMMODITY_DESC", "BRAND"] + (["is_premium"] if "is_premium" in product else [])
    cp = coupon.merge(product[cols], on="PRODUCT_ID", how="left")
    cp = cp.dropna(subset=["COMMODITY_DESC"])
    if mode == "private":
        cp = cp[cp["BRAND"] == "Private"]
    elif mode == "flag":
        cp = cp[cp["is_premium"] == 1]
    out = cp[["CAMPAIGN", "COMMODITY_DESC"]].drop_duplicates().reset_index(drop=True)
    return out


def build_target_a_labels(
    transactions: pd.DataFrame,
    product: pd.DataFrame,
    campaign_table: pd.DataFrame,
    campaign_desc: pd.DataFrame,
    coupon: pd.DataFrame,
    mode: str = "private",
    max_day: int | None = None,
    window: int = OUTCOME_WINDOW_DAYS,
) -> pd.DataFrame:
    """Return the Target A label table. Columns documented in the spec."""
    if max_day is None:
        max_day = int(transactions["DAY"].max())

    prod = product.copy()
    if mode == "flag":
        # premium is whatever the caller's precomputed flag says (price-tier workaround)
        if "is_premium" not in prod:
            raise ValueError("mode='flag' needs an is_premium column on `product`")
        prod["is_premium"] = prod["is_premium"].fillna(0).astype("int8")
    else:
        prod["is_premium"] = (prod["BRAND"] == "Private").astype("int8")

    # --- observations: exposure (household x campaign) x target commodity ---
    targets = campaign_target_commodities(coupon, prod, mode=mode)  # CAMPAIGN, COMMODITY_DESC
    exp = campaign_table[["household_key", "CAMPAIGN", "DESCRIPTION"]].drop_duplicates()
    exp = exp.merge(campaign_desc[["CAMPAIGN", "START_DAY", "END_DAY"]], on="CAMPAIGN", how="left")
    exp = exp.rename(columns={"household_key": "customer_id", "CAMPAIGN": "campaign_id",
                              "DESCRIPTION": "campaign_type", "START_DAY": "exposure_day"})
    obs = exp.merge(targets.rename(columns={"CAMPAIGN": "campaign_id", "COMMODITY_DESC": "target_commodity"}),
                    on="campaign_id", how="inner")
    obs = obs.drop_duplicates(["customer_id", "campaign_id", "target_commodity"]).reset_index(drop=True)

    obs["feature_cutoff_day"] = obs["exposure_day"].astype(int)
    obs["window_start"] = obs["exposure_day"].astype(int)
    obs["window_end"] = obs["exposure_day"].astype(int) + window          # exclusive

    # --- right-censoring: the last window day (window_end - 1) must be observed ---
    obs["complete_follow_up"] = obs["window_end"] - 1 <= max_day
    censored = int((~obs["complete_follow_up"]).sum())
    obs = obs[obs["complete_follow_up"]].drop(columns="complete_follow_up").reset_index(drop=True)

    # --- premium purchases indexed by (customer, commodity) -> sorted days ---
    tx = transactions.merge(prod[["PRODUCT_ID", "COMMODITY_DESC", "is_premium"]], on="PRODUCT_ID", how="left")
    prem = tx[tx["is_premium"] == 1][["household_key", "COMMODITY_DESC", "DAY"]].rename(
        columns={"household_key": "customer_id", "COMMODITY_DESC": "target_commodity", "DAY": "day"})
    prem = prem.dropna(subset=["target_commodity"])
    # group -> sorted numpy array of days
    grp = {k: np.sort(v.values) for k, v in prem.groupby(["customer_id", "target_commodity"])["day"]}

    def label_row(cid, comm, ws, we):
        days = grp.get((cid, comm))
        if days is None:
            return 0
        lo = np.searchsorted(days, ws, side="left")
        hi = np.searchsorted(days, we, side="left")     # half-open: day `we` itself is outside
        return int(hi > lo)

    def prior_row(cid, comm, cutoff):
        days = grp.get((cid, comm))
        if days is None:
            return 0
        return int(np.searchsorted(days, cutoff, side="left") > 0)  # any premium day strictly before cutoff

    obs["label"] = [label_row(c, m, ws, we) for c, m, ws, we in
                    zip(obs["customer_id"], obs["target_commodity"], obs["window_start"], obs["window_end"])]
    obs["prior_premium_in_commodity"] = [prior_row(c, m, cut) for c, m, cut in
                                         zip(obs["customer_id"], obs["target_commodity"], obs["feature_cutoff_day"])]

    # --- overlap handling within (customer, commodity) ---
    grp_sizes = obs.groupby(["customer_id", "target_commodity"])["campaign_id"].transform("size")
    obs["overlap_group_size"] = grp_sizes.astype(int)
    obs = obs.sort_values(["customer_id", "target_commodity", "exposure_day", "campaign_id"]).reset_index(drop=True)
    earliest = obs.groupby(["customer_id", "target_commodity"])["exposure_day"].transform("min")
    obs["is_earliest_in_group"] = (obs["exposure_day"] == earliest).astype("int8")

    obs.insert(0, "observation_id", np.arange(len(obs)))
    obs.attrs["censored_excluded"] = censored
    obs.attrs["max_day"] = max_day
    obs.attrs["mode"] = mode
    return obs

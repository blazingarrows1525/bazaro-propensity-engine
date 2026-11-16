"""Leakage & correctness tests for point-in-time (as-of) features — Target A.

Two layers (same pattern as tests/data/test_target_a_labels.py):
 1. Property tests on the REAL produced feature matrix
    (data/processed/features/target_a_features.parquet) — skipped if not built.
 2. Deterministic unit tests on tiny in-test tables. These fixtures exist only to pin
    down window/cutoff/leakage logic — they are NOT modelling data (no-synthetic policy
    D-13 is about modelling data; brief §19.3 asks for controlled leakage tests).

The one rule every feature must obey:  a feature for an observation with cutoff day C
may use ONLY rows with day < C (strictly before). Rows at day == C or later are the
outcome window / future and must be invisible.
"""
import os, sys
import numpy as np
import pandas as pd
import pytest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "..", "src"))
from bazaro.features.point_in_time import (  # noqa: E402
    FEATURE_PREFIXES,
    WINDOWS,
    build_feature_matrix,
    campaign_context_features,
    commodity_features,
    commodity_population_features,
    customer_features,
    exposure_history_features,
)

REAL = "data/processed/features/target_a_features.parquet"
LABELS = "data/processed/target_a_labels.parquet"
TX_COLS = ["customer_id", "basket_id", "day", "commodity_desc", "is_premium",
           "sales_value", "coupon_disc", "retail_disc", "store_id"]


# ---------------------------------------------------------------- helpers
def _tx(rows):
    """rows of (customer_id, basket_id, day, commodity_desc, is_premium,
                sales_value, coupon_disc, retail_disc, store_id)"""
    return pd.DataFrame(rows, columns=TX_COLS)


def _pairs(customer_id=1, cutoff=100):
    return pd.DataFrame({"customer_id": [customer_id], "cutoff_day": [cutoff]})


def _triplets(customer_id=1, commodity="CAT_X", cutoff=100):
    return pd.DataFrame({"customer_id": [customer_id], "target_commodity": [commodity],
                         "cutoff_day": [cutoff]})


# ================================================================ Layer 2
# ---------- customer-level features ----------
def test_customer_features_ignore_rows_on_or_after_cutoff():
    tx = _tx([(1, 10, 50, "CAT_X", 0, 10.0, 0.0, 0.0, 1),
              (1, 11, 100, "CAT_X", 1, 999.0, -5.0, -5.0, 1),   # day == cutoff -> invisible
              (1, 12, 150, "CAT_X", 1, 999.0, -5.0, -5.0, 1)])  # future -> invisible
    f = customer_features(_pairs(cutoff=100), tx)
    assert len(f) == 1
    assert f["cust_spend_365"].iloc[0] == 10.0
    assert f["cust_n_baskets_365"].iloc[0] == 1
    assert f["cust_recency_days"].iloc[0] == 50       # 100 - 50
    assert f["cust_tenure_days"].iloc[0] == 50
    assert f["cust_premium_spend_share_365"].iloc[0] == 0.0


def test_customer_window_lower_bound_is_inclusive():
    # window W covers days [cutoff-W, cutoff): day 10 is inside the 90-day window, day 9 is not
    tx = _tx([(1, 1, 10, "CAT_X", 0, 1.0, 0.0, 0.0, 1),
              (1, 2, 9, "CAT_X", 0, 1.0, 0.0, 0.0, 1)])
    f = customer_features(_pairs(cutoff=100), tx)
    assert f["cust_n_lines_90"].iloc[0] == 1
    assert f["cust_n_lines_365"].iloc[0] == 2


def test_customer_without_history_has_zero_counts_and_null_recency():
    tx = _tx([(2, 1, 50, "CAT_X", 0, 1.0, 0.0, 0.0, 1)])  # only customer 2 has history
    f = customer_features(_pairs(customer_id=1, cutoff=100), tx)
    assert f["cust_n_baskets_365"].iloc[0] == 0
    assert f["cust_spend_365"].iloc[0] == 0.0
    assert np.isnan(f["cust_recency_days"].iloc[0])
    assert np.isnan(f["cust_premium_spend_share_365"].iloc[0])  # 0/0 is unknown, not 0
    assert f["cust_has_history"].iloc[0] == 0


def test_customer_premium_share_and_discount_shares():
    tx = _tx([(1, 1, 50, "CAT_X", 1, 30.0, -3.0, -6.0, 1),
              (1, 1, 50, "CAT_Y", 0, 10.0, 0.0, 0.0, 2)])
    f = customer_features(_pairs(cutoff=100), tx)
    assert f["cust_premium_spend_share_365"].iloc[0] == pytest.approx(0.75)
    assert f["cust_coupon_disc_share_365"].iloc[0] == pytest.approx(3.0 / 40.0)
    assert f["cust_retail_disc_share_365"].iloc[0] == pytest.approx(6.0 / 40.0)
    assert f["cust_n_commodities_365"].iloc[0] == 2
    assert f["cust_n_stores_365"].iloc[0] == 2
    assert f["cust_avg_basket_value_365"].iloc[0] == pytest.approx(40.0)


def test_customer_features_are_cutoff_specific():
    tx = _tx([(1, 1, 150, "CAT_X", 0, 1.0, 0.0, 0.0, 1)])
    pairs = pd.DataFrame({"customer_id": [1, 1], "cutoff_day": [100, 200]})
    f = customer_features(pairs, tx).set_index("cutoff_day")
    assert f.loc[100, "cust_n_lines_365"] == 0
    assert f.loc[200, "cust_n_lines_365"] == 1


# ---------- customer x commodity features ----------
def test_commodity_features_restricted_to_target_commodity():
    tx = _tx([(1, 1, 50, "CAT_X", 1, 5.0, 0.0, 0.0, 1),
              (1, 2, 60, "CAT_Y", 0, 7.0, 0.0, 0.0, 1)])
    f = commodity_features(_triplets(commodity="CAT_X", cutoff=100), tx)
    assert f["cc_spend_365"].iloc[0] == 5.0
    assert f["cc_n_lines_365"].iloc[0] == 1
    assert f["cc_premium_spend_share_365"].iloc[0] == 1.0
    assert f["cc_recency_days"].iloc[0] == 50
    assert f["cc_premium_recency_days"].iloc[0] == 50
    assert f["cc_premium_lines_ever"].iloc[0] == 1


def test_commodity_features_ignore_rows_on_or_after_cutoff():
    tx = _tx([(1, 1, 100, "CAT_X", 1, 5.0, 0.0, 0.0, 1),
              (1, 2, 120, "CAT_X", 1, 5.0, 0.0, 0.0, 1)])
    f = commodity_features(_triplets(commodity="CAT_X", cutoff=100), tx)
    assert f["cc_n_lines_365"].iloc[0] == 0
    assert f["cc_premium_lines_ever"].iloc[0] == 0
    assert np.isnan(f["cc_recency_days"].iloc[0])
    assert np.isnan(f["cc_premium_spend_share_365"].iloc[0])


# ---------- commodity population (all customers) ----------
def test_commodity_population_share_uses_all_customers_before_cutoff():
    tx = _tx([(1, 1, 50, "CAT_X", 1, 10.0, 0.0, 0.0, 1),
              (2, 2, 60, "CAT_X", 0, 30.0, 0.0, 0.0, 1),
              (3, 3, 100, "CAT_X", 1, 999.0, 0.0, 0.0, 1)])  # at cutoff -> invisible
    keys = pd.DataFrame({"target_commodity": ["CAT_X"], "cutoff_day": [100]})
    f = commodity_population_features(keys, tx)
    assert f["comm_premium_spend_share_365"].iloc[0] == pytest.approx(0.25)
    assert f["comm_n_buyers_365"].iloc[0] == 2


# ---------- exposure / redemption history ----------
def test_exposure_history_counts_campaigns_strictly_before_cutoff():
    exposures = pd.DataFrame({"customer_id": [1, 1, 1], "campaign_id": [1, 2, 3],
                              "start_day": [50, 100, 150]})
    redemptions = pd.DataFrame({"customer_id": [], "day": []})
    f = exposure_history_features(_pairs(cutoff=100), exposures, redemptions)
    assert f["hist_n_prior_campaigns"].iloc[0] == 1
    assert f["hist_n_prior_redemptions"].iloc[0] == 0
    assert np.isnan(f["hist_prior_redemption_rate"].iloc[0]) or f["hist_prior_redemption_rate"].iloc[0] == 0.0


def test_exposure_history_redemptions_strictly_before_cutoff():
    exposures = pd.DataFrame({"customer_id": [1, 1], "campaign_id": [1, 2], "start_day": [20, 30]})
    redemptions = pd.DataFrame({"customer_id": [1, 1], "day": [40, 100]})
    f = exposure_history_features(_pairs(cutoff=100), exposures, redemptions)
    assert f["hist_n_prior_redemptions"].iloc[0] == 1
    assert f["hist_redemption_recency_days"].iloc[0] == 60
    assert f["hist_prior_redemption_rate"].iloc[0] == pytest.approx(0.5)


# ---------- campaign context (known at exposure time) ----------
def _campaign_tables():
    dim_campaign = pd.DataFrame({"campaign_id": [1], "campaign_type": ["TypeB"],
                                 "start_day": [100], "end_day": [130], "window_len": [30]})
    bridge = pd.DataFrame({"coupon_upc": [11, 11, 12], "product_id": [100, 200, 300],
                           "campaign_id": [1, 1, 1]})
    dim_product = pd.DataFrame({"product_id": [100, 200, 300],
                                "commodity_desc": ["CAT_X", "CAT_X", "CAT_Y"],
                                "is_premium": [1, 0, 1]})
    return dim_campaign, bridge, dim_product


def test_campaign_context_counts_pool_products_in_target_commodity():
    dim_campaign, bridge, dim_product = _campaign_tables()
    keys = pd.DataFrame({"campaign_id": [1], "target_commodity": ["CAT_X"]})
    f = campaign_context_features(keys, dim_campaign, bridge, dim_product)
    assert f["campaign_type"].iloc[0] == "TypeB"
    assert f["camp_window_len"].iloc[0] == 30
    assert f["camp_n_coupons"].iloc[0] == 2                      # distinct coupon_upc in campaign
    assert f["camp_n_products_in_commodity"].iloc[0] == 2
    assert f["camp_n_premium_products_in_commodity"].iloc[0] == 1
    assert f["camp_premium_product_share_in_commodity"].iloc[0] == pytest.approx(0.5)


# ---------- assembled matrix ----------
def _full_tables():
    dim_campaign, bridge, dim_product = _campaign_tables()
    labels = pd.DataFrame({
        "observation_id": [0, 1],
        "customer_id": [1, 2],
        "campaign_id": [1, 1],
        "target_commodity": ["CAT_X", "CAT_X"],
        "feature_cutoff_day": [100, 100],
        "window_start": [100, 100], "window_end": [130, 130],
        "label": [1, 0],
    })
    tx = pd.DataFrame({
        "customer_id": [1, 1, 2, 1],
        "basket_id": [1, 2, 3, 4],
        "day": [50, 60, 70, 110],          # last row is inside the outcome window
        "product_id": [100, 300, 200, 100],
        "sales_value": [5.0, 3.0, 4.0, 50.0],
        "coupon_disc": [0.0, -1.0, 0.0, -9.0],
        "retail_disc": [0.0, 0.0, -1.0, 0.0],
        "store_id": [1, 1, 2, 1],
    })
    dim_customer = pd.DataFrame({"customer_id": [1, 2], "classification_1": ["Group1", None],
                                 "classification_2": ["X", None], "classification_3": ["Level1", None],
                                 "classification_4": ["1", None], "classification_5": ["Group2", None],
                                 "HOMEOWNER_DESC": ["Homeowner", None], "KID_CATEGORY_DESC": ["None/Unknown", None],
                                 "has_demographics": [1, 0]})
    exposures = pd.DataFrame({"customer_id": [1, 2, 1], "campaign_id": [1, 1, 9], "start_day": [100, 100, 20]})
    redemptions = pd.DataFrame({"customer_id": [1], "day": [25], "coupon_upc": [11], "campaign_id": [9]})
    return dict(labels=labels, tx=tx, dim_product=dim_product, dim_customer=dim_customer,
                dim_campaign=dim_campaign, exposures=exposures, bridge=bridge, redemptions=redemptions)


def test_matrix_aligns_to_labels_and_carries_no_outcome_columns():
    t = _full_tables()
    m = build_feature_matrix(**t)
    assert list(m["observation_id"]) == [0, 1]
    assert len(m) == len(t["labels"])
    for forbidden in ("label", "window_start", "window_end", "prior_premium_in_commodity"):
        assert forbidden not in m.columns
    feature_cols = [c for c in m.columns if c not in ("observation_id", "customer_id", "campaign_id",
                                                       "target_commodity", "cutoff_day")]
    assert feature_cols, "matrix has no feature columns"
    assert all(c.startswith(FEATURE_PREFIXES) for c in feature_cols), feature_cols
    # spot values: customer 1 history before day 100 = 2 baskets, spend 8; customer 2 = 1 basket, spend 4
    r1, r2 = m.iloc[0], m.iloc[1]
    assert r1["cust_n_baskets_365"] == 2 and r1["cust_spend_365"] == 8.0
    assert r2["cust_n_baskets_365"] == 1 and r2["cust_spend_365"] == 4.0
    assert r1["cc_spend_365"] == 5.0 and r1["cc_premium_lines_ever"] == 1
    assert r1["hist_n_prior_campaigns"] == 1 and r1["hist_n_prior_redemptions"] == 1
    assert r1["cc_share_of_wallet_365"] == pytest.approx(5.0 / 8.0)
    assert r1["demo_classification_1"] == "Group1" and r2["demo_has_demographics"] == 0


def test_matrix_is_invariant_to_any_change_on_or_after_cutoff():
    """The core leakage guarantee: perturbing every row at/after the cutoff
    (transactions, redemptions, exposures) must not change a single feature value."""
    t = _full_tables()
    base = build_feature_matrix(**t)

    p = {k: v.copy() for k, v in t.items()}
    tx = p["tx"]
    fut = tx["day"] >= 100
    tx.loc[fut, "sales_value"] *= 1000
    tx.loc[fut, "product_id"] = 300
    extra = tx[fut].assign(basket_id=99, day=100)            # another row exactly at the cutoff
    p["tx"] = pd.concat([tx, extra], ignore_index=True)
    p["redemptions"] = pd.concat([p["redemptions"],
                                  pd.DataFrame({"customer_id": [1, 2], "day": [100, 125],
                                                "coupon_upc": [11, 11], "campaign_id": [1, 1]})],
                                 ignore_index=True)
    p["exposures"] = pd.concat([p["exposures"],
                                pd.DataFrame({"customer_id": [1], "campaign_id": [7], "start_day": [100]})],
                               ignore_index=True)
    pert = build_feature_matrix(**p)
    pd.testing.assert_frame_equal(base, pert)


def test_matrix_changes_when_pre_cutoff_history_changes():
    """Sanity: the invariance test is only meaningful if pre-cutoff edits DO show up."""
    t = _full_tables()
    base = build_feature_matrix(**t)
    p = {k: v.copy() for k, v in t.items()}
    p["tx"].loc[p["tx"]["day"] == 50, "sales_value"] = 500.0
    pert = build_feature_matrix(**p)
    assert pert.loc[0, "cust_spend_365"] != base.loc[0, "cust_spend_365"]


# ================================================================ Layer 1 (real output)
@pytest.fixture(scope="module")
def real_matrix():
    if not (os.path.exists(REAL) and os.path.exists(LABELS)):
        pytest.skip("real feature matrix not built yet")
    return pd.read_parquet(REAL), pd.read_parquet(LABELS)


def test_real_one_row_per_observation(real_matrix):
    m, lab = real_matrix
    assert len(m) == len(lab)
    assert m["observation_id"].is_unique
    assert set(m["observation_id"]) == set(lab["observation_id"])


def test_real_no_outcome_columns(real_matrix):
    m, _ = real_matrix
    assert not {"label", "window_start", "window_end", "prior_premium_in_commodity"} & set(m.columns)


def test_real_recencies_are_strictly_positive(real_matrix):
    # day < cutoff  =>  recency = cutoff - last_day >= 1 (never 0, which would mean same-day leakage)
    m, _ = real_matrix
    for col in ("cust_recency_days", "cc_recency_days", "cc_premium_recency_days", "hist_redemption_recency_days"):
        v = m[col].dropna()
        assert (v >= 1).all(), col


def test_real_shares_are_within_unit_interval(real_matrix):
    m, _ = real_matrix
    share_cols = [c for c in m.columns if "share" in c]
    assert share_cols
    for col in share_cols:
        v = m[col].dropna()
        assert ((v >= 0) & (v <= 1.0 + 1e-9)).all(), col


def test_real_windows_are_nested(real_matrix):
    m, _ = real_matrix
    lo, hi = min(WINDOWS), max(WINDOWS)
    assert (m[f"cust_n_lines_{lo}"] <= m[f"cust_n_lines_{hi}"]).all()
    assert (m[f"cc_n_lines_{lo}"] <= m[f"cc_n_lines_{hi}"]).all()

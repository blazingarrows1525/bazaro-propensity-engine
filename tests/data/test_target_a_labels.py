"""Leakage & correctness tests for Target A label construction.

Two layers:
 1. Property tests on the REAL produced labels (data/processed/target_a_labels.parquet).
 2. Deterministic boundary-logic tests using tiny in-test tables. These are unit-test
    fixtures to verify window/censoring/leakage logic — NOT project modelling data
    (the data policy D-13/D-14 is about modelling data, and the brief §19.3 explicitly
    asks for controlled label-test fixtures).
"""
import os, sys
import numpy as np
import pandas as pd
import pytest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "..", "src"))
from bazaro.labels.target_a import build_target_a_labels, OUTCOME_WINDOW_DAYS  # noqa: E402

REAL = "data/processed/target_a_labels.parquet"


# ---------- Layer 1: property tests on the real output ----------
@pytest.fixture(scope="module")
def real_labels():
    if not os.path.exists(REAL):
        pytest.skip("real labels not built yet")
    return pd.read_parquet(REAL)


def test_window_is_exactly_30(real_labels):
    assert (real_labels["window_end"] - real_labels["window_start"] == OUTCOME_WINDOW_DAYS).all()


def test_complete_follow_up(real_labels):
    # half-open window [window_start, window_end): its last day, window_end - 1, must be observed
    assert (real_labels["window_end"] - 1 <= 711).all()


def test_label_is_binary(real_labels):
    assert set(real_labels["label"].unique()) <= {0, 1}


def test_feature_cutoff_equals_exposure(real_labels):
    assert (real_labels["feature_cutoff_day"] == real_labels["window_start"]).all()


def test_earliest_flag_marks_group_min(real_labels):
    mn = real_labels.groupby(["customer_id", "target_commodity"])["exposure_day"].transform("min")
    assert (real_labels.loc[real_labels["is_earliest_in_group"] == 1, "exposure_day"]
            == mn[real_labels["is_earliest_in_group"] == 1]).all()


# ---------- Layer 2: deterministic boundary logic (tiny fixtures) ----------
def _fixtures():
    # one household (1), one commodity via product 100 (Private) in a campaign pool
    product = pd.DataFrame({"PRODUCT_ID": [100, 200], "COMMODITY_DESC": ["CAT_X", "CAT_X"],
                            "BRAND": ["Private", "National"]})
    coupon = pd.DataFrame({"COUPON_UPC": [1], "PRODUCT_ID": [100], "CAMPAIGN": [1]})
    campaign_table = pd.DataFrame({"household_key": [1], "CAMPAIGN": [1], "DESCRIPTION": ["TypeB"]})
    campaign_desc = pd.DataFrame({"CAMPAIGN": [1], "DESCRIPTION": ["TypeB"], "START_DAY": [100], "END_DAY": [130]})
    return product, coupon, campaign_table, campaign_desc


def _labels_for_purchase_days(days, max_day=200):
    product, coupon, ctab, cdesc = _fixtures()
    tx = pd.DataFrame({"household_key": [1] * len(days), "PRODUCT_ID": [100] * len(days), "DAY": days})
    return build_target_a_labels(tx, product, ctab, cdesc, coupon, mode="private", max_day=max_day)


def test_positive_inside_window():
    # exposure_day=100, window [100, 130) = days 100..129; premium purchase at day 110 -> positive
    lab = _labels_for_purchase_days([110])
    assert lab["label"].iloc[0] == 1


def test_boundary_half_open_window():
    # window is [exposure_day, exposure_day + 30): days 100..129, 30 day indices
    assert _labels_for_purchase_days([100])["label"].iloc[0] == 1   # exposure day itself
    assert _labels_for_purchase_days([129])["label"].iloc[0] == 1   # day +29, last day inside
    assert _labels_for_purchase_days([130])["label"].iloc[0] == 0   # day +30 is outside


def test_negative_before_and_after_window():
    assert _labels_for_purchase_days([99])["label"].iloc[0] == 0    # day before exposure
    assert _labels_for_purchase_days([131])["label"].iloc[0] == 0   # day after window end


def test_national_brand_purchase_is_not_positive():
    # buy the National product (200) inside window -> not a premium purchase -> 0
    product, coupon, ctab, cdesc = _fixtures()
    tx = pd.DataFrame({"household_key": [1], "PRODUCT_ID": [200], "DAY": [110]})
    lab = build_target_a_labels(tx, product, ctab, cdesc, coupon, mode="private", max_day=200)
    assert lab["label"].iloc[0] == 0


def test_prior_flag_strictly_before_cutoff():
    # purchase at day 90 (before exposure 100) -> prior flag 1, label 0 (outside window)
    lab = _labels_for_purchase_days([90])
    assert lab["prior_premium_in_commodity"].iloc[0] == 1
    assert lab["label"].iloc[0] == 0
    # purchase exactly at cutoff (100) is NOT "prior" (strictly before), and IS in-window -> label 1
    lab2 = _labels_for_purchase_days([100])
    assert lab2["prior_premium_in_commodity"].iloc[0] == 0
    assert lab2["label"].iloc[0] == 1


def test_censoring_excludes_incomplete_window():
    # window days 100..129: a row needs day 129 in the data
    assert len(_labels_for_purchase_days([110], max_day=120)) == 0
    assert len(_labels_for_purchase_days([110], max_day=128)) == 0   # one day short
    kept = _labels_for_purchase_days([110], max_day=129)             # exactly complete
    assert len(kept) == 1 and kept["label"].iloc[0] == 1


def test_precomputed_premium_flag_overrides_brand():
    # flag mode: the price-tier flag decides; product 200 (National) is flagged premium, 100 is not
    product, coupon, ctab, cdesc = _fixtures()
    product = product.assign(is_premium=[0, 1])
    coupon = pd.DataFrame({"COUPON_UPC": [1, 2], "PRODUCT_ID": [100, 200], "CAMPAIGN": [1, 1]})
    tx = pd.DataFrame({"household_key": [1, 1], "PRODUCT_ID": [100, 200], "DAY": [105, 140]})
    lab = build_target_a_labels(tx, product, ctab, cdesc, coupon, mode="flag", max_day=200)
    assert len(lab) == 1 and lab["label"].iloc[0] == 0      # the private buy at 105 no longer counts
    tx2 = pd.DataFrame({"household_key": [1], "PRODUCT_ID": [200], "DAY": [110]})
    assert build_target_a_labels(tx2, product, ctab, cdesc, coupon, mode="flag", max_day=200)["label"].iloc[0] == 1


def test_flag_mode_requires_the_flag_column():
    product, coupon, ctab, cdesc = _fixtures()
    tx = pd.DataFrame({"household_key": [1], "PRODUCT_ID": [100], "DAY": [110]})
    with pytest.raises(ValueError):
        build_target_a_labels(tx, product, ctab, cdesc, coupon, mode="flag", max_day=200)

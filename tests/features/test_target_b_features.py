"""Leakage tests for the Target B feature matrix (real behaviour features at each scoring date)."""
import os
import sys

import numpy as np
import pandas as pd
import pytest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "..", "src"))
from bazaro.features.target_b import TB_KEYS, build_target_b_features  # noqa: E402

REAL = "data/processed/features/target_b_features.parquet"


def _tables():
    rng = np.random.default_rng(0)
    n = 400
    tx = pd.DataFrame({
        "customer_id": rng.integers(1, 6, n), "basket_id": rng.integers(1, 120, n),
        "day": rng.integers(1, 300, n), "product_id": rng.integers(1, 4, n),
        "sales_value": rng.uniform(1, 9, n), "coupon_disc": -(rng.random(n) < 0.2).astype(float),
        "retail_disc": -rng.random(n), "store_id": rng.integers(1, 3, n)})
    dim_product = pd.DataFrame({"product_id": [1, 2, 3], "commodity_desc": ["A", "B", "C"], "is_premium": [1, 0, 0]})
    dim_customer = pd.DataFrame({"customer_id": [1, 2, 3, 4, 5], "classification_1": ["x", "y", None, "x", "y"],
                                 "has_demographics": [1, 1, 0, 1, 1]})
    exposures = pd.DataFrame({"customer_id": [1, 2, 3], "campaign_id": [1, 1, 2], "start_day": [90, 90, 180]})
    redemptions = pd.DataFrame({"customer_id": [1, 2], "day": [95, 170]})
    labels = pd.DataFrame({"observation_id": range(10), "customer_id": [1, 2, 3, 4, 5] * 2,
                           "scoring_day": [150] * 5 + [200] * 5})
    return dict(labels=labels, tx=tx, dim_product=dim_product, dim_customer=dim_customer,
                exposures=exposures, redemptions=redemptions)


def test_matrix_is_aligned_and_has_no_label_columns():
    t = _tables()
    m = build_target_b_features(**t)
    assert len(m) == len(t["labels"])
    assert m["observation_id"].tolist() == t["labels"]["observation_id"].tolist()
    assert list(m.columns[:3]) == TB_KEYS
    assert not {"label", "signup_day", "window_end", "provenance"} & set(m.columns)


def test_features_ignore_everything_on_or_after_the_scoring_day():
    t = _tables()
    base = build_target_b_features(**t)
    p = {k: v.copy() for k, v in t.items()}
    fut = p["tx"]["day"] >= 150
    p["tx"].loc[fut, "sales_value"] *= 10
    p["tx"].loc[fut, "basket_id"] += 10_000
    p["tx"] = pd.concat([p["tx"], p["tx"][fut].assign(day=150)], ignore_index=True)  # rows ON the cutoff
    p["exposures"] = pd.concat([p["exposures"], pd.DataFrame(
        {"customer_id": [4, 5], "campaign_id": [9, 9], "start_day": [150, 175]})], ignore_index=True)
    p["redemptions"] = pd.concat([p["redemptions"], pd.DataFrame({"customer_id": [4], "day": [150]})])
    pert = build_target_b_features(**p)
    early = base["cutoff_day"] == 150
    pd.testing.assert_frame_equal(base[early].reset_index(drop=True), pert[early].reset_index(drop=True))


def test_recent_exposure_window():
    t = _tables()
    m = build_target_b_features(**t).set_index(["customer_id", "cutoff_day"])
    assert m.loc[(3, 200), "hist_exposed_last_30"] == 1     # started day 180, inside [170, 200)
    assert m.loc[(3, 150), "hist_exposed_last_30"] == 0     # day 180 is in the future at 150
    assert m.loc[(1, 150), "hist_exposed_last_30"] == 0     # started day 90, outside [120, 150)


@pytest.fixture(scope="module")
def real():
    if not os.path.exists(REAL):
        pytest.skip("real Target B features not built yet")
    return pd.read_parquet(REAL)


def test_real_matrix_keys_unique(real):
    assert real["observation_id"].is_unique
    assert not real.duplicated(["customer_id", "cutoff_day"]).any()

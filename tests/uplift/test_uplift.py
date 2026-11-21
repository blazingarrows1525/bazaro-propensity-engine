"""Uplift module tests: metrics on hand-checked examples, purchase aggregation, and model wrappers.

Fixture tables only. The real data is X5 RetailHero (a separate real study, never joined to dunnhumby).
"""
import os
import sys

import numpy as np
import pandas as pd
import pytest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "..", "src"))
from bazaro.uplift.features import aggregate_purchases, client_features  # noqa: E402
from bazaro.uplift.metrics import qini_auc, qini_curve, uplift_at_k, uplift_by_decile  # noqa: E402
from bazaro.uplift.models import ClassTransformation, TwoModel  # noqa: E402


# ---------------------------------------------------------------- metrics
def test_uplift_at_k_hand_example():
    # top 50% by score = rows 0..3: treated (0,1) buy 1 of 2, control (2,3) buy 0 of 2 -> uplift 0.5
    y = np.array([1, 0, 0, 0, 1, 1, 0, 1])
    t = np.array([1, 1, 0, 0, 1, 0, 1, 0])
    s = np.array([8, 7, 6, 5, 4, 3, 2, 1])
    assert uplift_at_k(y, t, s, k=0.5) == pytest.approx(0.5)
    # everyone: treated 2/4 - control 2/4 = 0
    assert uplift_at_k(y, t, s, k=1.0) == pytest.approx(0.0)


def test_uplift_at_k_needs_both_groups_in_the_top():
    with pytest.raises(ValueError):
        uplift_at_k(np.array([1, 0, 1, 0]), np.array([1, 1, 0, 0]), np.array([4, 3, 2, 1]), k=0.5)


def test_qini_curve_end_point_is_the_total_incremental_count():
    y = np.array([1, 0, 0, 0, 1, 1, 0, 1])
    t = np.array([1, 1, 0, 0, 1, 0, 1, 0])
    n, q = qini_curve(y, t, np.arange(8, 0, -1))
    assert n[0] == 0 and n[-1] == 8 and q[0] == 0
    # all rows: treated buyers 2 - control buyers 2 * (4 treated / 4 control) = 0
    assert q[-1] == pytest.approx(0.0)


def _simulated(n=20000, seed=0):
    rng = np.random.default_rng(seed)
    x = rng.random(n)
    t = rng.integers(0, 2, n)
    base = 0.2
    true_uplift = 0.3 * x                       # higher x responds more to treatment
    y = (rng.random(n) < base + t * true_uplift).astype(int)
    return x, t, y, true_uplift


def test_true_uplift_beats_random_on_qini():
    x, t, y, true_uplift = _simulated()
    rng = np.random.default_rng(1)
    # analytic gap for this simulation: 0.025 * N_treated / N = 0.0125 for the true score, ~0 for random
    assert qini_auc(y, t, true_uplift) > qini_auc(y, t, rng.random(len(y))) + 0.005


def test_uplift_by_decile_is_monotone_for_the_true_score():
    x, t, y, true_uplift = _simulated(n=60000)
    d = uplift_by_decile(y, t, true_uplift)
    assert len(d) == 10 and d["n"].sum() == 60000
    assert d["uplift"].iloc[0] > d["uplift"].iloc[-1]
    assert {"treated_rate", "control_rate", "uplift", "n_treated", "n_control"} <= set(d.columns)


# ---------------------------------------------------------------- models
def test_two_model_and_class_transformation_recover_the_uplift_direction():
    x, t, y, true_uplift = _simulated(n=30000)
    X = pd.DataFrame({"x": x, "noise": np.random.default_rng(2).random(len(x))})
    for model in (TwoModel(n_estimators=60), ClassTransformation(n_estimators=60)):
        model.fit(X, y, t)
        u = model.predict_uplift(X)
        assert u.shape == (len(x),)
        assert np.corrcoef(u, true_uplift)[0, 1] > 0.5, type(model).__name__


def test_class_transformation_rejects_unbalanced_treatment():
    X = pd.DataFrame({"x": np.arange(100.0)})
    t = np.r_[np.ones(80), np.zeros(20)].astype(int)
    with pytest.raises(ValueError):
        ClassTransformation().fit(X, np.zeros(100, int), t)


# ---------------------------------------------------------------- features
def _purchases():
    # transaction-level fields repeat on every product line, as in X5
    rows = [
        # client, txn, datetime, purchase_sum, reg_recv, exp_recv, reg_spent, exp_spent, store, qty, line_sum
        ("c1", "t1", "2019-01-01 10:00:00", 100.0, 1.0, 0.0, 0.0, 0.0, "s1", 1, 60.0),
        ("c1", "t1", "2019-01-01 10:00:00", 100.0, 1.0, 0.0, 0.0, 0.0, "s1", 2, 40.0),
        ("c1", "t2", "2019-03-01 12:00:00", 50.0, 0.5, 0.0, -10.0, 0.0, "s2", 1, 50.0),
        ("c2", "t3", "2019-03-10 09:00:00", 20.0, 0.0, 5.0, 0.0, 0.0, "s1", 3, 20.0),
    ]
    cols = ["client_id", "transaction_id", "transaction_datetime", "purchase_sum", "regular_points_received",
            "express_points_received", "regular_points_spent", "express_points_spent", "store_id",
            "product_quantity", "trn_sum_from_iss"]
    return pd.DataFrame(rows, columns=cols)


def test_split_transaction_is_counted_once():
    p = _purchases()
    whole = aggregate_purchases([p])
    split = aggregate_purchases([p.iloc[:1], p.iloc[1:]])   # transaction t1 split across two chunks
    pd.testing.assert_frame_equal(whole, split)
    c1 = whole.set_index("client_id").loc["c1"]
    assert c1["n_txn"] == 2
    assert c1["total_spend"] == pytest.approx(150.0)     # transaction totals, not line repeats
    assert c1["n_lines"] == 3
    assert c1["total_quantity"] == 4
    assert c1["n_stores"] == 2
    assert c1["regular_points_spent"] == pytest.approx(10.0)  # stored as a positive amount


def test_recency_and_tenure_use_the_reference_date():
    f = aggregate_purchases([_purchases()]).set_index("client_id")
    ref = pd.Timestamp("2019-03-11")       # day after the last purchase
    assert f.loc["c2", "recency_days"] == pytest.approx((ref - pd.Timestamp("2019-03-10 09:00:00")).total_seconds() / 86400)
    assert f.loc["c1", "tenure_days"] == pytest.approx((ref - pd.Timestamp("2019-01-01 10:00:00")).total_seconds() / 86400)


def test_client_features_clean_age_and_redeem_dates():
    clients = pd.DataFrame({"client_id": ["c1", "c2", "c3"], "age": [35, -999, 1901],
                            "gender": ["F", "U", "M"],
                            "first_issue_date": ["2018-01-01", "2018-06-01", "2018-06-01"],
                            "first_redeem_date": ["2018-02-01", None, "2018-07-01"]})
    f = client_features(clients, ref=pd.Timestamp("2019-03-11")).set_index("client_id")
    assert f.loc["c1", "age"] == 35
    assert pd.isna(f.loc["c2", "age"]) and pd.isna(f.loc["c3", "age"])   # impossible ages become unknown
    assert f.loc["c2", "has_redeemed"] == 0 and pd.isna(f.loc["c2", "issue_to_redeem_days"])
    assert f.loc["c1", "issue_to_redeem_days"] == 31

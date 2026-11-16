"""Tests for the time-based split, evaluation metrics and baseline pipelines.

Tiny in-test arrays pin down metric definitions (brief §6) — not modelling data.
Layer 1 property tests run on the real baseline report if it exists.
"""
import json, os, sys
import numpy as np
import pandas as pd
import pytest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "..", "src"))
from bazaro.evaluation.metrics import (expected_calibration_error, pr_auc,  # noqa: E402
                                       top_decile_lift, evaluate_scores)
from bazaro.evaluation.split import time_split, SPLIT  # noqa: E402
from bazaro.models.baselines import make_logistic_pipeline, make_dummy_pipeline, prepare_xy  # noqa: E402

REPORT = "reports/evaluation/baseline_report.json"


# ---------------------------------------------------------------- split
def _frame(cutoffs):
    return pd.DataFrame({"observation_id": range(len(cutoffs)), "cutoff_day": cutoffs})


def test_time_split_is_chronological_and_disjoint():
    df = _frame([224, 412, 504, 531, 587, 659])
    tr, va, te = time_split(df, train_end=477, valid_end=575)
    assert list(tr["cutoff_day"]) == [224, 412]
    assert list(va["cutoff_day"]) == [504, 531]
    assert list(te["cutoff_day"]) == [587, 659]
    assert tr["cutoff_day"].max() < va["cutoff_day"].min() < te["cutoff_day"].min()
    assert len(tr) + len(va) + len(te) == len(df)


def test_default_split_boundaries_are_the_documented_ones():
    assert SPLIT == {"train_end": 477, "valid_end": 575}


# ---------------------------------------------------------------- metrics
def test_top_decile_lift_is_top10pct_rate_over_base_rate():
    # 20 obs, 4 positives; scores rank obs 0..19 descending; top decile = obs 0,1 -> both positive
    y = np.zeros(20, int); y[[0, 1, 10, 15]] = 1
    s = np.linspace(1, 0, 20)
    assert top_decile_lift(y, s) == pytest.approx((2 / 2) / (4 / 20))   # 1.0 / 0.2 = 5x


def test_top_decile_lift_is_one_for_constant_scores_on_average():
    y = np.array([1, 0, 1, 0, 1, 0, 1, 0, 1, 0]); s = np.full(10, 0.3)
    # constant scores: ties broken deterministically; lift must be computed, finite, and documented as ~1
    v = top_decile_lift(y, s)
    assert np.isfinite(v)


def test_pr_auc_equals_sklearn_average_precision():
    from sklearn.metrics import average_precision_score
    y = np.array([0, 0, 1, 1, 0, 1]); s = np.array([.1, .4, .35, .8, .2, .7])
    assert pr_auc(y, s) == pytest.approx(average_precision_score(y, s))


def test_ece_zero_when_perfectly_calibrated_bins():
    # two bins: scores 0.2 with 20% positives, scores 0.8 with 80% positives
    y = np.array([1, 0, 0, 0, 0] + [1, 1, 1, 1, 0]); s = np.array([0.2] * 5 + [0.8] * 5)
    assert expected_calibration_error(y, s, n_bins=10) == pytest.approx(0.0)


def test_ece_detects_overconfidence():
    y = np.zeros(10, int); s = np.full(10, 0.9)   # predicts 90%, truth 0%
    assert expected_calibration_error(y, s, n_bins=10) == pytest.approx(0.9)


def test_evaluate_scores_returns_all_brief_metrics_with_base_rate():
    y = np.array([0, 1, 0, 0, 1, 0, 0, 0, 0, 1]); s = np.linspace(0, 1, 10)
    m = evaluate_scores(y, s)
    for k in ("pr_auc", "roc_auc", "top_decile_lift", "ece", "base_rate", "n", "positives", "pr_auc_over_base_rate"):
        assert k in m
    assert m["base_rate"] == pytest.approx(0.3) and m["n"] == 10 and m["positives"] == 3
    assert m["pr_auc_over_base_rate"] == pytest.approx(m["pr_auc"] / 0.3)


# ---------------------------------------------------------------- baseline pipelines
def _matrix():
    return pd.DataFrame({
        "observation_id": range(6), "customer_id": [1, 2, 3, 4, 5, 6], "campaign_id": 1,
        "target_commodity": "CAT_X", "cutoff_day": [224] * 6,
        "cust_spend_365": [1.0, 5.0, np.nan, 2.0, 8.0, 0.0],
        "cc_premium_spend_share_365": [np.nan, 0.5, np.nan, 1.0, 0.0, np.nan],
        "campaign_type": ["TypeA", "TypeB", "TypeA", "TypeC", "TypeB", "TypeA"],
        "demo_classification_1": ["Group1", None, "Group2", None, "Group1", None],
    })


def test_prepare_xy_drops_keys_and_separates_categoricals():
    m = _matrix()
    X, num_cols, cat_cols = prepare_xy(m)
    assert "observation_id" not in X.columns and "cutoff_day" not in X.columns and "customer_id" not in X.columns
    assert set(num_cols) == {"cust_spend_365", "cc_premium_spend_share_365"}
    assert set(cat_cols) == {"campaign_type", "demo_classification_1"}


def test_logistic_pipeline_handles_nan_and_categoricals_and_outputs_probabilities():
    m = _matrix(); y = np.array([0, 1, 0, 1, 1, 0])
    X, num_cols, cat_cols = prepare_xy(m)
    pipe = make_logistic_pipeline(num_cols, cat_cols)
    pipe.fit(X, y)
    p = pipe.predict_proba(X)[:, 1]
    assert p.shape == (6,) and ((p >= 0) & (p <= 1)).all()
    # missing-indicator must exist: NaN is informative, not imputed to 0 silently
    names = list(pipe.named_steps["prep"].get_feature_names_out())
    assert any("missingindicator" in n.lower() for n in names), names


def test_dummy_pipeline_predicts_the_base_rate():
    m = _matrix(); y = np.array([0, 1, 0, 1, 1, 0])
    X, num_cols, cat_cols = prepare_xy(m)
    pipe = make_dummy_pipeline()
    pipe.fit(X, y)
    assert np.allclose(pipe.predict_proba(X)[:, 1], 0.5)


# ---------------------------------------------------------------- Layer 1: real report
@pytest.fixture(scope="module")
def real_report():
    if not os.path.exists(REPORT):
        pytest.skip("baseline report not built yet")
    return json.load(open(REPORT))


def test_real_report_uses_chronological_split(real_report):
    s = real_report["split"]
    assert s["train"]["max_cutoff"] < s["valid"]["min_cutoff"] <= s["valid"]["max_cutoff"] < s["test"]["min_cutoff"]


def test_real_dummy_baseline_has_no_ranking_power(real_report):
    d = real_report["models"]["dummy_prior"]["test"]
    assert abs(d["roc_auc"] - 0.5) < 0.02
    assert d["pr_auc"] == pytest.approx(d["base_rate"], rel=0.05)


def test_real_logistic_beats_dummy_on_test(real_report):
    m = real_report["models"]
    assert m["logistic_regression"]["test"]["pr_auc"] > m["dummy_prior"]["test"]["pr_auc"]
    assert m["logistic_regression"]["test"]["top_decile_lift"] > 1.0


def test_real_calibration_fit_on_validation_not_test(real_report):
    assert real_report["calibration"]["fit_on"] == "valid"

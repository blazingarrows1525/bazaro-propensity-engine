"""Tests for the Day 13 LightGBM model (same split + metrics as the baselines).

Tiny in-test frames pin down behaviour (NaN + categoricals handled natively, early stopping
uses the validation fold, probabilities in [0,1]). Layer 1 property tests run on the real
GBM report if it exists.
"""
import json, os, sys
import numpy as np
import pandas as pd
import pytest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "..", "src"))
from bazaro.models.gbm import DEFAULT_PARAMS, fit_lgbm, to_lgbm_frame  # noqa: E402
from bazaro.models.baselines import prepare_xy  # noqa: E402

REPORT = "reports/evaluation/gbm_report.json"
BASELINE = "reports/evaluation/baseline_report.json"


def _matrix(n=60, seed=0):
    rng = np.random.default_rng(seed)
    x = rng.normal(size=n)
    m = pd.DataFrame({
        "observation_id": range(n), "customer_id": range(n), "campaign_id": 1,
        "target_commodity": "CAT_X", "cutoff_day": 224,
        "cust_spend_365": np.where(rng.random(n) < 0.3, np.nan, x * 10),
        "cc_premium_spend_share_365": np.where(rng.random(n) < 0.5, np.nan, rng.random(n)),
        "campaign_type": rng.choice(["TypeA", "TypeB", "TypeC"], n),
        "demo_classification_1": rng.choice(["Group1", "Group2", None], n),
    })
    y = (x + rng.normal(scale=0.5, size=n) > 0).astype(int)
    return m, y


def test_to_lgbm_frame_makes_categoricals_category_dtype_and_keeps_nan():
    m, _ = _matrix()
    X, num_cols, cat_cols = prepare_xy(m)
    Xl = to_lgbm_frame(X, cat_cols)
    for c in cat_cols:
        assert str(Xl[c].dtype) == "category"
    assert Xl["cust_spend_365"].isna().any()          # NaN preserved, not imputed
    assert list(Xl.columns) == list(X.columns)


def test_fit_lgbm_early_stops_on_validation_and_outputs_probabilities():
    m, y = _matrix(120)
    X, num_cols, cat_cols = prepare_xy(m)
    Xtr, ytr, Xva, yva = X.iloc[:80], y[:80], X.iloc[80:], y[80:]
    model, info = fit_lgbm(Xtr, ytr, Xva, yva, cat_cols, params={**DEFAULT_PARAMS, "n_estimators": 50})
    p = model.predict_proba(to_lgbm_frame(Xva, cat_cols))[:, 1]
    assert p.shape == (40,) and ((p >= 0) & (p <= 1)).all()
    assert 1 <= info["best_iteration"] <= 50
    assert info["early_stopping_on"] == "valid"


def test_fit_lgbm_is_deterministic_with_fixed_seed():
    m, y = _matrix(120)
    X, _, cat_cols = prepare_xy(m)
    a, _ = fit_lgbm(X.iloc[:80], y[:80], X.iloc[80:], y[80:], cat_cols, params={**DEFAULT_PARAMS, "n_estimators": 30})
    b, _ = fit_lgbm(X.iloc[:80], y[:80], X.iloc[80:], y[80:], cat_cols, params={**DEFAULT_PARAMS, "n_estimators": 30})
    Xl = to_lgbm_frame(X.iloc[80:], cat_cols)
    assert np.allclose(a.predict_proba(Xl)[:, 1], b.predict_proba(Xl)[:, 1])


# ---------------------------------------------------------------- Layer 1: real report
@pytest.fixture(scope="module")
def real_reports():
    if not (os.path.exists(REPORT) and os.path.exists(BASELINE)):
        pytest.skip("gbm report not built yet")
    return json.load(open(REPORT)), json.load(open(BASELINE))


def test_real_gbm_uses_same_split_as_baseline(real_reports):
    g, b = real_reports
    assert g["split"]["boundaries"] == b["split"]["boundaries"]
    assert g["split"]["test"]["n"] == b["split"]["test"]["n"]


def test_real_gbm_calibration_and_early_stopping_never_touch_test(real_reports):
    g, _ = real_reports
    assert g["calibration"]["fit_on"] == "valid"
    assert g["models"]["lightgbm"]["early_stopping_on"] == "valid"


def test_real_comparison_table_includes_baseline_and_gbm(real_reports):
    g, b = real_reports
    cmp = g["comparison_test"]
    assert "logistic_regression_calibrated" in cmp and "lightgbm_calibrated" in cmp
    assert cmp["logistic_regression_calibrated"]["pr_auc"] == pytest.approx(
        b["models"]["logistic_regression_calibrated"]["test"]["pr_auc"])

"""Day 13 — LightGBM for Target A on the same split/metrics as the baselines.

Why LightGBM: native NaN handling (an unknown share stays unknown), native categoricals
(no one-hot explosion on anonymised demographics), fast on 400k rows, SHAP-ready.

Early stopping and calibration both use the VALIDATION fold; the test fold is never touched
before final evaluation.
"""
from __future__ import annotations

import lightgbm as lgb
import numpy as np
import pandas as pd

DEFAULT_PARAMS = {
    "objective": "binary",
    "n_estimators": 2000,
    "learning_rate": 0.03,
    "num_leaves": 31,
    "min_child_samples": 200,
    "feature_fraction": 0.8,
    "bagging_fraction": 0.8,
    "bagging_freq": 1,
    "lambda_l2": 10.0,
    "cat_l2": 10.0,
    "cat_smooth": 50.0,
    "random_state": 42,
    "n_jobs": -1,
    "verbose": -1,
}


def to_lgbm_frame(X: pd.DataFrame, cat_cols, categories: dict | None = None) -> pd.DataFrame:
    """Cast categorical columns to pandas 'category' (LightGBM native). NaN is left as NaN.
    Pass `categories` (from a fitted frame) so scoring-time codes match training."""
    Xl = X.copy()
    for c in cat_cols:
        s = Xl[c].astype(object).where(Xl[c].notna(), np.nan)
        if categories and c in categories:
            Xl[c] = pd.Categorical(s, categories=categories[c])
        else:
            Xl[c] = pd.Categorical(s)
    return Xl


def fit_lgbm(Xtr, ytr, Xva, yva, cat_cols, params: dict | None = None, early_stopping_rounds: int = 100):
    params = dict(DEFAULT_PARAMS if params is None else params)
    # LightGBM's C API wants a contiguous float label buffer; pandas slices can hand it
    # non-contiguous int views, which crashed (access violation) on the full folds.
    ytr = np.ascontiguousarray(np.asarray(ytr, dtype=np.float64))
    yva = np.ascontiguousarray(np.asarray(yva, dtype=np.float64))
    Xtr_l = to_lgbm_frame(Xtr, cat_cols)
    cats = {c: list(Xtr_l[c].cat.categories) for c in cat_cols}
    Xva_l = to_lgbm_frame(Xva, cat_cols, cats)
    model = lgb.LGBMClassifier(**params)
    model.fit(Xtr_l, ytr, eval_X=Xva_l, eval_y=yva, eval_metric="average_precision",
              categorical_feature=list(cat_cols),
              callbacks=[lgb.early_stopping(early_stopping_rounds, verbose=False)])
    best = int(model.best_iteration_ or params["n_estimators"])
    info = {"best_iteration": best, "early_stopping_on": "valid", "params": params,
            "categories": cats}
    return model, info

"""Baseline models for Target A (Day 12): a prior-rate dummy and a logistic regression.

Both are sklearn Pipelines so the exact preprocessing is serialised with the model:
  * numeric  : missing-indicator (NaN is informative — "no history" ≠ 0) + median impute + scale
  * categorical: most-frequent impute + one-hot (unknown categories ignored at scoring time)
"""
from __future__ import annotations

import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.dummy import DummyClassifier
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

from bazaro.features.point_in_time import OBS_KEYS


def prepare_xy(matrix: pd.DataFrame):
    """Drop observation keys; return (X, numeric_cols, categorical_cols)."""
    X = matrix.drop(columns=[c for c in OBS_KEYS if c in matrix.columns])
    cat_cols = [c for c in X.columns if X[c].dtype == object or str(X[c].dtype) in ("category", "string")]
    num_cols = [c for c in X.columns if c not in cat_cols]
    X = X.copy()
    for c in cat_cols:
        X[c] = X[c].astype(object).where(X[c].notna(), None)
    return X, num_cols, cat_cols


def make_preprocessor(num_cols, cat_cols) -> ColumnTransformer:
    num = Pipeline([("impute", SimpleImputer(strategy="median", add_indicator=True)),
                    ("scale", StandardScaler())])
    cat = Pipeline([("impute", SimpleImputer(strategy="most_frequent")),
                    ("onehot", OneHotEncoder(handle_unknown="ignore", sparse_output=False))])
    return ColumnTransformer([("num", num, num_cols), ("cat", cat, cat_cols)],
                             verbose_feature_names_out=True)


def make_logistic_pipeline(num_cols, cat_cols, C: float = 1.0, max_iter: int = 2000) -> Pipeline:
    return Pipeline([("prep", make_preprocessor(num_cols, cat_cols)),
                     ("clf", LogisticRegression(C=C, max_iter=max_iter, solver="lbfgs"))])


def make_dummy_pipeline() -> Pipeline:
    return Pipeline([("clf", DummyClassifier(strategy="prior"))])

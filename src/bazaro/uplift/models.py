"""Uplift learners on LightGBM.

TwoModel             fit P(y | x, treated) and P(y | x, control) separately; uplift = difference
ClassTransformation  Jaskowski & Jaroszewicz (2012): z = 1 when (treated and bought) or
                     (control and did not buy); with a 50/50 treatment split, uplift = 2 P(z=1|x) - 1
"""
from __future__ import annotations

import lightgbm as lgb
import numpy as np

PARAMS = {"n_estimators": 300, "learning_rate": 0.05, "num_leaves": 31, "min_child_samples": 100,
          "subsample": 0.8, "subsample_freq": 1, "colsample_bytree": 0.8, "reg_lambda": 5.0,
          "random_state": 42, "n_jobs": -1, "verbose": -1}


def _clf(**over):
    return lgb.LGBMClassifier(**{**PARAMS, **over})


class TwoModel:
    def __init__(self, **params):
        self.params = params

    def fit(self, X, y, t):
        y, t = np.asarray(y, dtype=float), np.asarray(t)
        self.treated_ = _clf(**self.params).fit(X[t == 1], y[t == 1])
        self.control_ = _clf(**self.params).fit(X[t == 0], y[t == 0])
        return self

    def predict_uplift(self, X):
        return self.treated_.predict_proba(X)[:, 1] - self.control_.predict_proba(X)[:, 1]


class ClassTransformation:
    def __init__(self, tolerance: float = 0.05, **params):
        self.tolerance, self.params = tolerance, params

    def fit(self, X, y, t):
        y, t = np.asarray(y), np.asarray(t)
        share = t.mean()
        if abs(share - 0.5) > self.tolerance:
            raise ValueError(f"class transformation needs a ~50/50 treatment split; got {share:.2f}")
        z = (y * t + (1 - y) * (1 - t)).astype(float)
        self.model_ = _clf(**self.params).fit(X, z)
        return self

    def predict_uplift(self, X):
        return 2 * self.model_.predict_proba(X)[:, 1] - 1

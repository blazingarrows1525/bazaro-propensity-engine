"""Uplift metrics for a randomised treatment/control experiment.

uplift_at_k   response rate of treated minus control among the top-k share ranked by score
              (the X5 RetailHero competition metric used k = 0.3)
qini_curve    cumulative incremental responders when targeting the top n:
              Q(n) = Y_t(n) - Y_c(n) * N_t(n) / N_c(n)
qini_auc      mean gap between the model's Qini curve and the random-targeting line,
              divided by the number of rows (0 = no better than random)
uplift_by_decile  treated rate, control rate and uplift in each score decile (1 = highest score)
"""
from __future__ import annotations

import numpy as np
import pandas as pd


def _order(score):
    return np.argsort(-np.asarray(score, dtype=float), kind="stable")


def uplift_at_k(y, t, score, k: float = 0.3) -> float:
    y, t = np.asarray(y), np.asarray(t)
    n = int(np.ceil(k * len(y)))
    top = _order(score)[:n]
    yt, tt = y[top], t[top]
    if tt.sum() == 0 or tt.sum() == len(tt):
        raise ValueError("the top-k share must contain both treated and control rows")
    return float(yt[tt == 1].mean() - yt[tt == 0].mean())


def qini_curve(y, t, score):
    y, t = np.asarray(y, dtype=float), np.asarray(t, dtype=float)
    o = _order(score)
    y, t = y[o], t[o]
    n_t, n_c = np.cumsum(t), np.cumsum(1 - t)
    y_t, y_c = np.cumsum(y * t), np.cumsum(y * (1 - t))
    ratio = np.divide(n_t, n_c, out=np.zeros_like(n_t), where=n_c > 0)
    q = y_t - y_c * ratio
    return np.r_[0, np.arange(1, len(y) + 1)], np.r_[0.0, q]


def qini_auc(y, t, score) -> float:
    n, q = qini_curve(y, t, score)
    random_line = q[-1] * n / n[-1]
    return float(np.mean(q - random_line) / n[-1])


def uplift_by_decile(y, t, score, n_bins: int = 10) -> pd.DataFrame:
    y, t = np.asarray(y, dtype=float), np.asarray(t)
    rows = []
    for d, idx in enumerate(np.array_split(_order(score), n_bins), start=1):
        yy, tt = y[idx], t[idx]
        tr = yy[tt == 1].mean() if (tt == 1).any() else np.nan
        cr = yy[tt == 0].mean() if (tt == 0).any() else np.nan
        rows.append({"decile": d, "n": int(len(idx)), "n_treated": int((tt == 1).sum()),
                     "n_control": int((tt == 0).sum()), "treated_rate": tr, "control_rate": cr,
                     "uplift": tr - cr})
    return pd.DataFrame(rows)

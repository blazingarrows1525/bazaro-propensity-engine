"""Tables behind the evaluation figures: decile lift / capture and reliability (calibration)."""
from __future__ import annotations

import numpy as np
import pandas as pd


def decile_table(y_true, scores, n_deciles: int = 10) -> pd.DataFrame:
    """Rank by score (stable, descending), cut into `n_deciles` equal-count bins.
    decile 1 = top-scored. lift = positive_rate / overall rate; cum_capture = share of all
    positives found in deciles 1..d."""
    y = np.asarray(y_true, dtype=float)
    s = np.asarray(scores, dtype=float)
    order = np.argsort(-s, kind="stable")
    y_sorted, s_sorted = y[order], s[order]
    bins = np.array_split(np.arange(len(y)), n_deciles)
    base = y.mean()
    rows, cum_pos = [], 0.0
    for d, idx in enumerate(bins, start=1):
        pos = y_sorted[idx].sum(); cum_pos += pos
        rows.append({"decile": d, "n": int(len(idx)), "positives": int(pos),
                     "positive_rate": pos / len(idx) if len(idx) else np.nan,
                     "lift": (pos / len(idx)) / base if base > 0 and len(idx) else np.nan,
                     "cum_capture": cum_pos / y.sum() if y.sum() > 0 else np.nan,
                     "min_score": float(s_sorted[idx].min()) if len(idx) else np.nan,
                     "mean_score": float(s_sorted[idx].mean()) if len(idx) else np.nan})
    return pd.DataFrame(rows)


def reliability_table(y_true, probs, n_bins: int = 10) -> pd.DataFrame:
    """Equal-width probability bins: mean predicted vs observed positive rate (same binning as ECE)."""
    y = np.asarray(y_true, dtype=float)
    p = np.asarray(probs, dtype=float)
    edges = np.linspace(0.0, 1.0, n_bins + 1)
    idx = np.clip(np.digitize(p, edges[1:-1], right=True), 0, n_bins - 1)
    rows = []
    for b in range(n_bins):
        m = idx == b
        rows.append({"bin": b + 1, "lo": float(edges[b]), "hi": float(edges[b + 1]), "n": int(m.sum()),
                     "mean_predicted": float(p[m].mean()) if m.any() else np.nan,
                     "observed_rate": float(y[m].mean()) if m.any() else np.nan})
    return pd.DataFrame(rows)

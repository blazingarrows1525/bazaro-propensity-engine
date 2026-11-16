"""Evaluation metrics named in the brief (§6): PR-AUC, top-decile lift, calibration (ECE).

Definitions (fixed here so every report is reproducible):
  * pr_auc            — sklearn average_precision_score (area under the PR curve).
  * top_decile_lift   — positive rate among the top-scored 10% ÷ positive rate in the whole
                        evaluation population. Ties are broken by a stable sort on score
                        descending, so the metric is deterministic.
  * ece               — expected calibration error with equal-width probability bins:
                        Σ_b (n_b/N) · |mean(y_b) − mean(p_b)|.
"""
from __future__ import annotations

import numpy as np
from sklearn.metrics import average_precision_score, roc_auc_score


def pr_auc(y_true, scores) -> float:
    return float(average_precision_score(y_true, scores))


def top_decile_lift(y_true, scores, top_frac: float = 0.10) -> float:
    y = np.asarray(y_true, dtype=float)
    s = np.asarray(scores, dtype=float)
    n = len(y)
    k = max(1, int(np.ceil(n * top_frac)))
    order = np.argsort(-s, kind="stable")
    top_rate = y[order[:k]].mean()
    base = y.mean()
    return float(top_rate / base) if base > 0 else float("nan")


def expected_calibration_error(y_true, probs, n_bins: int = 10) -> float:
    y = np.asarray(y_true, dtype=float)
    p = np.asarray(probs, dtype=float)
    edges = np.linspace(0.0, 1.0, n_bins + 1)
    idx = np.clip(np.digitize(p, edges[1:-1], right=True), 0, n_bins - 1)
    ece = 0.0
    for b in range(n_bins):
        m = idx == b
        if m.any():
            ece += m.mean() * abs(y[m].mean() - p[m].mean())
    return float(ece)


def evaluate_scores(y_true, scores, n_bins: int = 10) -> dict:
    y = np.asarray(y_true, dtype=int)
    base = float(y.mean())
    ap = pr_auc(y, scores)
    return {
        "n": int(len(y)),
        "positives": int(y.sum()),
        "base_rate": base,
        "pr_auc": ap,
        "pr_auc_over_base_rate": float(ap / base) if base > 0 else float("nan"),
        "roc_auc": float(roc_auc_score(y, scores)) if 0 < base < 1 else float("nan"),
        "top_decile_lift": top_decile_lift(y, scores),
        "ece": expected_calibration_error(y, scores, n_bins=n_bins),
    }

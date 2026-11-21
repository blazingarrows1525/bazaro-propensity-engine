"""Rolling-origin (expanding window) folds on the observation cutoff day.

At origin O the model may learn only from observations whose outcome window has fully closed
before O: cutoff_day + horizon <= O. It is evaluated on the observations scored from O up to
the next origin (the last origin runs to the end of the data). This mimics retraining before
each new campaign wave with only the labels that would really be known by then.
"""
from __future__ import annotations

import pandas as pd


def rolling_origin_folds(df: pd.DataFrame, origins, horizon: int = 30, col: str = "cutoff_day") -> list[dict]:
    origins = list(origins)
    if origins != sorted(set(origins)):
        raise ValueError("origins must be strictly increasing")
    c = df[col]
    folds = []
    for i, o in enumerate(origins):
        nxt = origins[i + 1] if i + 1 < len(origins) else None
        ev = (c >= o) if nxt is None else ((c >= o) & (c < nxt))
        folds.append({"origin": int(o), "next_origin": nxt, "train": (c + horizon <= o).to_numpy(),
                      "eval": ev.to_numpy()})
    return folds

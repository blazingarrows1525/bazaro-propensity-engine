"""Chronological train / validation / test split on the observation cutoff day.

The label table's cutoff days are campaign start days (19 distinct, 224..659). Splitting on
them means: train on earlier campaigns, calibrate on the next ones, test on the latest —
an out-of-time test as the brief requires. Default boundaries (chosen from the observation
timeline, see docs/models/BASELINE_MODELS.md):

    train : cutoff_day <= 477   (campaigns up to day 477 — ~30% of observations)
    valid : 477 < cutoff_day <= 575   (the day-504 TypeA wave + small TypeB/C — ~34%)
    test  : cutoff_day  > 575   (the day-587 TypeA wave + later TypeB — ~36%)

Purging (P0-04, 2026-11-22). A Target A label covers [cutoff, cutoff + horizon). A row may train
only if its window has closed before the first validation scoring day, and may validate/calibrate
only if its window has closed before the first test scoring day:
    train kept : cutoff + horizon <= first valid cutoff
    valid kept : cutoff + horizon <= first test cutoff
Purged rows are dropped from that fold, never moved to another. On the real data this removes the
510 day-477 training rows and the 202 day-575 validation rows (see purge_report).
"""
from __future__ import annotations

import pandas as pd

SPLIT = {"train_end": 477, "valid_end": 575}
HORIZON = 30          # Target A outcome window length, days ([cutoff, cutoff + 30))


def _raw_folds(c, train_end, valid_end):
    return c <= train_end, (c > train_end) & (c <= valid_end), c > valid_end


def _purge_masks(df, train_end, valid_end, horizon, col):
    c = df[col]
    tr, va, te = _raw_folds(c, train_end, valid_end)
    valid_start = c[va].min() if va.any() else c[te].min()
    test_start = c[te].min() if te.any() else None
    keep_tr = tr & (c + horizon <= valid_start) if pd.notna(valid_start) else tr
    keep_va = va & (c + horizon <= test_start) if test_start is not None else va
    return (tr, keep_tr), (va, keep_va), (te, te)


def time_split(df: pd.DataFrame, train_end: int = SPLIT["train_end"], valid_end: int = SPLIT["valid_end"],
               col: str = "cutoff_day", horizon: int = HORIZON, purge: bool = True):
    """Chronological split. With `purge` (the default) rows whose outcome window is still open at the
    next fold's first scoring day are dropped. `purge=False` exists only to reproduce v1 for comparison."""
    (tr, ktr), (va, kva), (te, kte) = _purge_masks(df, train_end, valid_end, horizon, col)
    if not purge:
        return df[tr], df[va], df[te]
    return df[ktr], df[kva], df[kte]


def purge_report(df: pd.DataFrame, train_end: int = SPLIT["train_end"], valid_end: int = SPLIT["valid_end"],
                 col: str = "cutoff_day", horizon: int = HORIZON, y_col: str = "label") -> dict:
    """Original, purged and retained rows per fold, with positives and outcome-window ranges."""
    out = {}
    for name, (orig, keep) in zip(("train", "valid", "test"),
                                  _purge_masks(df, train_end, valid_end, horizon, col)):
        kept = df[keep]
        out[name] = {
            "original_rows": int(orig.sum()), "purged_rows": int((orig & ~keep).sum()),
            "retained_rows": int(keep.sum()),
            "purged_positives": int(df.loc[orig & ~keep, y_col].sum()) if y_col in df else None,
            "purged_cutoffs": sorted(int(x) for x in df.loc[orig & ~keep, col].unique()),
            "min_cutoff": int(kept[col].min()) if len(kept) else None,
            "max_cutoff": int(kept[col].max()) if len(kept) else None,
            "max_outcome_end_exclusive": int(kept[col].max() + horizon) if len(kept) else None,
        }
    return out


def describe_split(train: pd.DataFrame, valid: pd.DataFrame, test: pd.DataFrame, y_col: str = "label",
                   col: str = "cutoff_day", horizon: int = HORIZON) -> dict:
    def d(part):
        return {"n": int(len(part)), "positives": int(part[y_col].sum()),
                "base_rate": float(part[y_col].mean()) if len(part) else None,
                "min_cutoff": int(part[col].min()), "max_cutoff": int(part[col].max()),
                "outcome_days": [int(part[col].min()), int(part[col].max() + horizon - 1)],
                "n_campaigns": int(part["campaign_id"].nunique()) if "campaign_id" in part else None}
    return {"train": d(train), "valid": d(valid), "test": d(test), "boundaries": SPLIT,
            "purged": True, "horizon_days": horizon}


# ---------------------------------------------------------------- Target B (SYNTHETIC labels)
# Scoring days are monthly from day 120 to 596. Each label looks 90 days ahead, so a gap is
# left between folds: a training label's window [s, s+90) must close before the first
# validation scoring day, and likewise before the test fold. Rows inside a gap are dropped.
#   train: s <= 316           (windows close by day 406)
#   valid: 406 <= s <= 456    (scoring days 428, 456; windows close by day 546)
#   test : s >= 546           (scoring days 568, 596)
TARGET_B_SPLIT = {"train_end": 316, "valid_start": 406, "valid_end": 456, "test_start": 546}


def embargo_split(df: pd.DataFrame, train_end: int, valid_start: int, valid_end: int, test_start: int,
                  col: str = "cutoff_day"):
    c = df[col]
    return df[c <= train_end], df[(c >= valid_start) & (c <= valid_end)], df[c >= test_start]

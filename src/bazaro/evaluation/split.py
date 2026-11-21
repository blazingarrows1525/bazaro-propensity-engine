"""Chronological train / validation / test split on the observation cutoff day.

The label table's cutoff days are campaign start days (19 distinct, 224..659). Splitting on
them means: train on earlier campaigns, calibrate on the next ones, test on the latest —
an out-of-time test as the brief requires. Default boundaries (chosen from the observation
timeline, see docs/models/BASELINE_MODELS.md):

    train : cutoff_day <= 477   (campaigns up to day 477 — ~30% of observations)
    valid : 477 < cutoff_day <= 575   (the day-504 TypeA wave + small TypeB/C — ~34%)
    test  : cutoff_day  > 575   (the day-587 TypeA wave + later TypeB — ~36%)
"""
from __future__ import annotations

import pandas as pd

SPLIT = {"train_end": 477, "valid_end": 575}


def time_split(df: pd.DataFrame, train_end: int = SPLIT["train_end"], valid_end: int = SPLIT["valid_end"],
               col: str = "cutoff_day"):
    c = df[col]
    train = df[c <= train_end]
    valid = df[(c > train_end) & (c <= valid_end)]
    test = df[c > valid_end]
    return train, valid, test


def describe_split(train: pd.DataFrame, valid: pd.DataFrame, test: pd.DataFrame, y_col: str = "label",
                   col: str = "cutoff_day") -> dict:
    def d(part):
        return {"n": int(len(part)), "positives": int(part[y_col].sum()),
                "base_rate": float(part[y_col].mean()) if len(part) else None,
                "min_cutoff": int(part[col].min()), "max_cutoff": int(part[col].max()),
                "n_campaigns": int(part["campaign_id"].nunique()) if "campaign_id" in part else None}
    return {"train": d(train), "valid": d(valid), "test": d(test), "boundaries": SPLIT}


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

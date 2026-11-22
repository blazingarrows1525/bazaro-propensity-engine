"""Purged chronological split for Target A (P0-04).

A Target A label covers [cutoff, cutoff + 30). A row may only train (or calibrate) if its whole
outcome window has closed before the next fold's first scoring day.
"""
import os
import sys

import pandas as pd
import pytest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "..", "src"))
from bazaro.evaluation.split import purge_report, time_split  # noqa: E402

REAL = "data/processed/target_a_labels.parquet"


def _frame(cutoffs):
    return pd.DataFrame({"observation_id": range(len(cutoffs)), "cutoff_day": cutoffs,
                         "label": [1, 0] * (len(cutoffs) // 2) + [0] * (len(cutoffs) % 2)})


def test_rows_whose_window_is_still_open_are_purged():
    # 477 + 30 = 507 > 504 (first valid day): purged from train
    # 575 + 30 = 605 > 587 (first test day):  purged from valid
    df = _frame([400, 477, 504, 575, 587])
    tr, va, te = time_split(df, train_end=477, valid_end=575, horizon=30)
    assert tr["cutoff_day"].tolist() == [400]
    assert va["cutoff_day"].tolist() == [504]
    assert te["cutoff_day"].tolist() == [587]


def test_window_closing_exactly_at_the_next_fold_is_kept():
    # 474 + 30 = 504: the last outcome day is 503, before the first valid day 504
    tr, va, _ = time_split(_frame([474, 504, 600]), train_end=477, valid_end=575, horizon=30)
    assert tr["cutoff_day"].tolist() == [474]


def test_purge_report_counts_every_row():
    df = _frame([400, 477, 477, 504, 575, 587])
    rep = purge_report(df, train_end=477, valid_end=575, horizon=30)
    assert rep["train"]["original_rows"] == 3 and rep["train"]["purged_rows"] == 2 and rep["train"]["retained_rows"] == 1
    assert rep["valid"]["purged_rows"] == 1 and rep["valid"]["retained_rows"] == 1
    assert rep["test"]["purged_rows"] == 0 and rep["test"]["retained_rows"] == 1
    assert rep["train"]["max_outcome_end_exclusive"] <= rep["valid"]["min_cutoff"]


def test_purge_can_be_switched_off_for_comparison_only():
    tr, _, _ = time_split(_frame([400, 477, 504, 587]), train_end=477, valid_end=575, purge=False)
    assert tr["cutoff_day"].tolist() == [400, 477]


@pytest.fixture(scope="module")
def real():
    if not os.path.exists(REAL):
        pytest.skip("real labels not built")
    return pd.read_parquet(REAL).rename(columns={"feature_cutoff_day": "cutoff_day"})


def test_real_folds_are_mature(real):
    tr, va, te = time_split(real)
    assert (tr["cutoff_day"] + 30).max() <= va["cutoff_day"].min()
    assert (va["cutoff_day"] + 30).max() <= te["cutoff_day"].min()
    assert (te["cutoff_day"] + 29).max() <= 711          # every test window fully observed

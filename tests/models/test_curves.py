"""Tests for the evaluation tables behind the Day 14 figures (decile lift, reliability)."""
import os, sys
import numpy as np
import pytest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "..", "src"))
from bazaro.evaluation.curves import decile_table, reliability_table  # noqa: E402


def test_decile_table_has_ten_rows_cumulative_lift_and_top_row_matches_top_decile_lift():
    from bazaro.evaluation.metrics import top_decile_lift
    y = np.zeros(100, int); y[:10] = 1; y[50:55] = 1          # 15 positives
    s = np.linspace(1, 0, 100)                                 # perfect order for first 10
    t = decile_table(y, s)
    assert len(t) == 10
    assert list(t["decile"]) == list(range(1, 11))
    assert t.loc[0, "positive_rate"] == pytest.approx(1.0)
    assert t.loc[0, "lift"] == pytest.approx(top_decile_lift(y, s))
    assert t["n"].sum() == 100 and t["positives"].sum() == 15
    assert t.loc[9, "cum_capture"] == pytest.approx(1.0)       # all positives captured by decile 10
    assert t.loc[0, "cum_capture"] == pytest.approx(10 / 15)


def test_reliability_table_bins_predictions_and_reports_observed_rate():
    y = np.array([1, 0, 0, 0, 0] + [1, 1, 1, 1, 0]); p = np.array([0.2] * 5 + [0.8] * 5)
    r = reliability_table(y, p, n_bins=10)
    nonempty = r[r["n"] > 0].reset_index(drop=True)
    assert len(nonempty) == 2
    assert nonempty.loc[0, "mean_predicted"] == pytest.approx(0.2)
    assert nonempty.loc[0, "observed_rate"] == pytest.approx(0.2)
    assert nonempty.loc[1, "observed_rate"] == pytest.approx(0.8)
    assert r["n"].sum() == 10

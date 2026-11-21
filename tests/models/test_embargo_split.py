import os
import sys

import pandas as pd

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "..", "src"))
from bazaro.evaluation.split import TARGET_B_SPLIT, embargo_split  # noqa: E402
from bazaro.labels.target_b import HORIZON_DAYS, scoring_days  # noqa: E402


def test_embargo_split_keeps_outcome_windows_apart():
    df = pd.DataFrame({"cutoff_day": scoring_days()})
    tr, va, te = embargo_split(df, **TARGET_B_SPLIT)
    assert len(tr) and len(va) and len(te)
    # every train outcome window closes before the first validation scoring day, and so on
    assert tr["cutoff_day"].max() + HORIZON_DAYS <= va["cutoff_day"].min()
    assert va["cutoff_day"].max() + HORIZON_DAYS <= te["cutoff_day"].min()


def test_embargo_split_drops_the_gap_rows():
    df = pd.DataFrame({"cutoff_day": [100, 200, 300, 400, 500]})
    tr, va, te = embargo_split(df, train_end=100, valid_start=300, valid_end=300, test_start=500)
    assert tr["cutoff_day"].tolist() == [100]
    assert va["cutoff_day"].tolist() == [300]
    assert te["cutoff_day"].tolist() == [500]

import os
import sys

import pandas as pd
import pytest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "..", "src"))
from bazaro.evaluation.rolling import rolling_origin_folds  # noqa: E402


def test_training_windows_close_before_each_origin():
    df = pd.DataFrame({"cutoff_day": [224, 323, 372, 400, 412, 463, 477, 504, 575, 587, 659]})
    folds = rolling_origin_folds(df, origins=[412, 504, 587], horizon=30)
    assert [f["origin"] for f in folds] == [412, 504, 587]
    for f in folds:
        tr = df.loc[f["train"], "cutoff_day"]
        ev = df.loc[f["eval"], "cutoff_day"]
        assert (tr + 30 <= f["origin"]).all()          # every training label fully observed
        assert (ev >= f["origin"]).all()
    assert df.loc[folds[0]["train"], "cutoff_day"].tolist() == [224, 323, 372]   # 400 + 30 > 412
    assert df.loc[folds[0]["eval"], "cutoff_day"].tolist() == [412, 463, 477]    # up to the next origin
    assert df.loc[folds[2]["eval"], "cutoff_day"].tolist() == [587, 659]         # last origin runs to the end


def test_origins_must_increase():
    with pytest.raises(ValueError):
        rolling_origin_folds(pd.DataFrame({"cutoff_day": [1]}), origins=[504, 412])

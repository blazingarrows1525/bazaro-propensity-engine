"""Dashboard tests: data helpers on fixtures, then every page rendered headless with Streamlit's AppTest.

The dashboard reads only committed, aggregate reports (no licensed rows), so the page tests run on
the real reports when they exist.
"""
import os
import sys
from pathlib import Path

import pandas as pd
import pytest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "..", "src"))
from bazaro.dashboard.data import (PAGES, budget_plan, load_reports, rolling_frame,  # noqa: E402
                                   sample_rows, segment_frame)

ROOT = Path(__file__).resolve().parents[2]
APP = str(ROOT / "src/bazaro/dashboard/app.py")

DECILES = pd.DataFrame({"decile": range(1, 11), "n": [100] * 10,
                        "positives": [40, 20, 10, 10, 5, 5, 4, 3, 2, 1],
                        "cum_capture": [0.4, 0.6, 0.7, 0.8, 0.85, 0.9, 0.94, 0.97, 0.99, 1.0]})


# ---------------------------------------------------------------- budget planner
def test_budget_at_one_decile_matches_the_decile_table():
    p = budget_plan(DECILES, 0.10)
    assert p["share_of_conversions"] == pytest.approx(0.40)
    assert p["hit_rate"] == pytest.approx(0.40)          # 40 positives in 100 households
    assert p["lift_vs_random"] == pytest.approx(4.0)     # base rate 0.10


def test_budget_interpolates_inside_a_decile():
    p = budget_plan(DECILES, 0.15)                       # all of decile 1, half of decile 2
    assert p["households"] == 150
    assert p["expected_conversions"] == pytest.approx(50)
    assert p["share_of_conversions"] == pytest.approx(0.5)


def test_full_budget_reaches_everyone_at_the_base_rate():
    p = budget_plan(DECILES, 1.0)
    assert p["share_of_conversions"] == pytest.approx(1.0)
    assert p["lift_vs_random"] == pytest.approx(1.0)


def test_budget_rejects_shares_outside_0_1():
    with pytest.raises(ValueError):
        budget_plan(DECILES, 0.0)
    with pytest.raises(ValueError):
        budget_plan(DECILES, 1.5)


# ---------------------------------------------------------------- report loading
def test_missing_reports_load_as_none(tmp_path):
    r = load_reports(tmp_path)
    assert all(v is None for v in r.values())


def test_a_folder_where_the_sample_should_be_loads_as_no_sample(tmp_path):
    # Docker Desktop turns a missing bind-mount source into an empty folder (create_host_path: false
    # does not stop it), so a folder at the sample's path must read as "no sample", not crash the page.
    (tmp_path / "features" / "target_a_features_sample.csv").mkdir(parents=True)
    assert sample_rows(tmp_path) is None


ROLLING = {"origins": [
    {"origin": 412, "train_rows": 10, "eval_rows": 20, "eval_type_share": {"TypeA": 0.9},
     "models": {"LightGBM": {"overall": {"pr_auc_over_base_rate": 6.0, "top_decile_lift": 5.0, "ece": 0.02,
                                         "base_rate": 0.09, "mean_predicted": 0.1, "pr_auc": 0.5, "n": 20},
                             "wave day 412 (TypeA)": {"n": 18, "base_rate": 0.09, "pr_auc": 0.5,
                                                      "top_decile_lift": 5.0, "ece": 0.02},
                             "wave day 435 (TypeB)": {"n": 2, "positives": 0, "too_few": True}},
                "logistic": {"overall": {"pr_auc_over_base_rate": 5.0, "top_decile_lift": 4.0, "ece": 0.05,
                                         "base_rate": 0.09, "mean_predicted": 0.12, "pr_auc": 0.45, "n": 20},
                             "wave day 412 (TypeA)": {"n": 18, "base_rate": 0.09, "pr_auc": 0.45,
                                                      "top_decile_lift": 4.0, "ece": 0.05},
                             "wave day 435 (TypeB)": {"n": 2, "positives": 0, "too_few": True}}}}]}


def test_rolling_frame_has_one_row_per_origin_and_model():
    f = rolling_frame(ROLLING)
    assert len(f) == 2
    assert set(f["model"]) == {"LightGBM", "logistic"}
    assert {"origin", "pr_auc_over_base_rate", "top_decile_lift", "ece"} <= set(f.columns)


def test_segment_frame_skips_unscored_segments():
    f = segment_frame(ROLLING)
    assert set(f["segment"]) == {"wave day 412 (TypeA)"}
    assert len(f) == 2


# ---------------------------------------------------------------- pages (headless)
REPORTS_BUILT = (ROOT / "reports/evaluation/model_evaluation.json").exists()


def _app(page):
    from streamlit.testing.v1 import AppTest
    os.environ["BAZARO_API_URL"] = "http://127.0.0.1:9"      # nothing listens: the score page must cope
    at = AppTest.from_file(APP, default_timeout=60)
    at.run()
    at.sidebar.radio[0].set_value(page).run()
    return at


@pytest.mark.skipif(not REPORTS_BUILT, reason="evaluation reports not built")
@pytest.mark.parametrize("page", PAGES)
def test_every_page_renders_without_errors(page):
    at = _app(page)
    assert not at.exception, [e.value for e in at.exception]


@pytest.mark.skipif(not REPORTS_BUILT, reason="evaluation reports not built")
def test_target_b_page_is_labelled_synthetic():
    at = _app(next(p for p in PAGES if "Target B" in p))
    text = " ".join(str(m.value) for m in list(at.markdown) + list(at.warning) + list(at.error) + list(at.info))
    assert "SYNTHETIC" in text


@pytest.mark.skipif(not REPORTS_BUILT, reason="evaluation reports not built")
def test_score_page_reports_an_unreachable_api_instead_of_crashing():
    at = _app(next(p for p in PAGES if "Score" in p))
    assert not at.exception
    assert any("API" in str(e.value) for e in list(at.error) + list(at.warning))

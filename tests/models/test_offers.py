"""One decile table per offered category (the campaign planner's "top N for each offer")."""
import json
import os
import sys
from pathlib import Path

import numpy as np
import pytest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "..", "src"))
from bazaro.evaluation.offers import MIN_HOUSEHOLDS, MIN_PURCHASES, offers_by_category  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]


def fold(sizes, seed=3):
    """Offers of several categories: (rows, purchases). The score puts every buyer first."""
    rng = np.random.default_rng(seed)
    cat, who, y, p = [], [], [], []
    for name, (n, k) in sizes.items():
        bought = np.r_[np.ones(k), np.zeros(n - k)]
        order = rng.permutation(n)
        cat += [name] * n
        who += list(range(n))
        y += list(bought[order])
        p += list((bought * 0.5 + 0.1 + rng.random(n) * 0.1)[order])
    return cat, who, np.array(y), np.array(p)


def test_ranks_inside_one_category():
    r = offers_by_category(*fold({"MILK": (1000, 500), "TEA": (1000, 100)}))
    milk, tea = (next(c for c in r["categories"] if c["key"] == k) for k in ("MILK", "TEA"))
    assert [d["n"] for d in milk["deciles"]] == [100] * 10
    assert [d["positives"] for d in milk["deciles"]] == [100] * 5 + [0] * 5   # not diluted by the other category
    assert [d["positives"] for d in tea["deciles"]] == [100] + [0] * 9
    assert milk["top_decile_lift"] == pytest.approx(2) and tea["top_decile_lift"] == pytest.approx(10)
    assert (milk["offers"], milk["purchases"], milk["base_rate"], milk["households"]) == (1000, 500, 0.5, 1000)


def test_a_category_with_too_few_purchases_is_left_out_and_counted():
    r = offers_by_category(*fold({"MILK": (1000, 500), "SOAP": (900, MIN_PURCHASES - 1)}))
    assert [c["key"] for c in r["categories"]] == ["MILK"]
    assert r["left_out"] == {"categories": 1, "offers": 900, "purchases": MIN_PURCHASES - 1}


def test_no_step_describes_fewer_households_than_the_privacy_rule_allows():
    cat, who, y, p = fold({"MILK": (1000, 500)})
    r = offers_by_category(cat, [i % (MIN_HOUSEHOLDS - 1) for i in who], y, p)
    assert r["categories"] == [] and r["left_out"]["offers"] == 1000


def test_fuel_and_gift_cards_are_not_an_offer():
    r = offers_by_category(*fold({"MILK": (1000, 500), "COUPON/MISC ITEMS": (1000, 500)}))
    assert [c["key"] for c in r["categories"]] == ["MILK"] and r["left_out"]["categories"] == 1


def test_the_committed_report_covers_the_published_test_fold():
    path = ROOT / "reports/evaluation/offers_by_category.json"
    r = json.loads(path.read_text(encoding="utf-8"))
    m = json.loads((ROOT / "reports/evaluation/model_evaluation.json").read_text(encoding="utf-8"))["test_metrics"]
    kept = r["categories"]
    assert sum(c["offers"] for c in kept) + r["left_out"]["offers"] == m["n"]
    assert sum(c["purchases"] for c in kept) + r["left_out"]["purchases"] == m["positives"]
    for c in kept:
        assert c["purchases"] >= MIN_PURCHASES and len(c["deciles"]) == 10
        assert sum(d["n"] for d in c["deciles"]) == c["offers"] and sum(d["positives"] for d in c["deciles"]) == c["purchases"]
        assert min(d["n"] for d in c["deciles"]) >= MIN_HOUSEHOLDS

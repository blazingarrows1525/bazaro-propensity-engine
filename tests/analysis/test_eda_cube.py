"""The aggregate cube behind the website's interactive EDA (src/bazaro/eda_cube.py).

1. Dates and weekdays are inferred from the holidays, never read from the data.
2. A cell that rests on fewer than MIN_HOUSEHOLDS households is withheld.
3. The month-day index compares like with like: it must not pick up the weekday effect.
4. The committed cube agrees with the numbers already published in EDA_FINDINGS.md.
"""
import json
import sys
from pathlib import Path

import numpy as np
import pandas as pd
import pytest

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "src"))
from bazaro import eda_cube as ec  # noqa: E402

CUBE = ROOT / "reports/eda/eda_dashboard.json"


# ---------------------------------------------------------------- the inferred calendar
def test_the_holidays_fix_the_weekday_and_the_date():
    assert ec.month_and_day(278) == (12, 25) and ec.month_and_day(643) == (12, 25)
    assert ec.month_and_day(247) == (11, 24) and ec.month_and_day(611) == (11, 23)
    assert ec.weekday(247) == "Thu" and ec.weekday(611) == "Thu"     # Thanksgiving is a Thursday
    assert ec.month_and_day(1) == (3, 23) and ec.weekday(1) == "Wed"


def _lines(rows):
    """rows of (household, basket, day, hour, department, sales, own_brand)"""
    return pd.DataFrame(rows, columns=["household", "basket", "day", "hour", "department", "sales", "own_brand"]).assign(
        week=lambda d: (d["day"] - 1) // 7 + 1)


# ---------------------------------------------------------------- small groups are withheld
@pytest.mark.parametrize("households, shown", [(ec.MIN_HOUSEHOLDS - 1, False), (ec.MIN_HOUSEHOLDS, True)])
def test_a_week_with_too_few_households_is_withheld(households, shown):
    tx = _lines([(h, h, 1, 10, "GROCERY", 5.0, False) for h in range(households)])
    row = ec.weekly(tx, ["GROCERY"])["by_department"]["GROCERY"]
    assert (row["sales"][0] is not None) is shown
    assert (row["households"][0] is not None) is shown
    assert (row["own_brand_share"][0] is not None) is shown


def test_an_hour_with_too_few_households_is_withheld():
    day = 18 * 7 + 1   # inside the steady weeks
    busy = [(h, h, day, 17, "GROCERY", 10.0, False) for h in range(ec.MIN_HOUSEHOLDS)]
    quiet = [(1, 999, day, 3, "GROCERY", 10.0, False)]
    grid = ec.clock(_lines(busy + quiet), ["GROCERY"])["by_department"]["GROCERY"]
    row = ec.WEEK.index(ec.weekday(day))
    assert grid["sales"][row][17] == 100 and grid["sales"][row][3] is None


def test_a_day_with_almost_no_baskets_is_withheld_but_counted():
    tx = _lines([(h, h, 2, 10, "GROCERY", 5.0, False) for h in range(ec.MIN_HOUSEHOLDS)] + [(1, 500, 3, 10, "GROCERY", 3.0, False)])
    cal = ec.calendar(tx, last_day=7)
    flat = [v for week in cal["sales"] for v in week]
    assert flat[ec.CALENDAR_OFFSET + 1] == 50 and flat[ec.CALENDAR_OFFSET + 2] is None
    assert cal["withheld_days"] == [3]


def test_the_long_tail_of_a_histogram_is_one_bin():
    values = np.r_[np.repeat(np.arange(0, 100, 10), 50), [5000.0]]
    h = ec.histogram(pd.Series(values), width=10, top=80)
    assert h["edges"][-1] == 80 and sum(h["counts"]) == len(values)
    assert min(c for c in h["counts"] if c is not None) >= ec.MIN_HOUSEHOLDS


# ---------------------------------------------------------------- month-day index
def test_the_month_day_index_ignores_the_weekday_pattern():
    days = np.arange(1, 1400)
    daily = pd.Series(np.where([ec.weekday(d) in ("Sat", "Sun") for d in days], 200.0, 100.0), index=days)
    index = ec.month_days(daily)["index"]
    assert len(index) == 31 and all(abs(v - 100) < 1e-6 for v in index)


def test_the_month_day_index_finds_a_month_start_peak():
    days = np.arange(1, 1400)
    daily = pd.Series([120.0 if ec.month_and_day(d)[1] <= 5 else 100.0 for d in days], index=days)
    out = ec.month_days(daily)
    assert out["first_five"] > 112 and out["rest"] < 100


# ---------------------------------------------------------------- customer groups
def _shoppers(plan):
    """plan: (households, trips each, dollars a trip)"""
    rows, basket, who = [], 0, 0
    for households, trips, dollars in plan:
        for _ in range(households):
            who += 1
            for t in range(trips):
                basket += 1
                rows.append((who, basket, 1 + t, 10, "GROCERY", dollars, False))
    return _lines(rows)


def test_customer_groups_are_five_equal_fifths_each_way_and_hold_everybody():
    tx = _shoppers([(50, 2, 10.0), (50, 4, 20.0), (50, 8, 30.0), (50, 16, 40.0), (50, 32, 50.0)])
    g = ec.groups(tx, exposed=set(range(1, 51)), redeemed=set())
    assert g["trips"] == [2, 4, 8, 16, 32] and g["basket"] == [10, 20, 30, 40, 50]
    assert [g["households"][k][k] for k in range(5)] == [50] * 5            # who comes often also spends more per trip here
    assert abs(sum(g["by_trips"]) - 1) < 1e-3 and abs(sum(g["by_basket"]) - 1) < 1e-3
    assert sum(s["households"] for s in g["segments"]) == 250
    assert abs(sum(s["sales_share"] for s in g["segments"]) - 1) < 1e-3
    assert {s["key"]: s["exposed_share"] for s in g["segments"]}["often_big"] == 0


def test_a_customer_group_with_too_few_households_is_withheld():
    tx = _shoppers([(50, 2, 10.0), (50, 4, 20.0), (50, 8, 30.0), (50, 16, 40.0), (50, 32, 50.0), (1, 32, 9.0)])
    g = ec.groups(tx, set(), set())
    small = [(r, c) for r in range(5) for c in range(5) if g["households"][r][c] is None]
    assert small and all(g[k][r][c] is None for r, c in small for k in ("sales_share", "own_brand_share", "exposed_share", "redeemed_share"))
    assert min(v for row in g["households"] for v in row if v is not None) >= ec.MIN_HOUSEHOLDS


# ---------------------------------------------------------------- what shares a basket
def _trips(contents):
    """contents: (number of trips, household count, [(department, category), ...])"""
    rows, basket = [], 0
    for n, people, things in contents:
        for t in range(n):
            basket += 1
            rows += [(basket % people, basket, 1, 10, d, 1.0, False, c) for d, c in things]
    return pd.DataFrame(rows, columns=["household", "basket", "day", "hour", "department", "sales", "own_brand", "category"]).assign(week=1)


def test_lift_compares_with_chance():
    # half of all trips have milk; of those with bread, all have it: twice as many as chance would give
    milk, bread, beef = ("GROCERY", "FLUID MILK PRODUCTS"), ("PASTRY", "BREAD"), ("MEAT", "BEEF")
    tx = _trips([(1000, 40, [milk, bread]), (1000, 40, [beef])])
    t = ec.together(tx, ["GROCERY", "PASTRY", "MEAT"])
    assert t["share"][1][0] == 1 and t["lift"][1][0] == 2 and t["lift"][0][1] == 2
    assert t["share"][0][0] is None and t["lift"][0][2] is None            # itself; and never together
    assert ec.pairs(tx, ["PASTRY"])["PASTRY"] == [{"a": "Fresh bread", "b": "Milk", "baskets": 1000, "share": 1.0, "usual": 0.5, "lift": 2.0}]


@pytest.mark.parametrize("trips, people, shown", [(ec.MIN_BASKETS_TOGETHER - 1, 40, False), (ec.MIN_BASKETS_TOGETHER, 40, True), (ec.MIN_BASKETS_TOGETHER, ec.MIN_HOUSEHOLDS - 1, False)])
def test_a_pair_from_too_few_trips_or_households_is_left_out(trips, people, shown):
    tx = _trips([(trips, people, [("GROCERY", "FLUID MILK PRODUCTS"), ("MEAT", "BEEF")]), (900, 40, [("GROCERY", "EGGS")])])
    assert bool(ec.pairs(tx, ["MEAT"])["MEAT"]) is shown


# ---------------------------------------------------------------- one department
def test_a_department_without_enough_offers_or_coupons_says_so():
    train = pd.DataFrame({"customer_id": range(50), "target_commodity": "BEEF", "label": 1, "cc_recency_days": 5.0, "cc_premium_recency_days": 5.0, "comm_premium_spend_share_365": 0.6})
    assert ec.signals_by_department(train, {"BEEF": "MEAT"}, ["MEAT", "DELI"]) == {"MEAT": None, "DELI": None}
    enough = ec.signals_by_department(pd.concat([train] * 6), {"BEEF": "MEAT"}, ["MEAT"])["MEAT"]
    assert enough["training"]["rows"] == 300 and enough["history"][-1] == {"rate": 1.0, "n": 300} and enough["history"][0] == {"rate": None, "n": 0}
    assert enough["habit"]["rate"][3][3] == 1.0 and enough["habit"]["rate"][0][0] is None
    used = pd.DataFrame({"household": range(9), "day": 10, "start": 1, "department": "DELI"})
    assert ec.redemption(used) is None and ec.redeemers(used, ["DELI", "MEAT"]) == {"ALL": None, "DELI": None, "MEAT": 0}


# ---------------------------------------------------------------- the scorecard
def _receipts(rows):
    """rows of (household, basket, day, sales, own_brand, store discount, coupon, coupon match): discounts are negative, as in the source"""
    return pd.DataFrame(rows, columns=["household", "basket", "day", "sales", "own_brand", "store_discount", "coupon_discount", "match_discount"]).assign(
        week=lambda d: (d["day"] + 1) // 7 + 1)


def test_the_scorecard_on_receipts_counted_by_hand():
    first, last = ec.STEADY_DAYS
    k = ec.scorecard(_receipts([
        (1, 1, first, 60.0, True, -20.0, 0.0, 0.0), (1, 2, first + 4, 20.0, False, 0.0, -5.0, -5.0), (1, 3, 711, 10.0, False, 0.0, 0.0, 0.0),
        (2, 4, first, 10.0, False, 0.0, 0.0, 0.0), (2, 5, first, 10.0, False, 0.0, 0.0, 0.0)]))
    assert k["shelf_value"] == 135 and k["discount"] == 30 and k["net"] == 105 and k["discount_rate"] == round(30 / 135, 4)
    weeks = (last - first + 1) / 7
    assert weeks == 84 and k["sales_per_week"] == round(100 / weeks) and k["trips_per_week"] == round(4 / 2 / weeks, 2)
    assert (k["households"], k["active"], k["own_brand_households"]) == (2, 1, 1)     # household 2 was not seen in the last 30 days
    assert k["days_between"] == round(float(np.median([4, 711 - first - 4])))         # two baskets on one day are no gap


def test_growth_compares_a_day_with_the_same_weekday_a_year_before():
    a, b = ec.YEAR_ON_YEAR
    day = lambda d, s: (1, d, d, s, False, 0.0, 0.0, 0.0)
    k = ec.scorecard(_receipts([day(a, 110.0), day(a - 364, 100.0), day(a - 1, 999.0), day(b - 363, 999.0)]))
    assert k["growth"] == 0.1 and ec.weekday(a) == ec.weekday(a - 364)
    assert k["sales_year"] == 110 + 999 + 999                                        # the last 365 days


def test_coupon_response_is_per_mailing_and_small_counts_are_withheld():
    big, small = range(1, 101), range(101, 201)
    mailed = pd.DataFrame([(h, c, "TypeA") for h in (*big, *small) for c in (1, 2)] + [(h, 3, "TypeC") for h in range(1, 41)], columns=["household", "campaign", "type"])
    used = pd.DataFrame({"household": [*range(1, 31), 1, *range(101, 105), 5], "campaign": [1] * 30 + [1] + [2] * 4 + [3]})
    c = ec.coupons(mailed, used, before=pd.Series({h: 100.0 if h in big else 1.0 for h in range(1, 201)}))
    assert (c["mailings"], c["used"], c["reached"], c["users"]) == (440, 35, 200, 34)   # a second coupon in one mailing counts once
    a, t = c["types"]
    assert (a["type"], a["campaigns"], a["mailings"], a["used"]) == ("TypeA", 2, 400, 34)
    # four households of the smaller half: too few. The bigger half goes with them, or 34 - 30 would give them away
    assert a["bigger"] == {"mailings": 200, "used": None} and a["smaller"] == {"mailings": 200, "used": None}
    assert t["used"] is None and t["mailings"] == 40


# ---------------------------------------------------------------- the committed cube
@pytest.fixture(scope="module")
def cube():
    return json.loads(CUBE.read_text(encoding="utf-8"))


def test_the_cube_repeats_the_published_numbers(cube):
    """Every number here is written in docs/analysis/EDA_FINDINGS.md; the dashboard must not contradict it."""
    def close(value, published, digits=2):
        assert round(value, digits) == published

    d, t = cube["distributions"], cube["totals"]
    assert (d["household_spend"]["median"], d["household_spend"]["mean"]) == (2157.75, 3222.99)
    assert (d["household_baskets"]["median"], d["basket_value"]["median"], d["basket_lines"]["median"]) == (79, 17.07, 5)
    assert (t["lines"], t["households"], t["departments"]) == (2_595_732, 2500, 44)
    close(t["own_brand_share"], 0.278, 3)
    close(t["weekend_share"], 0.344, 3)
    close(cube["exposure"]["exposed"]["own_brand_share"], 0.279, 3)
    close(cube["exposure"]["never"]["own_brand_share"], 0.269, 3)
    assert [round(cube["exposure"][k]["spend"]["median"]) for k in ("exposed", "never")] == [778, 178]
    assert cube["redemption"]["median_days"] == 17
    assert [round(cube["concentration"][top], 2) for top in (10, 20, 50)] == [0.34, 0.53, 0.84]
    active = cube["weekly"]["by_department"]["ALL"]
    assert (active["households"][0], active["households"][16]) == (88, 1371)
    assert [round(active["sales"][w] / active["households"][w]) for w in (0, 16)] == [59, 58]
    assert cube["training"]["rows"] == 122_209
    close(cube["training"]["base_rate"], 0.091, 3)
    assert [round(cube["history"][i]["rate"], 2) for i in (0, -1)] == [0.01, 0.57]
    rates = {c["name"]: c["rate"] for c in cube["categories"]}
    assert len(rates) == 92 and round(float(np.median(list(rates.values()))), 2) == 0.05
    assert [round(rates[n], 2) for n in ("Milk", "Cheese", "Bread")] == [0.73, 0.54, 0.51]
    grid = cube["habit_grid"]
    assert (round(grid["rate"][0][0], 2), round(grid["rate"][3][3], 2), min(min(r) for r in grid["n"])) == (0.01, 0.60, 714)
    hours = cube["clock"]["by_department"]["ALL"]["sales"]
    busiest = max((v, w, h) for w, row in enumerate(hours) for h, v in enumerate(row) if v is not None)
    assert (ec.WEEK[busiest[1]], busiest[2], round(busiest[0], -2)) == ("Sun", 16, 1500)


def test_the_scorecard_repeats_the_power_bi_numbers(cube):
    """The KPIs of the Power BI report, the slides and the KPI document, to the last digit they print."""
    k, whole = cube["kpis"], cube["store"]
    assert (k["sales_per_week"], k["sales_year"], k["net"], k["discount"], k["shelf_value"]) == (86_971, 4_646_853, 8_014_852, 1_448_522, 9_463_374)
    assert (round(k["growth"], 4), round(k["discount_rate"], 3), k["trips_per_week"], k["days_between"]) == (0.0703, 0.153, 1.19, 3)
    assert (k["households"], k["active"], k["own_brand_households"]) == (2500, 2039, 2496)
    assert (round(whole["own_brand_share_without_fuel"], 3), whole["tenure_months"]) == (0.225, 20.4)
    d = cube["distributions"]
    assert (d["basket_value"]["mean"], d["basket_lines"]["mean"], d["household_spend"]["median"]) == (29.14, 9.39, 2157.75)
    c = cube["coupons"]
    assert (c["mailings"], c["used"], c["reached"], c["users"]) == (7208, 889, 1584, 434)
    assert [(t["type"], t["campaigns"], t["used"], t["mailings"]) for t in c["types"]] == [("TypeA", 5, 635, 3979), ("TypeB", 19, 210, 2655), ("TypeC", 6, 44, 574)]
    assert [(t["smaller"]["used"] is None, t["bigger"]["used"] is None) for t in c["types"]] == [(False, False), (False, False), (True, True)]
    curve = cube["concentration"]
    assert [round(curve[t] - curve[t - 10], 3) for t in range(10, 101, 10)] == pytest.approx([0.343, 0.188, 0.137, 0.100, 0.076, 0.059, 0.043, 0.030, 0.018, 0.007], abs=0.0011)


def test_every_department_has_a_scorecard_over_enough_households(cube):
    for key, d in cube["by_department"].items():
        k = d["kpis"]
        assert min(k["active"], k["own_brand_households"], k["households"] - k["active"]) >= ec.MIN_HOUSEHOLDS, key
        assert 0 <= k["discount_rate"] < 0.5 and k["net"] + k["discount"] == pytest.approx(k["shelf_value"], abs=1.5)
    assert sum(k["sales_year"] for k in (d["kpis"] for d in cube["by_department"].values())) < cube["kpis"]["sales_year"]


def test_the_cube_holds_no_small_group(cube):
    assert cube["privacy"]["min_households"] == ec.MIN_HOUSEHOLDS >= 10
    for d in cube["weekly"]["by_department"].values():
        assert min(v for v in d["households"] if v is not None) >= ec.MIN_HOUSEHOLDS
    for d in cube["distributions"].values():
        assert min(c for c in d["counts"] if c is not None) >= ec.MIN_HOUSEHOLDS
    assert min(c["households"] for c in cube["campaigns"]) >= ec.MIN_HOUSEHOLDS
    assert min(c["n"] for c in cube["categories"]) >= 500
    for c in cube["categories"]:
        assert all(r is None for r, n in zip(c["by_history"], c["n_by_history"]) if n < ec.MIN_CELL_ROWS)
    assert set(cube["calendar"]["withheld_days"]) == {278, 643}      # the two Christmas Days: one basket each


def test_every_department_has_every_chart_and_no_small_group(cube):
    assert set(cube["by_department"]) == set(cube["filters"]) == set(cube["pairs"]) - {"ALL"}
    names = {d["key"]: d for d in cube["departments"]}
    for key, d in cube["by_department"].items():
        assert [len(w) for w in d["calendar"]] == [len(w) for w in cube["calendar"]["sales"]] and len(d["concentration"]) == 101
        # the days add up to the department's sales, less those with too few households: many in the smallest departments
        assert 0.8 < sum(v or 0 for w in d["calendar"] for v in w) / names[key]["sales"] <= 1.001
        for g in (d["groups"], cube["groups"]):
            assert min(v for r in g["households"] for v in r if v is not None) >= ec.MIN_HOUSEHOLDS
            assert sum(s["households"] for s in g["segments"]) >= sum(v or 0 for r in g["households"] for v in r)
        for h in d["distributions"].values():
            assert min(c for c in h["counts"] if c) >= ec.MIN_HOUSEHOLDS
        assert d["exposure"]["exposed"]["households"] + d["exposure"]["never"]["households"] == 2500
        for g in ("exposed", "never"):
            bands = d["exposure"][g]["bands"]
            assert len(bands) == len(d["exposure"]["band_edges"]) + 1 and 0.9 < sum(v or 0 for v in bands) <= 1.001
            assert min(v * d["exposure"][g]["households"] for v in bands if v is not None) >= ec.MIN_HOUSEHOLDS - 0.1
        assert min(s["households"] for s in d["shelf"]) >= ec.MIN_HOUSEHOLDS
        if d["signals"]:
            assert all(h["rate"] is None for h in d["signals"]["history"] if h["n"] < ec.MIN_CELL_ROWS)
            assert all(v is None for r, n in zip(d["signals"]["habit"]["rate"], d["signals"]["habit"]["n"]) for v, k in zip(r, n) if k < ec.MIN_CELL_ROWS)
    # the departments' offers are the training offers, each counted once
    assert sum(d["signals"]["training"]["rows"] for d in cube["by_department"].values() if d["signals"]) <= cube["training"]["rows"]
    for c in cube["campaigns"]:
        assert all(v is None or v == 0 or v >= ec.MIN_HOUSEHOLDS for v in c["redeemed"].values()) and (c["redeemed"]["ALL"] or 0) <= c["households"]


def test_the_new_findings_on_the_page(cube):
    """The sentences the page prints about customer groups and shared baskets."""
    g, t = cube["groups"], cube["together"]
    assert round(g["by_trips"][-1], 2) == 0.45                                  # the most frequent fifth makes 45% of sales
    best = {s["key"]: s for s in g["segments"]}
    assert (round(best["often_big"]["sales_share"], 2), round(best["often_big"]["redeemed_share"], 2), round(best["rare_small"]["redeemed_share"], 2)) == (0.52, 0.42, 0.01)
    lift = {(a, b): t["lift"][i][j] for i, a in enumerate(t["departments"]) for j, b in enumerate(t["departments"])}
    assert max((v, k) for k, v in lift.items() if v)[1] in {("MEAT", "SEAFOOD-PCKGD"), ("SEAFOOD-PCKGD", "MEAT")}
    assert all(lift[a, b] == lift[b, a] for a, b in lift)
    assert any(p["a"] == "Pasta & noodles" and p["b"] == "Pasta sauce" and round(p["lift"]) == 11 for p in cube["pairs"]["ALL"])


def test_the_cube_answers_the_brief_about_month_start_and_festive_peaks(cube):
    m = cube["month_days"]
    assert m["first_five"] > 105 > 100 > m["last_week"]
    assert m["p_value"] < 1e-6

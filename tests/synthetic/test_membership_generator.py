"""Tests for the SYNTHETIC Bazaro Plus membership generator and the Target B labels.

The tiny tables below are unit-test fixtures that pin down boundary logic. They are not
modelling data. The modelling data is real dunnhumby transactions plus the explicitly
synthetic membership layer that `scripts/generate_synthetic_membership.py` writes.
"""
import os
import sys

import numpy as np
import pandas as pd
import pytest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "..", "src"))
from bazaro.synthetic.membership import (  # noqa: E402
    OFFERS, PROGRAM, build_activity, eligible_mask, is_offer_day, simulate_membership, simulate_programme)
from bazaro.labels.target_b import (  # noqa: E402
    HORIZON_DAYS, build_target_b_labels, scoring_days, validate_offers, validate_target_b)


# ---------------------------------------------------------------- fixtures
def _tx_fixture(n_customers=300, n_days=711, seed=0):
    """Random shopping baskets for a few hundred fixture households (test-only)."""
    rng = np.random.default_rng(seed)
    rows = []
    bid = 0
    for c in range(1, n_customers + 1):
        rate = rng.uniform(0.02, 0.3)
        days = np.nonzero(rng.random(n_days) < rate)[0] + 1
        for d in days:
            bid += 1
            for _ in range(rng.integers(1, 4)):
                rows.append((c, bid, int(d), float(rng.uniform(1, 20)),
                             -float(rng.random() < 0.1), int(rng.random() < 0.3)))
    return pd.DataFrame(rows, columns=["customer_id", "basket_id", "day", "sales_value", "coupon_disc", "is_premium"])


@pytest.fixture(scope="module")
def act():
    tx = _tx_fixture()
    return build_activity(tx, customer_ids=np.arange(1, 302), n_days=711)  # 301 has no transactions


@pytest.fixture(scope="module")
def programme(act):
    return simulate_programme(act, seed=1)


@pytest.fixture(scope="module")
def generated(act, programme):
    m = programme[0]
    lab = build_target_b_labels(m, act, days=scoring_days())
    return m, lab


def _tiny_activity():
    # customer 1 shops on days 10 and 20 only; customer 2 shops every day 1..711
    tx = pd.DataFrame({"customer_id": [1, 1] + [2] * 711, "basket_id": list(range(713)),
                       "day": [10, 20] + list(range(1, 712)), "sales_value": 1.0,
                       "coupon_disc": 0.0, "is_premium": 0})
    return build_activity(tx, customer_ids=np.array([1, 2]), n_days=711)


def _idx(act, cid):
    return int(np.nonzero(act.customer_ids == cid)[0][0])


# ---------------------------------------------------------------- eligibility
def test_eligibility_uses_only_days_before_the_check_day():
    a = _tiny_activity()
    # window [day-90, day): customer 1 has 2 baskets once day 20 is in the past
    assert eligible_mask(a, 21).tolist() == [True, True]
    assert eligible_mask(a, 20).tolist() == [False, True]
    # window [21, 111) holds no baskets for customer 1
    assert eligible_mask(a, 111).tolist() == [False, True]


def test_customer_without_transactions_is_never_eligible(act):
    i = _idx(act, 301)
    assert not any(eligible_mask(act, d)[i] for d in range(PROGRAM["launch_day"], 712, 7))


# ---------------------------------------------------------------- generator
def test_generator_is_deterministic_for_a_fixed_seed(act):
    a, oa = simulate_programme(act, seed=7)
    b, ob = simulate_programme(act, seed=7)
    pd.testing.assert_frame_equal(a, b)
    pd.testing.assert_frame_equal(oa, ob)
    c, oc = simulate_programme(act, seed=8)
    assert not a["signup_day"].equals(c["signup_day"])
    assert len(c) == len(a)                       # another seed never adds or clones households


# ---------------------------------------------------------------- synthetic offers (generator v2)
def test_offers_are_synthetic_on_cadence_and_inside_the_programme(programme):
    _, offers = programme
    assert len(offers) > 0
    assert offers["provenance"].eq("synthetic_membership_offer").all() and (offers["is_synthetic"] == 1).all()
    assert all(is_offer_day(int(d)) for d in offers["offer_day"].unique())
    assert offers["offer_day"].min() >= OFFERS["first_day"]
    assert offers["offer_day"].max() <= PROGRAM["data_end_day"]
    assert not offers.duplicated(["customer_id", "offer_day"]).any()


def test_offers_go_only_to_eligible_non_members(programme, act):
    m, offers = programme
    rep = validate_offers(offers, m, act)
    assert [k for k, v in rep.items() if not v["passed"]] == []


def test_offer_share_is_roughly_the_configured_share(programme, act):
    m, offers = programme
    day = int(offers["offer_day"].min())
    signup = m.set_index("customer_id")["signup_day"].reindex(act.customer_ids).astype("Float64").to_numpy(dtype=float, na_value=np.nan)
    pool = eligible_mask(act, day) & ~(signup < day)
    share = (offers["offer_day"] == day).sum() / pool.sum()
    assert abs(share - OFFERS["share"]) < 0.1


@pytest.mark.parametrize("break_it, check", [
    ("unknown_customer", "offer_customers_exist"),
    ("off_cadence", "offer_days_on_cadence"),
    ("after_signup", "no_offer_after_signup"),
    ("ineligible", "offer_recipients_eligible"),
])
def test_validate_offers_catches_each_defect(programme, act, break_it, check):
    m, offers = programme
    o = offers.copy()
    if break_it == "unknown_customer":
        o.loc[o.index[0], "customer_id"] = 999_999
    elif break_it == "off_cadence":
        o.loc[o.index[0], "offer_day"] = int(o.loc[o.index[0], "offer_day"]) + 1
    elif break_it == "after_signup":
        joined = m.dropna(subset=["signup_day"]).sort_values("signup_day").iloc[0]
        day = next(d for d in range(OFFERS["first_day"], 712, OFFERS["cadence_days"]) if d > int(joined["signup_day"]))
        o = pd.concat([o, o.iloc[[0]].assign(customer_id=int(joined["customer_id"]), offer_day=day)], ignore_index=True)
    elif break_it == "ineligible":
        o = pd.concat([o, o.iloc[[0]].assign(customer_id=301)], ignore_index=True)   # 301 never shops
    assert not validate_offers(o, m, act)[check]["passed"]


def test_one_synthetic_record_per_household(generated, act):
    m, _ = generated
    assert m["customer_id"].is_unique
    assert set(m["customer_id"]) == set(act.customer_ids.tolist())
    assert (m["is_synthetic"] == 1).all()
    assert m["provenance"].eq("synthetic_membership_event").all()


def test_signups_happen_after_launch_inside_data_and_only_when_eligible(generated, act):
    m, _ = generated
    s = m.dropna(subset=["signup_day"])
    assert len(s) > 0
    assert (s["signup_day"] >= PROGRAM["launch_day"]).all()
    assert (s["signup_day"] <= PROGRAM["data_end_day"]).all()
    for _, r in s.iterrows():
        assert eligible_mask(act, int(r["signup_check_day"]))[_idx(act, r["customer_id"])]
        assert 0 <= r["signup_day"] - r["signup_check_day"] < PROGRAM["step_days"]


def test_cancellation_is_after_signup_and_inside_data(generated):
    m, _ = generated
    c = m.dropna(subset=["cancel_day"])
    assert len(c) > 0
    assert (c["cancel_day"] > c["signup_day"]).all()
    assert (c["cancel_day"] <= PROGRAM["data_end_day"]).all()
    assert m.loc[m["signup_day"].isna(), "cancel_day"].isna().all()


def test_status_matches_dates(generated):
    m, _ = generated
    st = m["status_at_end"]
    assert m.loc[st == "cancelled", "cancel_day"].notna().all()
    assert m.loc[st == "active", "cancel_day"].isna().all()
    assert m.loc[st == "active", "signup_day"].notna().all()
    assert m.loc[st.isin(["never_joined", "never_eligible"]), "signup_day"].isna().all()
    assert m.loc[st == "never_eligible", "first_eligible_day"].isna().all()


def test_behaviour_drives_signup(act):
    """Heavier spenders join more often than light ones: believable, not a coin flip."""
    m = simulate_membership(act, seed=3)
    spend = pd.Series(act.window_sum("spend", 1, 712), index=act.customer_ids)
    joined = m.set_index("customer_id")["signup_day"].notna()
    top, bottom = spend >= spend.quantile(0.75), spend <= spend.quantile(0.25)
    assert joined[top].mean() > joined[bottom].mean()


# ---------------------------------------------------------------- labels
def test_scoring_days_have_complete_follow_up():
    days = scoring_days()
    assert days[0] == PROGRAM["launch_day"]
    assert all(d + HORIZON_DAYS - 1 <= PROGRAM["data_end_day"] for d in days)
    assert days[-1] + PROGRAM["scoring_step_days"] + HORIZON_DAYS - 1 > PROGRAM["data_end_day"]


def _membership(rows):
    m = pd.DataFrame(rows, columns=["customer_id", "signup_day", "cancel_day"])
    for c in ("signup_day", "cancel_day"):
        m[c] = m[c].astype("Int64")
    return m


def test_label_rules_on_boundaries():
    a = _tiny_activity()  # customer 2 is always eligible
    m = _membership([(1, None, None), (2, 210, None)])
    lab = build_target_b_labels(m, a, days=[120, 121, 210, 211])
    got = dict(zip(lab.loc[lab["customer_id"] == 2, "scoring_day"], lab.loc[lab["customer_id"] == 2, "label"]))
    assert got[120] == 0          # 210 = 120 + 90 is outside [120, 210)
    assert got[121] == 1          # 210 is inside [121, 211)
    assert got[210] == 1          # signing up on the scoring day counts; not yet a member at the cutoff
    assert 211 not in got         # already a member at 211, so outside the eligible population


def test_ineligible_and_incomplete_rows_are_excluded():
    a = _tiny_activity()
    m = _membership([(1, None, None), (2, None, None)])
    lab = build_target_b_labels(m, a, days=[20, 21, 650])
    assert set(zip(lab["customer_id"], lab["scoring_day"])) == {(1, 21), (2, 20), (2, 21)}
    # day 650 + 90 runs past day 711, so it is dropped for everyone


def test_household_has_no_rows_after_joining(generated):
    m, lab = generated
    signup = lab["customer_id"].map(m.set_index("customer_id")["signup_day"])
    assert not (signup.notna() & (lab["scoring_day"] > signup)).any()
    assert lab["provenance"].eq("synthetic_target_b_label").all()
    assert lab["label"].sum() > 0


# ---------------------------------------------------------------- integrity checks
def test_validate_passes_on_generated_data(generated, act):
    m, lab = generated
    rep = validate_target_b(m, lab, act)
    assert [k for k, v in rep.items() if not v["passed"]] == []


@pytest.mark.parametrize("break_it, check", [
    ("broken_link", "membership_customers_exist"),
    ("cancel_before_signup", "cancel_after_signup"),
    ("signup_before_launch", "signup_inside_program"),
    ("duplicate_record", "one_record_per_household"),
    ("member_in_population", "no_current_members_in_population"),
    ("incomplete_window", "complete_follow_up"),
    ("wrong_label", "label_matches_signup"),
    ("ineligible_row", "population_is_eligible"),
    ("label_broken_link", "label_customers_exist"),
    ("missing_record", "every_household_has_a_record"),
    ("bad_status", "status_consistent_with_dates"),
    ("duplicate_label_row", "no_duplicate_rows"),
    ("scoring_before_launch", "scoring_after_launch"),
])
def test_validate_catches_each_defect(generated, act, break_it, check):
    m, lab = generated
    m2, lab2 = m.copy(), lab.copy()
    joined = m2.index[m2["signup_day"].notna()]
    if break_it == "broken_link":
        m2.loc[m2.index[0], "customer_id"] = 999_999
    elif break_it == "cancel_before_signup":
        m2.loc[joined[0], "cancel_day"] = m2.loc[joined[0], "signup_day"] - 1
    elif break_it == "signup_before_launch":
        m2.loc[joined[0], "signup_day"] = PROGRAM["launch_day"] - 5
    elif break_it == "duplicate_record":
        m2 = pd.concat([m2, m2.iloc[[0]]], ignore_index=True)
    elif break_it == "member_in_population":
        row = lab2.iloc[[0]].copy()
        row["customer_id"] = m2.loc[joined[0], "customer_id"]
        row["scoring_day"] = int(m2.loc[joined[0], "signup_day"]) + 1
        lab2 = pd.concat([lab2, row], ignore_index=True)
    elif break_it == "incomplete_window":
        lab2.loc[lab2.index[0], "scoring_day"] = 700
    elif break_it == "wrong_label":
        lab2.loc[lab2.index[0], "label"] = 1 - lab2.loc[lab2.index[0], "label"]
    elif break_it == "ineligible_row":
        row = lab2.iloc[[0]].copy()
        row["customer_id"] = 301
        lab2 = pd.concat([lab2, row], ignore_index=True)
    elif break_it == "label_broken_link":
        lab2.loc[lab2.index[0], "customer_id"] = 999_999
    elif break_it == "missing_record":
        m2 = m2.iloc[1:]
    elif break_it == "bad_status":
        never = m2.index[m2["status_at_end"] == "never_joined"]
        m2.loc[never[0], "status_at_end"] = "active"
    elif break_it == "duplicate_label_row":
        lab2 = pd.concat([lab2, lab2.iloc[[0]]], ignore_index=True)
    elif break_it == "scoring_before_launch":
        lab2.loc[lab2.index[0], "scoring_day"] = PROGRAM["launch_day"] - 20
    rep = validate_target_b(m2, lab2, act)
    assert not rep[check]["passed"]

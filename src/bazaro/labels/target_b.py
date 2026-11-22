"""Target B labels: SYNTHETIC Bazaro Plus signup within 90 days of a scoring date.

Spec: docs/features/TARGET_B_LABEL_SPEC.md. Every label here is SYNTHETIC because the
membership events it reads are synthetic (bazaro.synthetic.membership).

Population at scoring date s
    * eligible at s (real baskets in [s - 90, s)), and
    * not yet a member: no synthetic signup before s.
Label
    1 if the synthetic signup day falls in [s, s + 90), else 0.
Rows are kept only when the full window [s, s + 89] lies inside the data (day <= 711).
After a household joins it leaves the population for good, so it cannot "join" twice.
"""
from __future__ import annotations

import numpy as np
import pandas as pd

from bazaro.synthetic.membership import ELIGIBILITY, OFFERS, PROGRAM, Activity, eligible_mask, is_offer_day

HORIZON_DAYS = 90
LABEL_PROVENANCE = "synthetic_target_b_label"


def scoring_days(program: dict = PROGRAM, horizon: int = HORIZON_DAYS) -> list[int]:
    """Monthly scoring dates from launch, keeping only dates with a complete follow-up window."""
    out, s = [], program["launch_day"]
    while s + horizon - 1 <= program["data_end_day"]:
        out.append(s)
        s += program["scoring_step_days"]
    return out


def _signup_by_household(membership: pd.DataFrame, act: Activity) -> pd.Series:
    m = membership.drop_duplicates("customer_id").set_index("customer_id")["signup_day"]
    missing = np.setdiff1d(act.customer_ids, m.index.to_numpy())
    if len(missing):
        # an absent record is NOT a non-joiner; refuse rather than guess
        raise ValueError(f"{len(missing)} households have no synthetic membership record")
    return m.reindex(act.customer_ids)


def build_target_b_labels(membership: pd.DataFrame, act: Activity, days=None, horizon: int = HORIZON_DAYS,
                          data_end: int = PROGRAM["data_end_day"]) -> pd.DataFrame:
    days = scoring_days() if days is None else days
    signup = _signup_by_household(membership, act).astype("Float64").to_numpy(dtype=float, na_value=np.nan)
    parts = []
    for s in sorted(days):
        if s + horizon - 1 > data_end:
            continue  # incomplete follow-up
        keep = eligible_mask(act, s) & (np.isnan(signup) | (signup >= s))
        sd = signup[keep]
        parts.append(pd.DataFrame({
            "customer_id": act.customer_ids[keep].astype("int64"),
            "scoring_day": int(s),
            "window_start": int(s),
            "window_end": int(s + horizon),          # exclusive
            "signup_day": pd.array(np.where(np.isnan(sd), pd.NA, sd), dtype="Int64"),
            "label": ((sd >= s) & (sd < s + horizon)).astype("int8"),
        }))
    lab = pd.concat(parts, ignore_index=True) if parts else pd.DataFrame(
        columns=["customer_id", "scoring_day", "window_start", "window_end", "signup_day", "label"])
    lab.insert(0, "observation_id", np.arange(len(lab), dtype="int64"))
    lab["provenance"] = pd.array([LABEL_PROVENANCE] * len(lab), dtype="string")
    return lab


def _check(rep: dict, name: str, bad: int, detail: str = "") -> None:
    rep[name] = {"passed": bool(bad == 0), "violations": int(bad), "detail": detail}


def validate_target_b(membership: pd.DataFrame, labels: pd.DataFrame, act: Activity,
                      horizon: int = HORIZON_DAYS, program: dict = PROGRAM) -> dict:
    """Integrity checks on the synthetic membership table and the Target B labels.

    Returns {check_name: {"passed", "violations", "detail"}}. Every check reports the number
    of offending rows, so a failure is easy to locate.
    """
    rep: dict = {}
    ids = set(act.customer_ids.tolist())
    launch, end = program["launch_day"], program["data_end_day"]
    m = membership
    su, ca = m["signup_day"], m["cancel_day"]

    _check(rep, "membership_customers_exist", int((~m["customer_id"].isin(ids)).sum()),
           "every synthetic record points at a real dunnhumby household")
    _check(rep, "every_household_has_a_record", len(ids - set(m["customer_id"])),
           "no household is an implicit non-joiner")
    _check(rep, "one_record_per_household", int(m["customer_id"].duplicated().sum()),
           "one membership period at most, so periods cannot overlap")
    _check(rep, "signup_inside_program", int((su.notna() & ((su < launch) | (su > end))).sum()),
           f"signup day in [{launch}, {end}]")
    _check(rep, "cancel_after_signup",
           int((ca.notna() & (su.isna() | (ca <= su) | (ca > end))).sum()),
           f"cancel day after signup and <= {end}")
    if "status_at_end" in m:
        st = m["status_at_end"]
        bad = ((st == "active") & (su.isna() | ca.notna())) | ((st == "cancelled") & ca.isna()) \
            | (st.isin(["never_joined", "never_eligible"]) & su.notna())
        _check(rep, "status_consistent_with_dates", int(bad.sum()))

    lab = labels
    _check(rep, "label_customers_exist", int((~lab["customer_id"].isin(ids)).sum()))
    _check(rep, "no_duplicate_rows", int(lab.duplicated(["customer_id", "scoring_day"]).sum()),
           "one row per household per scoring date")
    _check(rep, "complete_follow_up", int((lab["scoring_day"] + horizon - 1 > end).sum()),
           f"window [s, s+{horizon - 1}] inside the data")
    _check(rep, "scoring_after_launch", int((lab["scoring_day"] < launch).sum()))

    sig = lab["customer_id"].map(m.drop_duplicates("customer_id").set_index("customer_id")["signup_day"])
    sig = sig.astype("Float64")
    s = lab["scoring_day"]
    _check(rep, "no_current_members_in_population", int((sig.notna() & (sig < s)).sum()),
           "nobody who already joined is scored again")
    expected = (sig.notna() & (sig >= s) & (sig < s + horizon)).fillna(False).astype(int)
    _check(rep, "label_matches_signup", int((expected != lab["label"].astype(int)).sum()),
           f"label = signup in [s, s+{horizon})")

    pos = pd.Series(np.arange(len(act.customer_ids)), index=act.customer_ids)
    not_elig = 0
    known = lab[lab["customer_id"].isin(ids)]
    for day, g in known.groupby("scoring_day"):
        e = eligible_mask(act, int(day))
        not_elig += int((~e[pos.loc[g["customer_id"]].to_numpy()]).sum())
    _check(rep, "population_is_eligible", not_elig,
           f">= {ELIGIBILITY['min_baskets']} real baskets in the {ELIGIBILITY['window_days']} days before s")
    return rep


def validate_offers(offers: pd.DataFrame, membership: pd.DataFrame, act: Activity,
                    offers_cfg: dict = OFFERS, program: dict = PROGRAM) -> dict:
    """Integrity checks on the SYNTHETIC membership-offer events (generator v2).

    An offer may only go to a real household that is eligible and not yet a member on the offer day,
    and only on the declared offer cadence inside the programme.
    """
    rep: dict = {}
    ids = set(act.customer_ids.tolist())
    _check(rep, "offer_customers_exist", int((~offers["customer_id"].isin(ids)).sum()),
           "every offer points at a real dunnhumby household")
    _check(rep, "offer_days_on_cadence", int((~offers["offer_day"].map(lambda d: is_offer_day(int(d), offers_cfg))).sum()),
           f"offers every {offers_cfg['cadence_days']} days from day {offers_cfg['first_day']}")
    _check(rep, "offers_inside_program", int((offers["offer_day"] > program["data_end_day"]).sum()))
    _check(rep, "no_duplicate_offers", int(offers.duplicated(["customer_id", "offer_day"]).sum()))
    _check(rep, "offers_marked_synthetic",
           int((offers["is_synthetic"] != 1).sum() + (offers["provenance"] != "synthetic_membership_offer").sum()))
    signup = offers["customer_id"].map(membership.drop_duplicates("customer_id").set_index("customer_id")["signup_day"])
    signup = signup.astype("Float64")
    _check(rep, "no_offer_after_signup", int((signup.notna() & (signup < offers["offer_day"])).fillna(False).sum()),
           "an offer goes to a non-member: offer day on or before the signup day")
    pos = pd.Series(np.arange(len(act.customer_ids)), index=act.customer_ids)
    bad = 0
    for day, g in offers[offers["customer_id"].isin(ids)].groupby("offer_day"):
        bad += int((~eligible_mask(act, int(day))[pos.loc[g["customer_id"]].to_numpy()]).sum())
    _check(rep, "offer_recipients_eligible", bad, "recipients are eligible on the offer day")
    return rep

"""SYNTHETIC Bazaro Plus membership history, built on REAL dunnhumby households.

PROVENANCE
    real       : household IDs and every transaction (dunnhumby).
    SYNTHETIC  : the membership programme itself and every event this module writes:
                 eligibility checks, membership OFFERS, signup day, cancellation day, status.
Real dunnhumby coupon campaigns are NOT used. The user guide describes them as product-coupon
campaigns (p.4-5), with no membership content, so treating them as Bazaro Plus marketing would be an
unsupported claim. Generator v2.0.0 replaces that term with an explicitly synthetic offer process.
dunnhumby never observed a membership programme. A household with no record in the real
data is NOT a household that declined to join; that outcome simply was not observed. This
module therefore writes an explicit synthetic record for every household, so no row is
ever an implicit negative.

The simulated world (all assumptions are listed in docs/synthetic/TARGET_B_SYNTHETIC_ASSUMPTIONS.md)
    * Bazaro Plus launches on day PROGRAM["launch_day"].
    * Every PROGRAM["step_days"] days ("weekly check") each household that is eligible and not
      yet a member may join, with a probability driven by a small set of behaviour measures
      taken strictly BEFORE the check day, a launch boost that fades, a mid-programme sign-up
      drive, a recent SYNTHETIC membership offer, a fixed household taste for memberships
      that no feature can see, and Bernoulli randomness.
    * Membership offers (SYNTHETIC): every OFFERS["cadence_days"] days from OFFERS["first_day"],
      a random OFFERS["share"] of eligible non-members receive an offer, chosen uniformly at random
      (independent of behaviour). An offer raises the join log-odds for the next
      COEF["offer_window_days"] days. Offers are returned as their own event table and are not
      model features, so the Target B feature matrix stays entirely real behaviour.
    * Eligibility: >= ELIGIBILITY["min_baskets"] real baskets in [day - 90, day).
    * A household joins at most once. Cancelling does not make it eligible again (no re-join),
      so membership periods can never overlap.
    * Members cancel with a per-cycle hazard; keener households cancel less.
    * Membership has no effect on later shopping (the real transactions are fixed). This is a
      limitation of the simulation, not a finding.

Determinism: one numpy Generator seeded with `seed`; every random draw happens in a fixed
order for every household, so the same seed and inputs give the same output bit for bit.
"""
from __future__ import annotations

from dataclasses import dataclass

import numpy as np
import pandas as pd

GENERATOR_VERSION = "2.0.0"
DEFAULT_SEED = 20261121

PROGRAM = {
    "name": "Bazaro Plus (SYNTHETIC programme)",
    "launch_day": 120,          # ~4 months of real history exists before launch
    "data_end_day": 711,        # last day of dunnhumby transactions
    "step_days": 7,             # cadence of the simulated join decision
    "scoring_step_days": 28,    # cadence of Target B scoring dates (monthly)
    "cancel_cycle_days": 28,    # billing cycle for the cancellation hazard
}

ELIGIBILITY = {"window_days": 90, "min_baskets": 2}

# log-odds of joining in one weekly check (behaviour measures are z-scored across the
# households eligible at that check, so coefficients read as "per standard deviation")
COEF = {
    "intercept": -5.5,        # tuned so ~44% of households join over ~20 months
    "log_spend_60": 0.45,          # bigger recent spend -> more to save from member prices
    "baskets_60": 0.35,            # frequent shoppers value free delivery / member days
    "coupon_line_share_180": 0.40, # deal seekers are drawn to member-only offers
    "premium_line_share_180": 0.20,
    "recent_membership_offer": 0.60,    # a SYNTHETIC membership offer in the last 21 days
    "offer_window_days": 21,
    "launch_boost": 1.0,           # extra log-odds at launch ...
    "launch_decay_days": 42.0,     # ... fading with this e-folding time
    "drive_start_day": 400,        # a 8-week sign-up drive ...
    "drive_end_day": 456,
    "drive_boost": 0.5,
    "household_sd": 0.8,           # unobserved household taste for memberships
    "cancel_intercept": -3.2,      # log-odds of cancelling in one 28-day cycle
    "cancel_taste": 0.5,           # keener households cancel less
}

# SYNTHETIC membership-offer sends: first wave two weeks after launch, then every 28 days
OFFERS = {"first_day": 134, "cadence_days": 28, "share": 0.25}

STATUSES = ("never_eligible", "never_joined", "active", "cancelled")
ACTIVITY_MEASURES = ("baskets", "spend", "lines", "coupon_lines", "premium_lines")


@dataclass
class Activity:
    """Per-household daily activity as cumulative sums, for O(1) window totals.

    cum[name][i, d] = total of `name` for household customer_ids[i] over days 1..d (column 0 = 0).
    """
    customer_ids: np.ndarray
    n_days: int
    cum: dict

    def window_sum(self, name: str, start: int, end: int) -> np.ndarray:
        """Total over days in [start, end): start inclusive, end exclusive."""
        a, b = max(int(start), 1), min(int(end), self.n_days + 1)
        c = self.cum[name]
        if b <= a:
            return np.zeros(c.shape[0])
        return c[:, b - 1] - c[:, a - 1]


def build_activity(tx: pd.DataFrame, customer_ids, n_days: int = PROGRAM["data_end_day"]) -> Activity:
    """tx columns: customer_id, basket_id, day, sales_value, coupon_disc, is_premium (real lines)."""
    ids = np.asarray(customer_ids)
    pos = pd.Series(np.arange(len(ids)), index=ids)
    t = tx[tx["customer_id"].isin(ids) & tx["day"].between(1, n_days)]
    grp = t.groupby(["customer_id", "day"])
    daily = pd.DataFrame({
        "baskets": grp["basket_id"].nunique(),
        "spend": grp["sales_value"].sum(),
        "lines": grp.size(),
        "coupon_lines": (t["coupon_disc"] < 0).groupby([t["customer_id"], t["day"]]).sum(),
        "premium_lines": (t["is_premium"] == 1).groupby([t["customer_id"], t["day"]]).sum(),
    }).reset_index()
    rows = pos.loc[daily["customer_id"]].to_numpy()
    cols = daily["day"].to_numpy()
    cum = {}
    for name in ACTIVITY_MEASURES:
        m = np.zeros((len(ids), n_days + 1))
        m[rows, cols] = daily[name].to_numpy(dtype=float)
        cum[name] = np.cumsum(m, axis=1)
    return Activity(customer_ids=ids, n_days=n_days, cum=cum)


def eligible_mask(act: Activity, day: int) -> np.ndarray:
    """Eligible at `day` = enough real baskets in [day - window, day). Uses only the past."""
    w = ELIGIBILITY["window_days"]
    return act.window_sum("baskets", day - w, day) >= ELIGIBILITY["min_baskets"]


def _zscore(x: np.ndarray, ref: np.ndarray) -> np.ndarray:
    """Standardise with the mean/std of the eligible households (`ref` mask)."""
    if ref.sum() < 2:
        return np.zeros_like(x)
    mu, sd = x[ref].mean(), x[ref].std()
    return (x - mu) / sd if sd > 0 else np.zeros_like(x)


def _share(num: np.ndarray, den: np.ndarray) -> np.ndarray:
    out = np.zeros_like(num, dtype=float)
    np.divide(num, den, out=out, where=den > 0)
    return out


def is_offer_day(day: int, offers: dict = OFFERS) -> bool:
    return day >= offers["first_day"] and (day - offers["first_day"]) % offers["cadence_days"] == 0


def join_logit(act: Activity, last_offer: np.ndarray, day: int, eligible: np.ndarray, taste: np.ndarray,
               coef: dict = COEF) -> np.ndarray:
    """Log-odds of joining at the weekly check on `day`. Every input is from days < `day`.

    last_offer: day of each household's most recent SYNTHETIC offer (NaN if none yet).
    """
    spend60 = act.window_sum("spend", day - 60, day)
    baskets60 = act.window_sum("baskets", day - 60, day)
    lines180 = act.window_sum("lines", day - 180, day)
    coupon_share = _share(act.window_sum("coupon_lines", day - 180, day), lines180)
    premium_share = _share(act.window_sum("premium_lines", day - 180, day), lines180)
    with np.errstate(invalid="ignore"):
        offered = (last_offer < day) & (last_offer >= day - coef["offer_window_days"])

    since_launch = day - PROGRAM["launch_day"]
    time_effect = coef["launch_boost"] * np.exp(-since_launch / coef["launch_decay_days"])
    if coef["drive_start_day"] <= day < coef["drive_end_day"]:
        time_effect += coef["drive_boost"]

    return (coef["intercept"]
            + coef["log_spend_60"] * _zscore(np.log1p(spend60), eligible)
            + coef["baskets_60"] * _zscore(baskets60, eligible)
            + coef["coupon_line_share_180"] * _zscore(coupon_share, eligible)
            + coef["premium_line_share_180"] * _zscore(premium_share, eligible)
            + coef["recent_membership_offer"] * offered
            + time_effect + taste)


def _sigmoid(x):
    return 1.0 / (1.0 + np.exp(-x))


def simulate_membership(act: Activity, seed: int = DEFAULT_SEED, coef: dict = COEF) -> pd.DataFrame:
    """One SYNTHETIC membership record per household in `act` (see module docstring)."""
    return simulate_programme(act, seed, coef)[0]


def simulate_programme(act: Activity, seed: int = DEFAULT_SEED, coef: dict = COEF,
                       offers_cfg: dict = OFFERS) -> tuple[pd.DataFrame, pd.DataFrame]:
    """(membership: one SYNTHETIC record per household, offers: one SYNTHETIC row per offer sent).

    Offers are drawn from their own random stream (seeded from `seed`), so changing the offer
    process never reshuffles the join and cancellation draws.
    """
    rng = np.random.default_rng(seed)
    offer_rng = np.random.default_rng([seed, 1])
    n = len(act.customer_ids)
    launch, end, step = PROGRAM["launch_day"], PROGRAM["data_end_day"], PROGRAM["step_days"]

    taste = rng.normal(0.0, coef["household_sd"], n)
    member = np.zeros(n, dtype=bool)
    first_eligible = np.full(n, np.nan)
    check_day = np.full(n, np.nan)
    signup = np.full(n, np.nan)
    last_offer = np.full(n, np.nan)
    offer_rows = []

    for day in range(launch, end + 1, step):
        eligible = eligible_mask(act, day)
        first_eligible[eligible & np.isnan(first_eligible)] = day
        pool = eligible & ~member
        p = _sigmoid(join_logit(act, last_offer, day, pool, taste, coef))
        draw = rng.random(n)                 # drawn for every household, every check: stable order
        offset = rng.integers(0, step, n)
        join = pool & (draw < p) & (day + offset <= end)
        if is_offer_day(day, offers_cfg):    # offers go to this check's non-members; they act on later checks
            sent = pool & (offer_rng.random(n) < offers_cfg["share"])
            last_offer[sent] = day
            offer_rows.append(pd.DataFrame({"customer_id": act.customer_ids[sent].astype("int64"),
                                            "offer_day": np.full(int(sent.sum()), day, dtype="int64")}))
        signup[join] = day + offset[join]
        check_day[join] = day
        member |= join

    # cancellation: geometric number of 28-day cycles, keener households cancel less
    cycle = PROGRAM["cancel_cycle_days"]
    q = _sigmoid(coef["cancel_intercept"] - coef["cancel_taste"] * taste)
    cycles = rng.geometric(q)
    within = rng.integers(1, cycle + 1, n)
    cancel = np.where(member, signup + cycle * (cycles - 1) + within, np.nan)
    cancel[cancel > end] = np.nan

    status = np.where(np.isnan(first_eligible), "never_eligible",
             np.where(~member, "never_joined",
             np.where(np.isnan(cancel), "active", "cancelled")))

    def _int(a):
        return pd.array(np.where(np.isnan(a), pd.NA, a), dtype="Int64")

    membership = pd.DataFrame({
        "customer_id": act.customer_ids.astype("int64"),
        "first_eligible_day": _int(first_eligible),
        "signup_check_day": _int(check_day),
        "signup_day": _int(signup),
        "cancel_day": _int(cancel),
        "status_at_end": pd.array(status, dtype="string"),
        "is_synthetic": np.ones(n, dtype="int8"),
        "provenance": pd.array(["synthetic_membership_event"] * n, dtype="string"),
        "generator_version": GENERATOR_VERSION,
        "seed": int(seed),
    })
    offers = (pd.concat(offer_rows, ignore_index=True) if offer_rows
              else pd.DataFrame({"customer_id": pd.Series(dtype="int64"), "offer_day": pd.Series(dtype="int64")}))
    offers["is_synthetic"] = np.int8(1)
    offers["provenance"] = pd.array(["synthetic_membership_offer"] * len(offers), dtype="string")
    offers["generator_version"] = GENERATOR_VERSION
    offers["seed"] = int(seed)
    return membership, offers

# Target B — synthetic membership: assumptions, provenance and data dictionary

> **The Bazaro Plus membership history in this project is SYNTHETIC.** It is generated on the
> real dunnhumby households and their real transactions. It exists because no public retail
> dataset records a membership programme, and the mentor confirmed on 2026-11-21 that real
> membership data will not be provided (decision D-14). Target B results show whether the
> pipeline can learn a plausible, simulated signup process. They are not evidence about how
> real customers join a membership.

Generator: `src/bazaro/synthetic/membership.py` (version 2.0.0, seed 20261121).

> **Change in v2.0.0 (2026-11-22, decision D-21).** v1 raised the join probability when a *real*
> dunnhumby coupon campaign had started in the previous 21 days, and described that as "a mailer
> that promotes Bazaro Plus". The dunnhumby user guide describes these as product-coupon campaigns
> (pages 4–5) with no membership content, so that interpretation was unsupported. v2 removes it and
> adds an explicitly **SYNTHETIC membership-offer process** with its own event table.
Labels: `src/bazaro/labels/target_b.py`. Build: `python -I scripts/build_target_b.py`.
Tests: `tests/synthetic/test_membership_generator.py`, `tests/features/test_target_b_features.py`.
Build report with every count quoted below: `reports/synthetic/target_b_build_report.md`.

## 1. Provenance

| Layer | Source | Where it lives |
|---|---|---|
| Household IDs | **real** (dunnhumby `household_key`) | `data/processed/canonical/dim_customer.parquet` |
| Transactions | **real** | `data/processed/canonical/fact_transaction_line.parquet` |
| Campaign exposures | **real**, used as model features only, never by the generator | `data/processed/canonical/fact_campaign_exposure.parquet` |
| Membership offers | **SYNTHETIC** | `data/synthetic/bazaro_plus_offers_SYNTHETIC.parquet` |
| Membership events | **SYNTHETIC** | `data/synthetic/bazaro_plus_membership_SYNTHETIC.parquet` |
| Target B labels | **SYNTHETIC** (derived from the synthetic events) | `data/synthetic/target_b_labels_SYNTHETIC.parquet` |
| Target B features | **real** behaviour, as of each scoring day | `data/processed/features/target_b_features.parquet` |

Every synthetic row carries `is_synthetic = 1` and a `provenance` value. The canonical
`fact_membership` table stays empty, because the real data has no membership records. The
synthetic layer lives in its own folder so it can never be mistaken for canonical data. Data
files are gitignored and rebuilt from the committed generator and seed.

## 2. Design rules (from the mentor's guidance)

1. **Same households, one system.** The synthetic history is attached to the 2,500 real
   households. No second customer population is created.
2. **No implicit negatives.** dunnhumby never observed membership, so a missing record does not
   mean "did not join". The generator writes an explicit record for every household, and the
   label builder raises an error if any household lacks one.
3. **Join at most once.** After a household joins it leaves the eligible population for good.
   Cancelling does not make it eligible again, so membership periods cannot overlap.
4. **Complete follow-up only.** A scoring row is kept only if its 90-day window ends by day 711.
5. **Fixed seed, committed code.** The same seed and inputs reproduce the data bit for bit (tested).

## 3. The simulated programme

| Assumption | Value | Why |
|---|---|---|
| Launch day | 120 | Leaves about 4 months of real history before launch |
| Last day | 711 | Last day of dunnhumby transactions |
| Join decision cadence | every 7 days | A weekly marketing and app cycle |
| Eligibility at day *d* | at least 2 real baskets in [*d* − 90, *d*) | Only active shoppers are offered the membership |
| Signup day | the check day plus 0 to 6 days, uniformly | Spreads joins across the week |
| Re-joining | not allowed | Keeps one membership period per household |
| Effect of membership on shopping | none (real transactions are fixed) | A limitation, see section 6 |
| Membership offers (SYNTHETIC) | every 28 days from day 134, to a random 25% of eligible non-members | A simple, randomised marketing cadence; random choice keeps its effect separate from behaviour |
| Offer effect | +0.60 log-odds for the 21 days after an offer | A short-lived nudge |
| Offers as model features | no | Keeps the Target B feature matrix entirely real behaviour |

### Join probability at each weekly check

For an eligible household that has not joined, the log-odds of joining at check day *d* are:

```
logit p = -5.5
        + 0.45 * z(log(1 + spend in the last 60 days))
        + 0.35 * z(baskets in the last 60 days)
        + 0.40 * z(coupon-line share, last 180 days)
        + 0.20 * z(private-label line share, last 180 days)
        + 0.60 * [a SYNTHETIC membership offer in the last 21 days]
        + 1.0 * exp(-(d - 120) / 42)              launch boost that fades
        + 0.5 * [400 <= d < 456]                  an 8-week sign-up drive
        + u_household,  u ~ Normal(0, 0.8)        taste for memberships, fixed per household
```

`z(.)` standardises a measure across the households eligible at that check, so each coefficient
reads as log-odds per standard deviation. Every measure uses only days before *d*. The final draw
is Bernoulli, so two identical households can make different choices.

The reasoning behind each term:

- **Spend and frequency.** Heavier, more frequent shoppers save more from member prices and free delivery.
- **Coupon share.** Deal seekers are drawn to member-only offers.
- **Recent membership offer (SYNTHETIC).** A simulated Bazaro Plus offer nudges signup for three weeks. Offers are generated by the simulation itself, sent at random to eligible non-members, and stored as their own synthetic events. No real dunnhumby campaign is treated as membership marketing.
- **Launch boost and sign-up drive.** These make the signup rate vary over time, as real programmes do.
- **Household taste.** No feature can see it. It stands for preferences the data does not record, and it caps how well any model can rank.

The intercept of −5.5 was chosen so that a little under half of households join over the roughly
20 months of the programme, with 90-day signup rates between 7% and 16%. It was lowered from −5.0,
which gave a 56% join share. That was judged too high for a paid grocery membership. With v2 offers
the join share is 45.2% (v1: 43.8%), so the intercept was left unchanged.

**The balance between structure and noise.** Behaviour, timing and offers give the process a
learnable structure. The hidden household taste and the Bernoulli draw keep it from being a formula
a model can simply reconstruct.

### Cancellation

Members cancel with a per-28-day-cycle probability of `sigmoid(-3.2 - 0.5 * u_household)`. Keener
households cancel less. A cancellation day after day 711 is not observed, so it is left empty and
the member counts as active.

## 4. What the generated data looks like (seed 20261121)

| Status at day 711 | Households |
|---|--:|
| never joined | 1,365 |
| active member | 721 |
| cancelled | 408 |
| never eligible | 6 |

45.2% of households join by day 711. Join rate by real programme-period spend quartile: 21.3%,
35.7%, 53.0%, 70.7%. Signup follows behaviour, as intended, but is not determined by it.

The generator sent 7,842 synthetic offers to 2,114 households between days 134 and 694.

| Fold (scoring days) | Rows | Positives | Positive households |
|---|--:|--:|--:|
| train (120 to 316) | 14,661 | 1,616 | 717 |
| valid (428, 456) | 2,768 | 229 | 162 |
| test (568, 596) | 2,483 | 176 | 116 |

The test fold is small. The evaluation therefore reports household-cluster bootstrap intervals
and a one-row-per-household view. Households are never duplicated to inflate the counts. A
household appears once per scoring date while it remains eligible and has not joined.

## 5. Validation

`validate_target_b` (13 checks) and `validate_offers` (7 checks) run on every build, and the build fails
on any violation. The v2 build passed 20 of 20. Each check has a unit test that deliberately breaks the
data and confirms the check catches it.

| Check | What it guards against |
|---|---|
| membership_customers_exist, label_customers_exist | broken customer links |
| every_household_has_a_record | implicit non-joiners |
| one_record_per_household | overlapping membership periods |
| signup_inside_program | impossible signup dates |
| cancel_after_signup | cancellation before signup or after the data ends |
| status_consistent_with_dates | contradictory status values |
| no_current_members_in_population | current members in the eligible population |
| population_is_eligible | ineligible households being scored |
| complete_follow_up | incomplete 90-day windows |
| label_matches_signup | labels that disagree with the events |
| no_duplicate_rows | the same household scored twice on one date |
| scoring_after_launch | scoring dates before the programme exists |
| offer_customers_exist | offers to households that do not exist |
| offer_days_on_cadence | offers outside the 28-day schedule |
| offers_inside_program | offers before launch or after day 711 |
| no_duplicate_offers | the same household offered twice on one day |
| offers_marked_synthetic | offers without the SYNTHETIC flag and provenance |
| no_offer_after_signup | offers to households that have already joined |
| offer_recipients_eligible | offers to households that are not eligible |

Feature leakage is tested twice. A unit test changes and duplicates every row on or after a
cutoff and requires identical features. A real-data audit repeats this at cutoffs 148, 344 and
568, and all three were invariant.

## 6. Limitations

1. **The process is invented.** The coefficients are plausible choices, not estimates from any
   real programme. A model that recovers them shows that the pipeline works. It does not show
   that real customers behave this way.
2. **The features overlap with the generator's inputs by design.** The features are real
   behaviour, and the generator reads similar behaviour. High scores are therefore expected and
   say nothing about real signup prediction.
3. **No feedback loop.** Joining does not change a household's later shopping, because the
   transactions are fixed and real.
4. **One seed.** The results describe one draw of the simulation. Other seeds give the same
   process with different households joining.
5. **Eligibility is a rule chosen for the simulation**, not a Bazaro business rule.

## 7. Data dictionary — synthetic tables

### `bazaro_plus_membership_SYNTHETIC` (one row per real household)

| Column | Type | Meaning |
|---|---|---|
| customer_id | int64 | Real dunnhumby household key (FK to `dim_customer`) |
| first_eligible_day | Int64 | First weekly check at which the household was eligible; empty if never |
| signup_check_day | Int64 | Weekly check at which it decided to join; empty if it never joined |
| signup_day | Int64 | Synthetic signup day, 120 to 711; empty if it never joined |
| cancel_day | Int64 | Synthetic cancellation day, after signup and at most 711; empty if active or never joined |
| status_at_end | string | never_eligible, never_joined, active or cancelled, as of day 711 |
| is_synthetic | int8 | Always 1 |
| provenance | string | Always `synthetic_membership_event` |
| generator_version | string | Generator version, for example 2.0.0 |
| seed | int | Random seed used |

### `bazaro_plus_offers_SYNTHETIC` (one row per synthetic offer)

Saved as `data/synthetic/bazaro_plus_offers_SYNTHETIC.parquet`. Offers are an input to the generator
only. No feature reads them.

| Column | Type | Meaning |
|---|---|---|
| customer_id | int64 | Real household key (FK to `dim_customer`) |
| offer_day | int64 | Synthetic offer day: 134, 162, …, every 28 days up to day 711 |
| is_synthetic | int8 | Always 1 |
| provenance | string | Always `synthetic_membership_offer` |
| generator_version | string | Generator version, for example 2.0.0 |
| seed | int | Random seed used |

### `target_b_labels_SYNTHETIC` (one row per eligible non-member per scoring day)

| Column | Type | Meaning |
|---|---|---|
| observation_id | int64 | Row key, joins to the feature matrix |
| customer_id | int64 | Real household key |
| scoring_day | int64 | Scoring date: 120, 148, …, 596 (every 28 days) |
| window_start | int64 | Same as scoring_day |
| window_end | int64 | scoring_day + 90 (exclusive) |
| signup_day | Int64 | Synthetic signup day, if any. Audit only, never a feature |
| label | int8 | 1 if signup_day is in [scoring_day, scoring_day + 90) |
| provenance | string | Always `synthetic_target_b_label` |

### `target_b_features` (real behaviour, as of the scoring day)

There are 37 features. 24 are `cust_` household RFM, premium and discount features and 4 are `hist_` campaign
and redemption history features, all reused from Target A (`docs/features/FEATURE_DICTIONARY.md`). One is
`hist_exposed_last_30`, the number of real campaigns that started in the 30 days before the scoring day. The
other 8 are `demo_` anonymised household classifications.
No membership field is a feature.

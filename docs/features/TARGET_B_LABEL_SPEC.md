# Target B label specification — Bazaro Plus signup within 90 days (SYNTHETIC)

> The labels are **SYNTHETIC** because the membership events are synthetic
> (`docs/synthetic/TARGET_B_SYNTHETIC_ASSUMPTIONS.md`). The households, transactions and features are real.

**Question answered:** at scoring day *s*, will an eligible household that is not yet a member
sign up for Bazaro Plus in the next 90 days?

| Element | Definition |
|---|---|
| Grain | one row per (customer_id, scoring_day) |
| Scoring days | every 28 days from launch: 120, 148, …, 596 (18 dates) |
| Population at *s* | eligible (at least 2 real baskets in [*s* − 90, *s*)) and no synthetic signup before *s* |
| Label | 1 if the synthetic signup day is in [*s*, *s* + 90), else 0 |
| Follow-up | a row exists only if *s* + 89 ≤ 711 (day 624 and later are excluded) |
| Feature cutoff | *s*: features use days < *s* only |
| After joining | the household never re-enters the population, so it cannot join twice |
| Missing record | an error, never an implicit 0 |

Boundary cases, each with a unit test:

- A signup on day *s* itself is positive, because the household was not a member when scored.
- A signup on day *s* + 90 is negative, because the window is half-open.
- A household that joined on day *s* − 1 is not in the population at *s*.

## Chronological split with embargo gaps

Each label looks 90 days ahead, so the folds are separated by gaps. Every training window closes
before the first validation scoring day, and every validation window closes before the first test
scoring day. Rows inside the gaps are dropped (8,691 rows).

| Fold | Scoring days | Last outcome day |
|---|---|--:|
| train | 120 – 316 | 405 |
| valid (early stopping, calibration) | 428, 456 | 545 |
| test (scored once) | 568, 596 | 685 |

Code: `bazaro.evaluation.split.TARGET_B_SPLIT` and `embargo_split`, tested in `tests/models/test_embargo_split.py`.

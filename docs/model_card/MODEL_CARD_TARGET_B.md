# MODEL CARD — Target B: Bazaro Plus membership propensity (SYNTHETIC labels)

> **Read this first.** The labels this model learns are **SYNTHETIC**. They come from a simulated
> membership programme built on the real dunnhumby households and transactions
> (`docs/synthetic/TARGET_B_SYNTHETIC_ASSUMPTIONS.md`). The metrics below show that the pipeline
> can learn a plausible simulated signup process. **They do not measure performance on real
> membership signups.** Target A and Target B results are reported separately and never combined.

**Model:** `target_b_lightgbm_calibrated` (LightGBM + isotonic), version 2, trained 2026-11-22 on
generator v2.0.0 (synthetic offers replace the real-campaign driver, D-21). v1 results are archived in
`reports/archive/v1.1_2026-11-21/`.
**Status:** prototype on synthetic labels; not deployed. Reproduce with `scripts/build_target_b.py`
then `scripts/train_target_b.py`. Full results: `reports/evaluation/target_b_report.md`.

## 1. What the model predicts
For a household that is eligible and not yet a member on scoring day *s*: **P(it joins Bazaro Plus
in [*s*, *s* + 90))** under the simulated programme. Label rules: `docs/features/TARGET_B_LABEL_SPEC.md`.

## 2. Intended use
- To demonstrate that the membership half of the engine works end to end: eligibility, labels,
  leakage-safe features, chronological evaluation, calibration and scoring.
- To serve as a template to retrain unchanged once real membership events exist.

### Not intended for
- Any claim about real Bazaro customers or real signup rates.
- Budget or campaign decisions.

## 3. Data and provenance
| Layer | Provenance |
|---|---|
| Households, transactions | real (dunnhumby) |
| Campaign exposures | real (dunnhumby); model features only, not used by the generator |
| Membership offers, membership events, labels | **SYNTHETIC** (generator v2.0.0, seed 20261121) |
| Features | real behaviour as of the scoring day (37 features, no membership field) |

## 4. Evaluation protocol
Chronological split with 90-day embargo gaps: train on scoring days 120 to 316, validate on
428 and 456, test on 568 and 596. Early stopping and isotonic calibration use the validation fold.
Because the test fold has only 176 positive rows from 116 households, 95% intervals come from 500
household-cluster bootstrap replicates.

## 5. Results (test fold, synthetic labels)

| Model | PR-AUC | ÷ base rate | ROC-AUC | Top-decile lift | ECE | PR-AUC 95% CI |
|---|--:|--:|--:|--:|--:|---|
| dummy (prior rate) | 0.071 | 1.00× | 0.500 | n/a | 0.039 | — |
| rule: rank by real 90-day spend | 0.101 | 1.42× | 0.616 | 1.70× | n/a | 0.076–0.138 |
| logistic regression (calibrated) | 0.102 | 1.44× | 0.584 | 2.27× | 0.029 | 0.078–0.139 |
| **LightGBM (calibrated)** | **0.126** | **1.78×** | **0.650** | **2.21×** | **0.010** | 0.093–0.170 |

The base rate is 7.1%. With one row per household, the top-decile lifts are 2.36× (LightGBM) and
2.79× (logistic). The dummy model has no meaningful lift, because all its scores tie.

**Reading.** LightGBM has the best PR-AUC, ROC-AUC and calibration. On top-decile lift it ties the
logistic model, and every interval overlaps, so on 116 positive households no learner is clearly
best. All learners beat the prior rate.

**Why these scores are lower than v1 (2.52×, lift 3.55×).** In v1 the generator raised signups
after real campaign exposures, and the model had a real-exposure feature (`hist_exposed_last_30`),
so it could see one of the generator's own drivers. Generator v2 replaces that driver with random,
synthetic offers that no feature records. The drop removes an artefact rather than a real signal.
Scores are also far below Target A's by design: the hidden household taste (standard deviation 0.8)
and the random offers are invisible to every feature, and the launch boost and sign-up drive shift
the base rate over time.

## 6. Does the model find what the generator used?
The top features by gain are `cust_n_baskets_90` (24%) and `cust_coupon_line_share_365` (17%).
These correspond to the generator's frequency and coupon-share drivers. Coupon discount share,
tenure and premium spend follow. Recovering the planted drivers is the evidence that the pipeline learns
what is in the data. It is the main thing this model can show.

## 7. Limitations
1. Synthetic labels: every limitation in section 6 of the assumptions document applies.
2. The features overlap with the generator's inputs by design, so these scores are not a forecast of real performance.
3. Small test fold: two scoring days and 116 positive households.
4. One simulation seed so far; a multi-seed sensitivity is planned (backlog P1-03).

## 8. Privacy
The same household keys as Target A, which are anonymised integers. No names or contact data
exist. The synthetic layer adds no personal data. See `docs/governance/DPDP_GOVERNANCE_NOTE.md`.

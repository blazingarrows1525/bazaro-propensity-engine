# MODEL CARD — Target B: Bazaro Plus membership propensity (SYNTHETIC labels)

> **Read this first.** The labels this model learns are **SYNTHETIC**. They come from a simulated
> membership programme built on the real dunnhumby households and transactions
> (`docs/synthetic/TARGET_B_SYNTHETIC_ASSUMPTIONS.md`). The metrics below show that the pipeline
> can learn a plausible simulated signup process. **They do not measure performance on real
> membership signups.** Target A and Target B results are reported separately and never combined.

**Model:** `target_b_lightgbm_calibrated` (LightGBM + isotonic), version 1, trained 2026-11-21.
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
| Households, transactions, campaign exposures | real (dunnhumby) |
| Membership events, labels | **SYNTHETIC** (generator v1.0.0, seed 20261121) |
| Features | real behaviour as of the scoring day (37 features, no membership field) |

## 4. Evaluation protocol
Chronological split with 90-day embargo gaps: train on scoring days 120 to 316, validate on
428 and 456, test on 568 and 596. Early stopping and isotonic calibration use the validation fold.
The test fold was scored once. Because the test fold has only 180 positive rows from 119
households, 95% intervals come from 500 household-cluster bootstrap replicates.

## 5. Results (test fold, synthetic labels)

| Model | PR-AUC | ÷ base rate | ROC-AUC | Top-decile lift | ECE | PR-AUC 95% CI |
|---|--:|--:|--:|--:|--:|---|
| dummy (prior rate) | 0.071 | 1.00× | 0.500 | n/a | 0.033 | — |
| rule: rank by real 90-day spend | 0.125 | 1.76× | 0.658 | 2.22× | n/a | 0.090–0.174 |
| logistic regression (calibrated) | 0.129 | 1.82× | 0.626 | 2.72× | 0.026 | 0.095–0.181 |
| **LightGBM (calibrated)** | **0.179** | **2.52×** | **0.709** | **3.55×** | **0.016** | 0.130–0.241 |

The base rate is 7.1%. With one row per household, LightGBM's top-decile lift is 3.43×. The
dummy model has no meaningful lift, because all its scores tie.

**Reading.** LightGBM beats the simple spend rule and the logistic baseline. Its intervals
overlap the logistic model's, so that margin is suggestive rather than firm on 119 positive
households. The scores are much lower than Target A's for two reasons that come from the
design: the hidden household taste term (standard deviation 0.8) is invisible to every feature,
and the launch boost and sign-up drive shift the base rate over time.

## 6. Does the model find what the generator used?
The top features by gain are `cust_n_baskets_90` (35%) and `cust_coupon_line_share_365` (25%).
These correspond to the generator's frequency and coupon-share drivers. Tenure, discount shares
and premium lines follow. Recovering the planted drivers is the evidence that the pipeline learns
what is in the data. It is the main thing this model can show.

## 7. Limitations
1. Synthetic labels: every limitation in section 6 of the assumptions document applies.
2. The features overlap with the generator's inputs by design, so these scores are not a forecast of real performance.
3. Small test fold: two scoring days and 119 positive households.
4. One simulation seed.

## 8. Privacy
The same household keys as Target A, which are anonymised integers. No names or contact data
exist. The synthetic layer adds no personal data. See `docs/governance/DPDP_GOVERNANCE_NOTE.md`.

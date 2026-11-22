# MODEL CARD — Target A: Premium Trade-Up Propensity

> **Model:** `lightgbm_calibrated` (LightGBM + isotonic calibration), version 2.0 — retrained 2026-11-22
> in Docker with label definition v2 (half-open 30-day window, D-20) and a purged split (D-22).
> v1.1 results are archived in `reports/archive/v1.1_2026-11-21/`.
> **Status:** prototype, evaluated on an out-of-time test fold of real data; not deployed.
> Every number here is reproducible from `scripts/train_gbm.py` and `scripts/explain_model.py`
> (`reports/evaluation/gbm_report.md`, `reports/evaluation/model_evaluation.md`).

## 1. What the model predicts
For a household that has just been exposed to a coupon campaign, and for each product category
the campaign promotes with at least one private-label (premium) coupon:

**P(the household buys ≥ 1 private-label product in that category within 30 days of exposure),**
the window being the 30 days `[exposure_day, exposure_day + 30)`.

Observation grain: `(customer_id, campaign_id, target_commodity)`; features are computed strictly
from data *before* the exposure day (`docs/features/FEATURE_DICTIONARY.md`); the label is read from
actual transactions in the 30-day window (`docs/features/TARGET_A_LABEL_SPEC.md`).

## 2. Intended use
- **Rank** exposed households × categories for premium-coupon targeting, budget-constrained to the
  top deciles. On the test fold the top decile holds 64 % of all conversions at a 42 % hit rate.
- **Estimate** expected conversion rates per segment (the output is calibrated: ECE 0.003).

### Not intended for
- **Causal / incremental claims.** This is propensity, not uplift. A high score means the household
  is likely to buy premium in that category — most often because it *already does*. It does not say
  the coupon caused anything. Incremental margin requires a treatment/control design. The X5 uplift
  module measured this on a real randomised campaign: ranking by propensity did no better than random
  at finding customers the campaign moved, while an uplift model doubled the effect in its top 30%
  (`docs/uplift/UPLIFT_MODULE.md`). Any margin projection from this model must be labelled
  *scenario-estimated* (brief rule 9).
- Individual-level decisions with adverse consequences (pricing, exclusion from offers).
- Target B (membership conversion), which has its own model card on SYNTHETIC labels
  (`docs/model_card/MODEL_CARD_TARGET_B.md`). The two targets are never combined.
- **TypeB and TypeC campaigns.** 97.6% of the test observations come from one TypeA wave, so the
  test gives little evidence about other campaign types. The model is not claimed to generalise
  equally to them.

## 3. Data
| | |
|---|---|
| Source | dunnhumby *The Complete Journey* (real, licensed for research; 2,500 households, 711 days, 2.6 M lines, 30 campaigns) via the canonical DB (`scripts/build_canonical_db.py`, 23/23 integrity checks) |
| Premium definition | `BRAND = Private` (13,816 products): a **store-brand** flag, not proof of premium positioning. Price-based alternatives B and C are compared in section 7; changing the official label awaits owner/mentor approval (D-23). |
| Observations | 408,404 (19 campaign start days; 4 large TypeA waves dominate) |
| Positive rate | 7.48 % overall; 9.1 % train → 6.9 % valid → 6.6 % test (drifts down) |
| Known gaps | no calendar dates (relative days); US grocer in USD; TypeA coupon receipt not individually identifiable (exposure is campaign-level); only 801 households have demographics |

## 4. Features (62, six families)
`cust_` RFM/premium habit/discount sensitivity · `cc_` household history in the target category ·
`comm_` category-level premium share and buyer count · `hist_` prior campaigns/redemptions ·
`camp_` what the campaign offers · `demo_` anonymised household classifications.
NaN is kept informative (41 % of observations have no history in the category). Leakage-safety is
proven by unit tests and a real-data future-perturbation audit (`reports/features/leakage_audit.json`).

## 5. Training & evaluation protocol
- **Purged chronological split on campaign start day:** train ≤ 477 · valid 504–575 · test > 575.
  A row trains or calibrates only if its outcome window has closed before the next fold's first
  scoring day, so 510 training rows (cutoff 477, 180 positives) and 202 validation rows (cutoff 575,
  5 positives) are purged. Retained: train 122,209 · valid 139,157 · test 146,326. Whole campaign
  waves stay on one side of each boundary.
- **Early stopping** (PR-AUC, patience 100 → 115 trees) and **isotonic calibration** both use the
  validation fold only.
- **Test-fold usage, disclosed in full.** No model, feature, threshold or definition has been chosen
  from test-fold numbers. The test fold has been *scored* by these runs: v1 (2026-11-16, first
  evaluation); the 2026-11-21 premium sensitivity (since replaced by a validation-only comparison);
  v1.1 after the coupon-bridge fix; the rolling-origin origin at day 587; and this v2.0 run after the
  window and split corrections. Each re-score followed a data or protocol correction, not a
  performance search. It is therefore not an untouched holdout in the strict sense. The rolling-origin
  results at days 412 and 504 give independent evidence.
- LightGBM: `num_leaves 31, min_child_samples 200, lr 0.03, λ₂ 10, cat_l2 10, cat_smooth 50,
  feature/bagging fraction 0.8, seed 42` (`docs/models/GBM_MODEL.md`).

## 6. Results (test fold, out-of-time)

| Metric | Brief target | dummy | logistic (cal.) | **LightGBM (cal.)** |
|---|---|--:|--:|--:|
| Base rate | — | 0.066 | 0.066 | 0.066 |
| PR-AUC | — | 0.066 | 0.533 | **0.552** |
| PR-AUC ÷ base rate | ≥ 4× | 1.0× | 8.12× | **8.40×** ✅ |
| Top-decile lift | ≥ 3× | 1.0× | 6.32× | **6.43×** ✅ |
| ECE (10 equal-width bins) | ≤ 0.02 | 0.025 | 0.012 | **0.003** ✅ |
| ROC-AUC | — | 0.500 | 0.906 | **0.913** |

PR-AUC ÷ base rate cannot exceed 1 ÷ base rate (about 15× here), so 8.4× means the model captures a
little over half of the achievable precision-recall area. v1.1 gave 8.34×, 6.42× and 0.003 under the
inclusive window and unpurged split: the corrections changed the third decimal place, not the conclusions.

Decile view: decile 1 captures 64 % of positives, deciles 1–2 capture 82 %, deciles 1–3 capture 90 %
(`reports/figures/model/01_lift_and_capture.png`). Reliability is on the diagonal in every bin
(`02_pr_and_reliability.png`).

### Segments (calibrated LightGBM, test)
| Segment | n | Base rate | PR-AUC | Lift | ECE |
|---|--:|--:|--:|--:|--:|
| Prior premium buyers in the category | 44,461 | 19.3 % | 0.601 | 3.72× | 0.008 |
| New-to-premium in the category | 101,865 | 1.0 % | 0.032 | 3.72× | 0.001 |
| Earliest exposure per (household, category) only | 33,746 | 5.8 % | 0.417 | 5.90× | 0.009 |
| TypeA campaigns | 142,758 | 6.5 % | 0.544 | 6.39× | 0.003 |
| TypeB campaigns (small) | 3,568 | 9.1 % | 0.745 | 7.17× | 0.011 |

## 7. What drives the score (SHAP, 20k-row test sample)
SHAP values measure how the model attributes each score to its inputs; they are not causal effects.
Four features carry ~58 % of mean |SHAP|: `comm_premium_spend_share_365` and `comm_n_buyers_365`
(*is this a category where people buy private label at all*), `cc_premium_lines_ever` and
`cc_premium_recency_days` (*has this household bought private label here, and how recently*).
Direction (beeswarm): more and more-recent premium history in the category → higher; categories with
little premium share → lower. Demographics are near-zero. Local explanations for a top-scored and a
bottom-scored real observation are in `reports/evaluation/model_evaluation.md`.

Reading: much of the *across-category* ranking is "which categories convert", while the
*within-category* ranking is "which households are habitual premium buyers". Both are legitimate
as-of history; neither is causal.

### Rolling-origin check (real data)
The final test is unchanged. In addition, the model was retrained at earlier origins, using only
observations whose outcome window `[cutoff, cutoff + 30)` closed before the origin,
with fixed settings and calibration fitted inside the training window
(`reports/evaluation/rolling_origin_target_a.md`, figure `06_rolling_origin.png`).

| Origin | Train rows | Eval rows | LightGBM PR-AUC ÷ base | LightGBM lift | LightGBM ECE | Logistic ECE |
|--:|--:|--:|--:|--:|--:|--:|
| 412 | 24,758 | 97,961 | 6.61× | 5.94× | 0.020 | 0.057 |
| 504 | 122,209 | 139,359 | 8.25× | 6.55× | 0.003 | 0.007 |
| 587 | 261,876 | 146,326 | 8.49× | 6.48× | 0.004 | 0.010 |

Ranking is stable across waves, and LightGBM beats the logistic baseline at every origin. Calibration
is not stable when history is short. At origin 412, with two earlier waves, the model over-predicts
(mean 0.108 against an observed 0.088), and its ECE of 0.0200 misses the 0.02 target by a hair. The report also breaks
results down by wave, campaign type, and new versus habitual buyers.

### Premium definition comparison (real data, validation fold only)
Private label is not the same as premium. Classification v2 (`src/bazaro/features/premium_tier.py`)
keeps three definitions apart: **A** private label; **B** the top unit-price tier of each
sub-commodity across all brands; **C** private-label products in the top unit-price tier among
private-label products. Unit prices use parsed pack sizes; prices come from days 1–223 only; products
that cannot be classified are UNKNOWN, not non-premium (`reports/evaluation/premium_tier_sensitivity.md`).

C at the top third gives 214,998 observations in 89 categories with 4,753 positives (2.2 %); its
positives are a strict subset of A's. A locked LightGBM learns every definition on the validation fold
(top-decile lift 6.2–7.3×), so the choice cannot rest on model scores. The test fold was not used.
About 30 % of purchase lines fall on products that cannot be price-classified, mostly because they
were not sold in the reference period. **This card keeps A as the official label, read as store-brand
trade-up, until the owner/mentor decides (D-23).**

## 8. Limitations and risks
1. **Propensity ≠ uplift** (above). The score will put existing premium buyers first — the group
   least likely to need a coupon. Use it for ranking and expected-rate estimation only.
2. **Few distinct campaigns.** 19 cutoff days; the test fold is 97.6 % one TypeA wave. Metrics are
   consistent across folds and segments, but they describe this dataset's campaign structure.
3. **Base-rate drift** across time (9.1 % → 6.6 %). Calibration must be refreshed on recent data
   before any reuse; retrain per campaign wave.
4. **Campaign-level exposure** for TypeA; a household may not have received every coupon counted.
5. **Not tuned.** One parameter set; no hyperparameter search was run. Gains over the linear
   baseline are modest in ranking (+0.02 PR-AUC) and large in calibration.
6. **Premium is a definitional choice.** The official label is a private-label (store-brand)
   purchase. A price-tier definition behaves similarly (see above) but picks out different purchases.
7. **Transfer to Bazaro (Indian grocer)** is untested: product mix, premium definition, currency and
   seasonality differ. The *pipeline* transfers; the *numbers* do not.

## 9. Privacy & governance
Household keys are anonymised integers; demographics are the dataset's own anonymised groups
(`classification_1..5`) — no names, addresses, ages or incomes exist in the data. Raw data, the
canonical DB and trained models are gitignored; only aggregate reports and 50-row inspection
samples are committed. No synthetic data was used anywhere.

## 10. Reproduce
```
python -I scripts/build_canonical_db.py
python -I scripts/build_target_a_labels.py <csv_dir>
python -I scripts/build_features.py
python -I scripts/train_baselines.py
python -I scripts/train_gbm.py
python -I scripts/explain_model.py
python -I scripts/rolling_origin_target_a.py
python -I scripts/premium_tier_sensitivity.py
python -m pytest
```

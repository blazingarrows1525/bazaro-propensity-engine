# MODEL CARD — Target A: Premium Trade-Up Propensity

> **Model:** `lightgbm_calibrated` (LightGBM + isotonic calibration), version 1 — trained 2026-11-16.
> **Status:** prototype, evaluated on an out-of-time test fold of real data; not deployed.
> Every number here is reproducible from `scripts/train_gbm.py` and `scripts/explain_model.py`
> (`reports/evaluation/gbm_report.md`, `reports/evaluation/model_evaluation.md`).

## 1. What the model predicts
For a household that has just been exposed to a coupon campaign, and for each product category
the campaign promotes with at least one private-label (premium) coupon:

**P(the household buys ≥ 1 private-label product in that category within 30 days of exposure).**

Observation grain: `(customer_id, campaign_id, target_commodity)`; features are computed strictly
from data *before* the exposure day (`docs/features/FEATURE_DICTIONARY.md`); the label is read from
actual transactions in the 30-day window (`docs/features/TARGET_A_LABEL_SPEC.md`).

## 2. Intended use
- **Rank** exposed households × categories for premium-coupon targeting, budget-constrained to the
  top deciles. On the test fold the top decile holds 64 % of all conversions at a 43 % hit rate.
- **Estimate** expected conversion rates per segment (the output is calibrated: ECE 0.003).

### Not intended for
- **Causal / incremental claims.** This is propensity, not uplift. A high score means the household
  is likely to buy premium in that category — most often because it *already does*. It does not say
  the coupon caused anything. Incremental margin requires a treatment/control design (the X5 uplift
  module); any margin projection from this model must be labelled *scenario-estimated* (brief rule 9).
- Individual-level decisions with adverse consequences (pricing, exclusion from offers).
- Target B (membership conversion) — a different label; no real data yet (blocked).

## 3. Data
| | |
|---|---|
| Source | dunnhumby *The Complete Journey* (real, licensed for research; 2,500 households, 711 days, 2.6 M lines, 30 campaigns) via the canonical DB (`scripts/build_canonical_db.py`, 20/20 integrity checks) |
| Premium definition | `BRAND = Private` (13,816 products) — auditable, no proxy |
| Observations | 408,404 (19 campaign start days; 4 large TypeA waves dominate) |
| Positive rate | 7.62 % overall; 9.4 % train → 7.1 % valid → 6.7 % test (drifts down) |
| Known gaps | no calendar dates (relative days); US grocer in USD; TypeA coupon receipt not individually identifiable (exposure is campaign-level); only 801 households have demographics |

## 4. Features (62, six families)
`cust_` RFM/premium habit/discount sensitivity · `cc_` household history in the target category ·
`comm_` category-level premium share and buyer count · `hist_` prior campaigns/redemptions ·
`camp_` what the campaign offers · `demo_` anonymised household classifications.
NaN is kept informative (41 % of observations have no history in the category). Leakage-safety is
proven by unit tests and a real-data future-perturbation audit (`reports/features/leakage_audit.json`).

## 5. Training & evaluation protocol
- **Chronological split on campaign start day:** train ≤ 477 (122,719) · valid 504–575 (139,359) ·
  test > 575 (146,326). Whole campaign waves stay on one side of each boundary.
- **Early stopping** (PR-AUC, patience 100 → 208 trees) and **isotonic calibration** both use the
  validation fold only. The test fold was scored exactly once.
- LightGBM: `num_leaves 31, min_child_samples 200, lr 0.03, λ₂ 10, cat_l2 10, cat_smooth 50,
  feature/bagging fraction 0.8, seed 42` (`docs/models/GBM_MODEL.md`).

## 6. Results (test fold, out-of-time)

| Metric | Brief target | dummy | logistic (cal.) | **LightGBM (cal.)** |
|---|---|--:|--:|--:|
| PR-AUC | — | 0.067 | 0.537 | **0.558** |
| PR-AUC ÷ base rate | ≥ 4× | 1.0× | 8.05× | **8.36×** ✅ |
| Top-decile lift | ≥ 3× | 1.0× | 6.31× | **6.43×** ✅ |
| ECE (10 bins) | ≤ 0.02 | 0.027 | 0.013 | **0.003** ✅ |
| ROC-AUC | — | 0.500 | 0.906 | **0.914** |

Decile view: decile 1 captures 64 % of positives, deciles 1–2 capture 82 %, deciles 1–3 capture 90 %
(`reports/figures/model/01_lift_and_capture.png`). Reliability is on the diagonal in every bin
(`02_pr_and_reliability.png`).

### Segments (calibrated LightGBM, test)
| Segment | n | Base rate | PR-AUC | Lift | ECE |
|---|--:|--:|--:|--:|--:|
| Prior premium buyers in the category | 44,461 | 19.6 % | 0.608 | 3.70× | 0.008 |
| New-to-premium in the category | 101,865 | 1.0 % | 0.032 | 3.62× | 0.001 |
| Earliest exposure per (household, category) only | 33,746 | 5.9 % | 0.425 | 5.86× | 0.008 |
| TypeA campaigns | 142,758 | 6.6 % | 0.550 | 6.39× | 0.003 |
| TypeB campaigns | 3,568 | 9.3 % | 0.750 | 7.21× | 0.009 |

## 7. What drives the score (SHAP, 20k-row test sample)
Four features carry ~55 % of mean |SHAP|: `comm_premium_spend_share_365` and `comm_n_buyers_365`
(*is this a category where people buy private label at all*), `cc_premium_lines_ever` and
`cc_premium_recency_days` (*has this household bought private label here, and how recently*).
Direction (beeswarm): more and more-recent premium history in the category → higher; categories with
little premium share → lower. Demographics are near-zero. Local explanations for a top-scored and a
bottom-scored real observation are in `reports/evaluation/model_evaluation.md`.

Reading: much of the *across-category* ranking is "which categories convert", while the
*within-category* ranking is "which households are habitual premium buyers". Both are legitimate
as-of history; neither is causal.

## 8. Limitations and risks
1. **Propensity ≠ uplift** (above). The score will put existing premium buyers first — the group
   least likely to need a coupon. Use it for ranking and expected-rate estimation only.
2. **Few distinct campaigns.** 19 cutoff days; the test fold is 97.6 % one TypeA wave. Metrics are
   consistent across folds and segments, but they describe this dataset's campaign structure.
3. **Base-rate drift** across time (9.4 % → 6.7 %). Calibration must be refreshed on recent data
   before any reuse; retrain per campaign wave.
4. **Campaign-level exposure** for TypeA; a household may not have received every coupon counted.
5. **Not tuned.** One parameter set; no hyperparameter search was run. Gains over the linear
   baseline are modest in ranking (+0.02 PR-AUC) and large in calibration.
6. **Transfer to Bazaro (Indian grocer)** is untested: product mix, premium definition, currency and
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
python -m pytest          # 53 tests
```

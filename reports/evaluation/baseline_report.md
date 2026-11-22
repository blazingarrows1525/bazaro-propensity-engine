# Target A — Baseline Models (Day 12)

> Real dunnhumby data, chronological split on campaign start day. Calibration fitted on the validation fold only. Definitions: `src/bazaro/evaluation/metrics.py`; design: `docs/models/BASELINE_MODELS.md`.

## Split

| Fold | Cutoff days | Campaigns | n | Positives | Base rate |
|---|---|--:|--:|--:|--:|
| train | 224–463 | 11 | 122,209 | 11,093 | 0.0908 |
| valid | 504–531 | 2 | 139,157 | 9,666 | 0.0695 |
| test | 587–659 | 5 | 146,326 | 9,604 | 0.0656 |

Purged so every label window closes before the next fold starts: 510 training rows (cutoffs [477]) and 202 validation rows (cutoffs [575]) removed; no test rows removed.

Inputs: 54 numeric + 8 categorical features (campaign_type, demo_classification_1, demo_classification_2, demo_classification_3, demo_classification_4, demo_classification_5, demo_homeowner, demo_kid_category).

## Test-set results (out-of-time)

| Model / slice | n | Base rate | PR-AUC | PR-AUC ÷ base | ROC-AUC | Top-decile lift | ECE |
|---|--:|--:|--:|--:|--:|--:|--:|
| dummy_prior | 146,326 | 0.0656 | 0.0656 | 1.00x | 0.5000 | 1.00x | 0.0251 |
| logistic_regression | 146,326 | 0.0656 | 0.5420 | 8.26x | 0.9066 | 6.33x | 0.0131 |
| logistic_regression_calibrated | 146,326 | 0.0656 | 0.5332 | 8.12x | 0.9062 | 6.32x | 0.0120 |

## Validation-fold results

| Model / slice | n | Base rate | PR-AUC | PR-AUC ÷ base | ROC-AUC | Top-decile lift | ECE |
|---|--:|--:|--:|--:|--:|--:|--:|
| dummy_prior | 139,157 | 0.0695 | 0.0695 | 1.00x | 0.5000 | 0.98x | 0.0213 |
| logistic_regression | 139,157 | 0.0695 | 0.5654 | 8.14x | 0.9107 | 6.40x | 0.0030 |
| logistic_regression_calibrated (in-sample for calibrator) | 139,157 | 0.0695 | 0.5581 | 8.03x | 0.9113 | 6.40x | 0.0000 |

## Verdict vs brief targets (calibrated LR, test)

| Metric | Value | Target | Met |
|---|--:|--:|---|
| top_decile_lift | 6.3222 | ≥ 3.0 | ✅ |
| pr_auc_over_base_rate | 8.1245 | ≥ 4.0 | ✅ |
| ece | 0.0120 | ≤ 0.02 | ✅ |

## Test segments (calibrated LR)

| Model / slice | n | Base rate | PR-AUC | PR-AUC ÷ base | ROC-AUC | Top-decile lift | ECE |
|---|--:|--:|--:|--:|--:|--:|--:|
| prior_premium_buyers | 44,461 | 0.1930 | 0.5817 | 3.01x | 0.8092 | 3.62x | 0.0332 |
| new_to_premium_in_commodity | 101,865 | 0.0101 | 0.0262 | 2.60x | 0.7418 | 3.10x | 0.0028 |
| earliest_in_group_only | 33,746 | 0.0579 | 0.3976 | 6.86x | 0.8844 | 5.67x | 0.0171 |
| campaign_TypeA | 142,758 | 0.0650 | 0.5256 | 8.09x | 0.9048 | 6.29x | 0.0118 |
| campaign_TypeB | 3,568 | 0.0911 | 0.7291 | 8.00x | 0.9462 | 7.13x | 0.0212 |

## Largest logistic coefficients (standardised inputs)

| Feature | Coef |
|---|--:|
| `num__missingindicator_cc_premium_recency_days` | -0.621 |
| `cat__demo_classification_3_Level10` | -0.616 |
| `cat__campaign_type_TypeB` | -0.571 |
| `num__cc_premium_lines_ever` | +0.473 |
| `num__comm_n_buyers_365` | +0.438 |
| `cat__demo_homeowner_Probable Renter` | +0.426 |
| `num__cc_n_lines_365` | -0.355 |
| `cat__demo_classification_3_Level11` | +0.352 |
| `num__comm_premium_spend_share_365` | +0.321 |
| `num__cc_n_baskets_365` | +0.292 |
| `cat__demo_homeowner_Probable Owner` | -0.290 |
| `num__cust_spend_90` | -0.253 |
| `cat__demo_classification_1_Age Group1` | -0.235 |
| `num__cust_spend_365` | +0.231 |
| `cat__demo_classification_4_4` | -0.223 |
| `cat__demo_classification_4_2` | +0.212 |
| `cat__campaign_type_TypeC` | +0.211 |
| `num__cust_n_baskets_90` | +0.207 |
| `num__cc_premium_recency_days` | -0.201 |
| `num__cust_premium_lines_90` | +0.198 |
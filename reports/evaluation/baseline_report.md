# Target A — Baseline Models (Day 12)

> Real dunnhumby data, chronological split on campaign start day. Calibration fitted on the validation fold only. Definitions: `src/bazaro/evaluation/metrics.py`; design: `docs/models/BASELINE_MODELS.md`.

## Split

| Fold | Cutoff days | Campaigns | n | Positives | Base rate |
|---|---|--:|--:|--:|--:|
| train | 224–477 | 12 | 122,719 | 11,504 | 0.0937 |
| valid | 504–575 | 3 | 139,359 | 9,859 | 0.0707 |
| test | 587–659 | 5 | 146,326 | 9,766 | 0.0667 |

Inputs: 54 numeric + 8 categorical features (campaign_type, demo_classification_1, demo_classification_2, demo_classification_3, demo_classification_4, demo_classification_5, demo_homeowner, demo_kid_category).

## Test-set results (out-of-time)

| Model / slice | n | Base rate | PR-AUC | PR-AUC ÷ base | ROC-AUC | Top-decile lift | ECE |
|---|--:|--:|--:|--:|--:|--:|--:|
| dummy_prior | 146,326 | 0.0667 | 0.0667 | 1.00x | 0.5000 | 1.00x | 0.0270 |
| logistic_regression | 146,326 | 0.0667 | 0.5463 | 8.19x | 0.9065 | 6.31x | 0.0142 |
| logistic_regression_calibrated | 146,326 | 0.0667 | 0.5372 | 8.05x | 0.9062 | 6.31x | 0.0130 |

## Validation-fold results

| Model / slice | n | Base rate | PR-AUC | PR-AUC ÷ base | ROC-AUC | Top-decile lift | ECE |
|---|--:|--:|--:|--:|--:|--:|--:|
| dummy_prior | 139,359 | 0.0707 | 0.0707 | 1.00x | 0.5000 | 0.98x | 0.0230 |
| logistic_regression | 139,359 | 0.0707 | 0.5686 | 8.04x | 0.9108 | 6.38x | 0.0029 |
| logistic_regression_calibrated (in-sample for calibrator) | 139,359 | 0.0707 | 0.5606 | 7.92x | 0.9113 | 6.39x | 0.0000 |

## Verdict vs brief targets (calibrated LR, test)

| Metric | Value | Target | Met |
|---|--:|--:|---|
| top_decile_lift | 6.3095 | ≥ 3.0 | ✅ |
| pr_auc_over_base_rate | 8.0484 | ≥ 4.0 | ✅ |
| ece | 0.0130 | ≤ 0.02 | ✅ |

## Test segments (calibrated LR)

| Model / slice | n | Base rate | PR-AUC | PR-AUC ÷ base | ROC-AUC | Top-decile lift | ECE |
|---|--:|--:|--:|--:|--:|--:|--:|
| prior_premium_buyers | 44,461 | 0.1961 | 0.5860 | 2.99x | 0.8095 | 3.60x | 0.0357 |
| new_to_premium_in_commodity | 101,865 | 0.0103 | 0.0263 | 2.56x | 0.7411 | 3.13x | 0.0031 |
| earliest_in_group_only | 33,746 | 0.0589 | 0.4048 | 6.87x | 0.8846 | 5.67x | 0.0174 |
| campaign_TypeA | 142,758 | 0.0661 | 0.5295 | 8.01x | 0.9049 | 6.28x | 0.0128 |
| campaign_TypeB | 3,568 | 0.0925 | 0.7296 | 7.89x | 0.9421 | 7.09x | 0.0209 |

## Largest logistic coefficients (standardised inputs)

| Feature | Coef |
|---|--:|
| `num__missingindicator_cc_premium_recency_days` | -0.615 |
| `cat__demo_classification_3_Level10` | -0.527 |
| `num__cc_premium_lines_ever` | +0.495 |
| `num__comm_n_buyers_365` | +0.449 |
| `cat__demo_homeowner_Probable Renter` | +0.399 |
| `cat__campaign_type_TypeB` | -0.388 |
| `num__comm_premium_spend_share_365` | +0.319 |
| `cat__demo_classification_3_Level11` | +0.315 |
| `cat__demo_homeowner_Probable Owner` | -0.282 |
| `num__cc_n_lines_365` | -0.281 |
| `num__cust_spend_365` | +0.271 |
| `num__cc_n_baskets_365` | +0.270 |
| `cat__demo_classification_4_2` | +0.249 |
| `num__cust_spend_90` | -0.247 |
| `cat__demo_classification_4_4` | -0.243 |
| `cat__campaign_type_TypeC` | +0.229 |
| `num__cust_n_baskets_90` | +0.212 |
| `num__cust_premium_lines_90` | +0.207 |
| `num__cc_premium_recency_days` | -0.196 |
| `cat__demo_kid_category_None/Unknown` | -0.178 |
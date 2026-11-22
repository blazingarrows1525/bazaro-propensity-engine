# Target A — LightGBM vs Baselines (Day 13)

> Real dunnhumby data, same chronological split and metric code as Day 12. Early stopping and isotonic calibration use the validation fold only; the test fold is untouched until final scoring. Design: `docs/models/GBM_MODEL.md`.

LightGBM: best iteration 171 (early stopping on valid, PR-AUC), fit 4.0s, params `num_leaves=31, lr=0.03, min_child_samples=200, lambda_l2=10.0`.

## Test-set comparison (out-of-time)

| Model / slice | n | Base rate | PR-AUC | PR-AUC ÷ base | ROC-AUC | Top-decile lift | ECE |
|---|--:|--:|--:|--:|--:|--:|--:|
| dummy_prior | 146,326 | 0.0667 | 0.0667 | 1.00x | 0.5000 | 1.00x | 0.0270 |
| logistic_regression_calibrated | 146,326 | 0.0667 | 0.5370 | 8.05x | 0.9062 | 6.31x | 0.0121 |
| lightgbm | 146,326 | 0.0667 | 0.5665 | 8.49x | 0.9138 | 6.43x | 0.0058 |
| lightgbm_calibrated | 146,326 | 0.0667 | 0.5564 | 8.34x | 0.9136 | 6.42x | 0.0028 |

## Verdict vs brief targets (calibrated LightGBM, test)

| Metric | Value | Target | Met |
|---|--:|--:|---|
| top_decile_lift | 6.4242 | ≥ 3.0 | ✅ |
| pr_auc_over_base_rate | 8.3360 | ≥ 4.0 | ✅ |
| ece | 0.0028 | ≤ 0.02 | ✅ |

## Test segments — calibrated LR vs calibrated LightGBM

| Segment | n | Base rate | LR PR-AUC | LGBM PR-AUC | LR lift | LGBM lift | LR ECE | LGBM ECE |
|---|--:|--:|--:|--:|--:|--:|--:|--:|
| prior_premium_buyers | 44,461 | 0.1961 | 0.5860 | 0.6061 | 3.60x | 3.71x | 0.0336 | 0.0076 |
| new_to_premium_in_commodity | 101,865 | 0.0103 | 0.0261 | 0.0321 | 3.05x | 3.78x | 0.0029 | 0.0008 |
| earliest_in_group_only | 33,746 | 0.0589 | 0.4048 | 0.4256 | 5.67x | 5.85x | 0.0168 | 0.0082 |
| campaign_TypeA | 142,758 | 0.0661 | 0.5293 | 0.5490 | 6.28x | 6.38x | 0.0120 | 0.0028 |
| campaign_TypeB | 3,568 | 0.0925 | 0.7309 | 0.7427 | 7.06x | 7.24x | 0.0196 | 0.0100 |

## Logistic regularisation sweep (C chosen on valid)

| C | valid PR-AUC | test PR-AUC | test lift | test ECE | max |demo coef| | mean |demo coef| |
|--:|--:|--:|--:|--:|--:|--:|
| 0.01 | 0.5685 | 0.5473 | 6.32x | 0.0146 | 0.124 | 0.039 |
| 0.1 | 0.5688 | 0.5468 | 6.31x | 0.0136 | 0.398 | 0.072 |
| 1.0 | 0.5687 | 0.5464 | 6.31x | 0.0129 | 0.535 | 0.090 |

Best C on valid: **0.1**

## LightGBM feature importance (share of total gain, top 25)

| Feature | Gain share |
|---|--:|
| `cc_premium_lines_ever` | 0.525 |
| `cc_premium_recency_days` | 0.189 |
| `comm_premium_spend_share_365` | 0.027 |
| `comm_n_buyers_365` | 0.027 |
| `cc_premium_spend_365` | 0.027 |
| `cc_premium_spend_90` | 0.024 |
| `cc_premium_line_share_ever` | 0.018 |
| `cc_premium_spend_share_365` | 0.015 |
| `cc_n_baskets_365` | 0.011 |
| `cc_n_baskets_90` | 0.011 |
| `cc_recency_days` | 0.010 |
| `cust_premium_lines_90` | 0.009 |
| `cust_tenure_days` | 0.008 |
| `cc_premium_spend_share_90` | 0.005 |
| `cust_avg_basket_value_90` | 0.005 |
| `camp_premium_product_share_in_commodity` | 0.005 |
| `cust_premium_line_share_365` | 0.004 |
| `cust_retail_disc_share_365` | 0.004 |
| `demo_classification_3` | 0.004 |
| `cust_premium_line_share_90` | 0.004 |
| `cust_avg_basket_value_365` | 0.004 |
| `cust_recency_days` | 0.004 |
| `cust_n_baskets_90` | 0.004 |
| `cust_premium_spend_share_365` | 0.004 |
| `cust_spend_90` | 0.004 |

Features with zero gain: 3
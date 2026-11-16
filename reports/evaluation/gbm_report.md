# Target A — LightGBM vs Baselines (Day 13)

> Real dunnhumby data, same chronological split and metric code as Day 12. Early stopping and isotonic calibration use the validation fold only; the test fold is untouched until final scoring. Design: `docs/models/GBM_MODEL.md`.

LightGBM: best iteration 208 (early stopping on valid, PR-AUC), fit 4.1s, params `num_leaves=31, lr=0.03, min_child_samples=200, lambda_l2=10.0`.

## Test-set comparison (out-of-time)

| Model / slice | n | Base rate | PR-AUC | PR-AUC ÷ base | ROC-AUC | Top-decile lift | ECE |
|---|--:|--:|--:|--:|--:|--:|--:|
| dummy_prior | 146,326 | 0.0667 | 0.0667 | 1.00x | 0.5000 | 1.00x | 0.0270 |
| logistic_regression_calibrated | 146,326 | 0.0667 | 0.5372 | 8.05x | 0.9062 | 6.31x | 0.0130 |
| lightgbm | 146,326 | 0.0667 | 0.5662 | 8.48x | 0.9138 | 6.43x | 0.0054 |
| lightgbm_calibrated | 146,326 | 0.0667 | 0.5577 | 8.36x | 0.9136 | 6.43x | 0.0028 |

## Verdict vs brief targets (calibrated LightGBM, test)

| Metric | Value | Target | Met |
|---|--:|--:|---|
| top_decile_lift | 6.4272 | ≥ 3.0 | ✅ |
| pr_auc_over_base_rate | 8.3555 | ≥ 4.0 | ✅ |
| ece | 0.0028 | ≤ 0.02 | ✅ |

## Test segments — calibrated LR vs calibrated LightGBM

| Segment | n | Base rate | LR PR-AUC | LGBM PR-AUC | LR lift | LGBM lift | LR ECE | LGBM ECE |
|---|--:|--:|--:|--:|--:|--:|--:|--:|
| prior_premium_buyers | 44,461 | 0.1961 | 0.5860 | 0.6075 | 3.60x | 3.70x | 0.0357 | 0.0081 |
| new_to_premium_in_commodity | 101,865 | 0.0103 | 0.0263 | 0.0322 | 3.13x | 3.62x | 0.0031 | 0.0006 |
| earliest_in_group_only | 33,746 | 0.0589 | 0.4048 | 0.4250 | 5.67x | 5.86x | 0.0174 | 0.0081 |
| campaign_TypeA | 142,758 | 0.0661 | 0.5295 | 0.5500 | 6.28x | 6.39x | 0.0128 | 0.0027 |
| campaign_TypeB | 3,568 | 0.0925 | 0.7296 | 0.7500 | 7.09x | 7.21x | 0.0209 | 0.0093 |

## Logistic regularisation sweep (C chosen on valid)

| C | valid PR-AUC | test PR-AUC | test lift | test ECE | max |demo coef| | mean |demo coef| |
|--:|--:|--:|--:|--:|--:|--:|
| 0.01 | 0.5683 | 0.5471 | 6.32x | 0.0143 | 0.126 | 0.039 |
| 0.1 | 0.5686 | 0.5466 | 6.32x | 0.0144 | 0.401 | 0.072 |
| 1.0 | 0.5686 | 0.5463 | 6.31x | 0.0142 | 0.527 | 0.091 |

Best C on valid: **0.1**

## LightGBM feature importance (share of total gain, top 25)

| Feature | Gain share |
|---|--:|
| `cc_premium_lines_ever` | 0.513 |
| `cc_premium_recency_days` | 0.185 |
| `comm_premium_spend_share_365` | 0.028 |
| `comm_n_buyers_365` | 0.027 |
| `cc_premium_spend_365` | 0.027 |
| `cc_premium_spend_90` | 0.023 |
| `cc_premium_line_share_ever` | 0.017 |
| `cc_premium_spend_share_365` | 0.015 |
| `cc_n_baskets_90` | 0.012 |
| `cc_n_baskets_365` | 0.011 |
| `cc_recency_days` | 0.011 |
| `cust_premium_lines_90` | 0.010 |
| `cust_tenure_days` | 0.009 |
| `cust_avg_basket_value_90` | 0.006 |
| `cc_premium_spend_share_90` | 0.006 |
| `cust_premium_line_share_90` | 0.005 |
| `cust_premium_line_share_365` | 0.005 |
| `camp_premium_product_share_in_commodity` | 0.005 |
| `cust_retail_disc_share_365` | 0.005 |
| `cust_recency_days` | 0.004 |
| `cust_avg_basket_value_365` | 0.004 |
| `cust_n_baskets_90` | 0.004 |
| `cust_premium_spend_share_365` | 0.004 |
| `cust_spend_90` | 0.004 |
| `cust_premium_spend_90` | 0.004 |

Features with zero gain: 3
# Target A — LightGBM vs Baselines (Day 13)

> Real dunnhumby data, same chronological split and metric code as Day 12. Early stopping and isotonic calibration use the validation fold only; the test fold is untouched until final scoring. Design: `docs/models/GBM_MODEL.md`.

LightGBM: best iteration 115 (early stopping on valid, PR-AUC), fit 4.8s, params `num_leaves=31, lr=0.03, min_child_samples=200, lambda_l2=10.0`.

## Test-set comparison (out-of-time)

| Model / slice | n | Base rate | PR-AUC | PR-AUC ÷ base | ROC-AUC | Top-decile lift | ECE |
|---|--:|--:|--:|--:|--:|--:|--:|
| dummy_prior | 146,326 | 0.0656 | 0.0656 | 1.00x | 0.5000 | 1.00x | 0.0251 |
| logistic_regression_calibrated | 146,326 | 0.0656 | 0.5332 | 8.12x | 0.9062 | 6.32x | 0.0120 |
| lightgbm | 146,326 | 0.0656 | 0.5615 | 8.55x | 0.9130 | 6.46x | 0.0072 |
| lightgbm_calibrated | 146,326 | 0.0656 | 0.5515 | 8.40x | 0.9128 | 6.43x | 0.0031 |

## Verdict vs brief targets (calibrated LightGBM, test)

| Metric | Value | Target | Met |
|---|--:|--:|---|
| top_decile_lift | 6.4336 | ≥ 3.0 | ✅ |
| pr_auc_over_base_rate | 8.4025 | ≥ 4.0 | ✅ |
| ece | 0.0031 | ≤ 0.02 | ✅ |

## Test segments — calibrated LR vs calibrated LightGBM

| Segment | n | Base rate | LR PR-AUC | LGBM PR-AUC | LR lift | LGBM lift | LR ECE | LGBM ECE |
|---|--:|--:|--:|--:|--:|--:|--:|--:|
| prior_premium_buyers | 44,461 | 0.1930 | 0.5817 | 0.6005 | 3.62x | 3.72x | 0.0332 | 0.0080 |
| new_to_premium_in_commodity | 101,865 | 0.0101 | 0.0262 | 0.0319 | 3.10x | 3.72x | 0.0028 | 0.0010 |
| earliest_in_group_only | 33,746 | 0.0579 | 0.3976 | 0.4167 | 5.67x | 5.90x | 0.0171 | 0.0091 |
| campaign_TypeA | 142,758 | 0.0650 | 0.5256 | 0.5439 | 6.29x | 6.39x | 0.0118 | 0.0031 |
| campaign_TypeB | 3,568 | 0.0911 | 0.7291 | 0.7455 | 7.13x | 7.17x | 0.0212 | 0.0107 |

## Logistic regularisation sweep (C chosen on valid)

| C | valid PR-AUC | test PR-AUC | test lift | test ECE | max |demo coef| | mean |demo coef| |
|--:|--:|--:|--:|--:|--:|--:|
| 0.01 | 0.5652 | 0.5431 | 6.33x | 0.0151 | 0.148 | 0.040 |
| 0.1 | 0.5656 | 0.5425 | 6.33x | 0.0139 | 0.454 | 0.074 |
| 1.0 | 0.5654 | 0.5420 | 6.33x | 0.0131 | 0.616 | 0.103 |

Best C on valid: **0.1**

## LightGBM feature importance (share of total gain, top 25)

| Feature | Gain share |
|---|--:|
| `cc_premium_lines_ever` | 0.531 |
| `cc_premium_recency_days` | 0.202 |
| `comm_premium_spend_share_365` | 0.027 |
| `cc_premium_spend_365` | 0.026 |
| `cc_premium_spend_share_365` | 0.025 |
| `cc_premium_spend_90` | 0.025 |
| `comm_n_buyers_365` | 0.024 |
| `cc_premium_line_share_ever` | 0.021 |
| `cc_n_baskets_365` | 0.015 |
| `cc_n_baskets_90` | 0.010 |
| `cc_recency_days` | 0.010 |
| `cust_premium_lines_90` | 0.009 |
| `cust_tenure_days` | 0.008 |
| `cc_premium_spend_share_90` | 0.005 |
| `camp_premium_product_share_in_commodity` | 0.004 |
| `cust_avg_basket_value_90` | 0.004 |
| `cust_retail_disc_share_365` | 0.004 |
| `cust_premium_line_share_90` | 0.004 |
| `cust_recency_days` | 0.003 |
| `cust_avg_basket_value_365` | 0.003 |
| `demo_classification_3` | 0.003 |
| `cust_n_lines_90` | 0.003 |
| `cust_premium_line_share_365` | 0.003 |
| `cc_spend_365` | 0.003 |
| `cust_n_baskets_90` | 0.003 |

Features with zero gain: 4
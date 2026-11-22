# Target A — Model Evaluation & Explanations (Day 14)

> Calibrated LightGBM scored once on the out-of-time test fold (real dunnhumby data). Figures in `reports/figures/model/`. Model card: `docs/model_card/MODEL_CARD_TARGET_A.md`.

Test: n=146,326, positives=9,766, base rate 0.0667 · PR-AUC 0.5564 (8.34× base) · ROC-AUC 0.9136 · top-decile lift 6.42× · ECE 0.0028

## Decile table (1 = highest scores)

| Decile | n | Positives | Positive rate | Lift | Cum. capture | Mean score |
|--:|--:|--:|--:|--:|--:|--:|
| 1 | 14,633 | 6,274 | 0.4288 | 6.42× | 64.2% | 0.4275 |
| 2 | 14,633 | 1,703 | 0.1164 | 1.74× | 81.7% | 0.1106 |
| 3 | 14,633 | 809 | 0.0553 | 0.83× | 90.0% | 0.0485 |
| 4 | 14,633 | 423 | 0.0289 | 0.43× | 94.3% | 0.0233 |
| 5 | 14,633 | 256 | 0.0175 | 0.26× | 96.9% | 0.0144 |
| 6 | 14,633 | 139 | 0.0095 | 0.14× | 98.3% | 0.0090 |
| 7 | 14,632 | 90 | 0.0062 | 0.09× | 99.3% | 0.0050 |
| 8 | 14,632 | 43 | 0.0029 | 0.04× | 99.7% | 0.0029 |
| 9 | 14,632 | 25 | 0.0017 | 0.03× | 100.0% | 0.0016 |
| 10 | 14,632 | 4 | 0.0003 | 0.00× | 100.0% | 0.0007 |

## Reliability (10 equal-width bins)

| Bin | Range | n | Mean predicted | Observed |
|--:|---|--:|--:|--:|
| 1 | 0.0–0.1 | 123,420 | 0.0169 | 0.0190 |
| 2 | 0.1–0.2 | 9,717 | 0.1384 | 0.1471 |
| 3 | 0.2–0.3 | 4,704 | 0.2458 | 0.2457 |
| 4 | 0.3–0.4 | 2,250 | 0.3488 | 0.3484 |
| 5 | 0.4–0.5 | 1,718 | 0.4462 | 0.4587 |
| 6 | 0.5–0.6 | 1,158 | 0.5491 | 0.5432 |
| 7 | 0.6–0.7 | 1,051 | 0.6534 | 0.6337 |
| 8 | 0.7–0.8 | 934 | 0.7631 | 0.7644 |
| 9 | 0.8–0.9 | 804 | 0.8727 | 0.8793 |
| 10 | 0.9–1.0 | 570 | 0.9604 | 0.9667 |

## Global SHAP importance (mean |SHAP| share, 20,000-row test sample)

| Feature | Share |
|---|--:|
| `cc_premium_lines_ever` | 0.153 |
| `comm_premium_spend_share_365` | 0.143 |
| `comm_n_buyers_365` | 0.137 |
| `cc_premium_recency_days` | 0.132 |
| `cc_recency_days` | 0.046 |
| `cc_premium_line_share_ever` | 0.033 |
| `cust_premium_lines_90` | 0.030 |
| `cc_premium_spend_365` | 0.022 |
| `cc_spend_365` | 0.022 |
| `cc_premium_spend_share_365` | 0.020 |
| `camp_premium_product_share_in_commodity` | 0.019 |
| `cust_tenure_days` | 0.018 |
| `cc_n_baskets_365` | 0.015 |
| `cc_share_of_wallet_365` | 0.014 |
| `cust_premium_line_share_365` | 0.013 |
| `cc_n_baskets_90` | 0.011 |
| `cc_premium_spend_90` | 0.010 |
| `demo_classification_3` | 0.009 |
| `cust_premium_spend_90` | 0.009 |
| `cust_premium_line_share_90` | 0.008 |

## Local explanation — high score observation

observation 383941 · TypeA · `FLUID MILK PRODUCTS` · calibrated p = 1.0 · actual label = 1

| Feature | Value | SHAP (log-odds) |
|---|---|--:|
| `cc_premium_lines_ever` | 76.0 | +2.197 |
| `cc_premium_recency_days` | 3.0 | +1.112 |
| `comm_n_buyers_365` | 2251.0 | +0.486 |
| `comm_premium_spend_share_365` | 0.8896 | +0.419 |
| `cc_n_baskets_90` | 12.0 | +0.389 |
| `cc_n_baskets_365` | 53.0 | +0.218 |
| `cc_premium_line_share_ever` | 0.9744 | +0.191 |
| `cc_premium_spend_365` | 93.37 | +0.180 |
| `cust_premium_lines_90` | 363.0 | +0.167 |
| `cc_recency_days` | 3.0 | +0.156 |

## Local explanation — low score observation

observation 137373 · TypeA · `FLORAL BALLOONS` · calibrated p = 0.0 · actual label = 0

| Feature | Value | SHAP (log-odds) |
|---|---|--:|
| `comm_n_buyers_365` | 168.0 | -0.708 |
| `comm_premium_spend_share_365` | 0.0081 | -0.685 |
| `cc_premium_lines_ever` | 0.0 | -0.305 |
| `cc_premium_recency_days` | None | -0.295 |
| `cust_premium_lines_90` | 283.0 | +0.116 |
| `camp_premium_product_share_in_commodity` | 0.006 | -0.103 |
| `cc_recency_days` | None | -0.095 |
| `cc_premium_line_share_ever` | None | -0.073 |
| `cc_spend_365` | 0.0 | -0.052 |
| `cust_tenure_days` | 474.0 | -0.051 |

## Figures

- `01_lift_and_capture.png`
- `02_pr_and_reliability.png`
- `03_shap_global_bar.png`
- `04_shap_beeswarm.png`
- `05_shap_local_high_score.png`
- `05_shap_local_low_score.png`
- `06_rolling_origin.png`
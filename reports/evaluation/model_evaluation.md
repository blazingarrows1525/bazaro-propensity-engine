# Target A — Model Evaluation & Explanations (Day 14)

> Calibrated LightGBM scored once on the out-of-time test fold (real dunnhumby data). Figures in `reports/figures/model/`. Model card: `docs/model_card/MODEL_CARD_TARGET_A.md`.

Test: n=146,326, positives=9,604, base rate 0.0656 · PR-AUC 0.5515 (8.40× base) · ROC-AUC 0.9128 · top-decile lift 6.43× · ECE 0.0031

## Decile table (1 = highest scores)

| Decile | n | Positives | Positive rate | Lift | Cum. capture | Mean score |
|--:|--:|--:|--:|--:|--:|--:|
| 1 | 14,633 | 6,179 | 0.4223 | 6.43× | 64.3% | 0.4188 |
| 2 | 14,633 | 1,664 | 0.1137 | 1.73× | 81.7% | 0.1080 |
| 3 | 14,633 | 796 | 0.0544 | 0.83× | 90.0% | 0.0471 |
| 4 | 14,633 | 406 | 0.0278 | 0.42× | 94.2% | 0.0240 |
| 5 | 14,633 | 260 | 0.0178 | 0.27× | 96.9% | 0.0147 |
| 6 | 14,633 | 138 | 0.0094 | 0.14× | 98.3% | 0.0080 |
| 7 | 14,632 | 62 | 0.0042 | 0.06× | 99.0% | 0.0040 |
| 8 | 14,632 | 58 | 0.0040 | 0.06× | 99.6% | 0.0027 |
| 9 | 14,632 | 36 | 0.0025 | 0.04× | 99.9% | 0.0021 |
| 10 | 14,632 | 5 | 0.0003 | 0.01× | 100.0% | 0.0009 |

## Reliability (10 equal-width bins)

| Bin | Range | n | Mean predicted | Observed |
|--:|---|--:|--:|--:|
| 1 | 0.0–0.1 | 123,574 | 0.0165 | 0.0188 |
| 2 | 0.1–0.2 | 10,283 | 0.1397 | 0.1493 |
| 3 | 0.2–0.3 | 4,135 | 0.2500 | 0.2498 |
| 4 | 0.3–0.4 | 2,666 | 0.3582 | 0.3582 |
| 5 | 0.4–0.5 | 1,553 | 0.4671 | 0.4752 |
| 6 | 0.5–0.6 | 759 | 0.5453 | 0.5520 |
| 7 | 0.6–0.7 | 1,092 | 0.6467 | 0.6236 |
| 8 | 0.7–0.8 | 857 | 0.7487 | 0.7596 |
| 9 | 0.8–0.9 | 758 | 0.8662 | 0.8562 |
| 10 | 0.9–1.0 | 649 | 0.9447 | 0.9584 |

## Global SHAP importance (mean |SHAP| share, 20,000-row test sample)

| Feature | Share |
|---|--:|
| `cc_premium_lines_ever` | 0.169 |
| `cc_premium_recency_days` | 0.153 |
| `comm_premium_spend_share_365` | 0.141 |
| `comm_n_buyers_365` | 0.113 |
| `cc_premium_line_share_ever` | 0.052 |
| `cc_recency_days` | 0.051 |
| `cc_premium_spend_share_365` | 0.035 |
| `cust_premium_lines_90` | 0.031 |
| `cc_spend_365` | 0.022 |
| `cc_premium_spend_365` | 0.022 |
| `cust_tenure_days` | 0.019 |
| `cc_n_baskets_365` | 0.017 |
| `camp_premium_product_share_in_commodity` | 0.015 |
| `cc_n_baskets_90` | 0.012 |
| `cc_premium_spend_90` | 0.011 |
| `cust_premium_line_share_365` | 0.011 |
| `cust_premium_line_share_90` | 0.008 |
| `demo_classification_3` | 0.008 |
| `cc_premium_spend_share_90` | 0.008 |
| `cust_retail_disc_share_365` | 0.007 |

## Local explanation — high score observation

observation 383941 · TypeA · `FLUID MILK PRODUCTS` · calibrated p = 1.0 · actual label = 1

| Feature | Value | SHAP (log-odds) |
|---|---|--:|
| `cc_premium_lines_ever` | 76.0 | +2.063 |
| `cc_premium_recency_days` | 3.0 | +1.044 |
| `comm_premium_spend_share_365` | 0.8896 | +0.334 |
| `comm_n_buyers_365` | 2251.0 | +0.325 |
| `cc_n_baskets_90` | 12.0 | +0.272 |
| `cc_premium_line_share_ever` | 0.9744 | +0.216 |
| `cc_premium_spend_365` | 93.37 | +0.175 |
| `cc_n_baskets_365` | 53.0 | +0.169 |
| `cc_recency_days` | 3.0 | +0.155 |
| `cc_premium_spend_share_365` | 0.9631 | +0.149 |

## Local explanation — low score observation

observation 137373 · TypeA · `FLORAL BALLOONS` · calibrated p = 0.0004 · actual label = 0

| Feature | Value | SHAP (log-odds) |
|---|---|--:|
| `comm_premium_spend_share_365` | 0.0081 | -0.378 |
| `comm_n_buyers_365` | 168.0 | -0.358 |
| `cc_premium_recency_days` | None | -0.279 |
| `cc_premium_lines_ever` | 0.0 | -0.272 |
| `cc_recency_days` | None | -0.105 |
| `cc_premium_line_share_ever` | None | -0.103 |
| `cust_premium_lines_90` | 283.0 | +0.088 |
| `cc_premium_spend_share_365` | None | -0.061 |
| `camp_premium_product_share_in_commodity` | 0.006 | -0.053 |
| `cc_spend_365` | 0.0 | -0.051 |

## Figures

- `01_lift_and_capture.png`
- `02_pr_and_reliability.png`
- `03_shap_global_bar.png`
- `04_shap_beeswarm.png`
- `05_shap_local_high_score.png`
- `05_shap_local_low_score.png`
- `06_rolling_origin.png`
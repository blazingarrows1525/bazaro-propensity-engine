# Target A — Model Evaluation & Explanations (Day 14)

> Calibrated LightGBM scored once on the out-of-time test fold (real dunnhumby data). Figures in `reports/figures/model/`. Model card: `docs/model_card/MODEL_CARD_TARGET_A.md`.

Test: n=146,326, positives=9,766, base rate 0.0667 · PR-AUC 0.5577 (8.36× base) · ROC-AUC 0.9136 · top-decile lift 6.43× · ECE 0.0028

## Decile table (1 = highest scores)

| Decile | n | Positives | Positive rate | Lift | Cum. capture | Mean score |
|--:|--:|--:|--:|--:|--:|--:|
| 1 | 14,633 | 6,277 | 0.4290 | 6.43× | 64.3% | 0.4268 |
| 2 | 14,633 | 1,687 | 0.1153 | 1.73× | 81.5% | 0.1111 |
| 3 | 14,633 | 819 | 0.0560 | 0.84× | 89.9% | 0.0491 |
| 4 | 14,633 | 429 | 0.0293 | 0.44× | 94.3% | 0.0241 |
| 5 | 14,633 | 248 | 0.0169 | 0.25× | 96.9% | 0.0145 |
| 6 | 14,633 | 144 | 0.0098 | 0.15× | 98.3% | 0.0090 |
| 7 | 14,632 | 96 | 0.0066 | 0.10× | 99.3% | 0.0051 |
| 8 | 14,632 | 42 | 0.0029 | 0.04× | 99.8% | 0.0027 |
| 9 | 14,632 | 20 | 0.0014 | 0.02× | 100.0% | 0.0018 |
| 10 | 14,632 | 4 | 0.0003 | 0.00× | 100.0% | 0.0006 |

## Reliability (10 equal-width bins)

| Bin | Range | n | Mean predicted | Observed |
|--:|---|--:|--:|--:|
| 1 | 0.0–0.1 | 123,674 | 0.0172 | 0.0193 |
| 2 | 0.1–0.2 | 9,838 | 0.1430 | 0.1505 |
| 3 | 0.2–0.3 | 3,852 | 0.2412 | 0.2378 |
| 4 | 0.3–0.4 | 2,852 | 0.3424 | 0.3464 |
| 5 | 0.4–0.5 | 1,324 | 0.4491 | 0.4547 |
| 6 | 0.5–0.6 | 1,225 | 0.5234 | 0.5290 |
| 7 | 0.6–0.7 | 1,220 | 0.6355 | 0.6164 |
| 8 | 0.7–0.8 | 756 | 0.7553 | 0.7593 |
| 9 | 0.8–0.9 | 1,024 | 0.8569 | 0.8565 |
| 10 | 0.9–1.0 | 561 | 0.9586 | 0.9733 |

## Global SHAP importance (mean |SHAP| share, 20,000-row test sample)

| Feature | Share |
|---|--:|
| `comm_premium_spend_share_365` | 0.144 |
| `cc_premium_lines_ever` | 0.144 |
| `comm_n_buyers_365` | 0.141 |
| `cc_premium_recency_days` | 0.124 |
| `cc_recency_days` | 0.044 |
| `cust_premium_lines_90` | 0.030 |
| `cc_premium_line_share_ever` | 0.030 |
| `cc_premium_spend_365` | 0.023 |
| `camp_premium_product_share_in_commodity` | 0.021 |
| `cc_spend_365` | 0.021 |
| `cc_premium_spend_share_365` | 0.019 |
| `cust_tenure_days` | 0.014 |
| `cc_share_of_wallet_365` | 0.013 |
| `cc_n_baskets_365` | 0.013 |
| `cust_premium_line_share_365` | 0.012 |
| `demo_classification_3` | 0.011 |
| `cc_n_baskets_90` | 0.011 |
| `cust_premium_line_share_90` | 0.011 |
| `cust_spend_90` | 0.010 |
| `cc_premium_spend_90` | 0.009 |

## Local explanation — high score observation

observation 17367 · TypeA · `FLUID MILK PRODUCTS` · calibrated p = 1.0 · actual label = 1

| Feature | Value | SHAP (log-odds) |
|---|---|--:|
| `cc_premium_lines_ever` | 111.0 | +2.252 |
| `cc_premium_recency_days` | 4.0 | +1.148 |
| `comm_n_buyers_365` | 2251.0 | +0.513 |
| `comm_premium_spend_share_365` | 0.8896 | +0.472 |
| `cc_n_baskets_90` | 15.0 | +0.411 |
| `cc_n_baskets_365` | 52.0 | +0.286 |
| `cc_premium_spend_365` | 239.13 | +0.197 |
| `cc_premium_line_share_ever` | 0.9823 | +0.180 |
| `cc_premium_spend_90` | 58.71 | +0.168 |
| `cc_recency_days` | 4.0 | +0.163 |

## Local explanation — low score observation

observation 137373 · TypeA · `FLORAL BALLOONS` · calibrated p = 0.0 · actual label = 0

| Feature | Value | SHAP (log-odds) |
|---|---|--:|
| `comm_premium_spend_share_365` | 0.0081 | -0.930 |
| `comm_n_buyers_365` | 168.0 | -0.745 |
| `cc_premium_lines_ever` | 0.0 | -0.304 |
| `cc_premium_recency_days` | None | -0.290 |
| `camp_premium_product_share_in_commodity` | 0.006 | -0.119 |
| `cust_premium_lines_90` | 283.0 | +0.112 |
| `cc_recency_days` | None | -0.103 |
| `cc_premium_line_share_ever` | None | -0.071 |
| `cc_spend_365` | 0.0 | -0.058 |
| `cc_premium_spend_365` | 0.0 | -0.054 |

## Figures

- `01_lift_and_capture.png`
- `02_pr_and_reliability.png`
- `03_shap_global_bar.png`
- `04_shap_beeswarm.png`
- `05_shap_local_high_score.png`
- `05_shap_local_low_score.png`
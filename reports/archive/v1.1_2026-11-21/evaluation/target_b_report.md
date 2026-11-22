# Target B — model evaluation (SYNTHETIC labels)

> **SYNTHETIC labels. These metrics show whether the pipeline can learn the simulated Bazaro Plus signup process built on real dunnhumby behaviour. They do NOT measure performance on real membership signups.**

Split (scoring days): train <= 316, valid 428–456, test 568–596, with 90-day embargo gaps. Build details and integrity checks: `reports/synthetic/target_b_build_report.md`.

| Fold | Rows | Positives | Base rate |
|---|--:|--:|--:|
| train | 14,814 | 1,545 | 10.4% |
| valid | 2,830 | 232 | 8.2% |
| test | 2,537 | 180 | 7.1% |

## Test fold (scored once)

| Model | PR-AUC | ÷ base rate | ROC-AUC | Top-decile lift | ECE | PR-AUC 95% CI | Lift 95% CI |
|---|--:|--:|--:|--:|--:|---|---|
| dummy (prior rate) | 0.071 | 1.00× | 0.500 | 1.33× | 0.0333 | — | — |
| rule: rank by 90-day spend | 0.125 | 1.76× | 0.658 | 2.22× | n/a | 0.090–0.174 | 1.36–2.88 |
| logistic (calibrated) | 0.129 | 1.82× | 0.626 | 2.72× | 0.0259 | 0.095–0.181 | 1.94–3.45 |
| LightGBM (calibrated) | 0.179 | 2.52× | 0.709 | 3.55× | 0.0158 | 0.130–0.241 | 2.48–4.06 |

Intervals: 500 household-cluster bootstrap replicates of the test fold. The dummy's lift is not meaningful: every score ties, so its top decile is an arbitrary slice of rows.

## One row per household (each household's first test scoring day only)

| Model | Rows | PR-AUC | ÷ base rate | Top-decile lift |
|---|--:|--:|--:|--:|
| dummy (prior rate) | 1,337 | 0.072 | 1.00× | 1.46× |
| rule: rank by 90-day spend | 1,337 | 0.130 | 1.81× | 2.39× |
| logistic (calibrated) | 1,337 | 0.144 | 2.01× | 2.81× |
| LightGBM (calibrated) | 1,337 | 0.166 | 2.31× | 3.43× |

## By test scoring day

| Model | Day | Rows | Base rate | PR-AUC | Lift | ECE |
|---|--:|--:|--:|--:|--:|--:|
| dummy (prior rate) | 568 | 1,283 | 7.1% | 0.071 | 1.53× | 0.0334 |
| dummy (prior rate) | 596 | 1,254 | 7.1% | 0.071 | 1.12× | 0.0333 |
| rule: rank by 90-day spend | 568 | 1,283 | 7.1% | 0.132 | 2.51× | n/a |
| rule: rank by 90-day spend | 596 | 1,254 | 7.1% | 0.122 | 1.90× | n/a |
| logistic (calibrated) | 568 | 1,283 | 7.1% | 0.139 | 2.73× | 0.0236 |
| logistic (calibrated) | 596 | 1,254 | 7.1% | 0.125 | 2.57× | 0.0284 |
| LightGBM (calibrated) | 568 | 1,283 | 7.1% | 0.167 | 3.50× | 0.0207 |
| LightGBM (calibrated) | 596 | 1,254 | 7.1% | 0.193 | 3.13× | 0.0118 |

## What the LightGBM learned vs what the generator used

| Feature (gain share) | Share |
|---|--:|
| `cust_n_baskets_90` | 0.352 |
| `cust_coupon_line_share_365` | 0.246 |
| `cust_tenure_days` | 0.097 |
| `cust_coupon_disc_share_365` | 0.049 |
| `cust_premium_lines_90` | 0.042 |
| `cust_retail_disc_share_365` | 0.027 |
| `demo_classification_3` | 0.027 |
| `cust_premium_spend_90` | 0.025 |
| `cust_spend_90` | 0.019 |
| `cust_premium_line_share_365` | 0.018 |
| `cust_premium_spend_share_90` | 0.011 |
| `cust_n_lines_90` | 0.010 |
| `cust_recency_days` | 0.010 |
| `cust_avg_basket_value_365` | 0.009 |
| `cust_premium_spend_share_365` | 0.009 |

Generator drivers (log-odds per SD): log_spend_60 0.45, baskets_60 0.35, coupon_line_share_180 0.4, premium_line_share_180 0.2, recent_campaign_exposure 0.6, household_sd 0.8.
The household taste term is invisible to every feature, which caps how well any model can rank.

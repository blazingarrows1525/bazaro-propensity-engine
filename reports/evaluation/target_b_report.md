# Target B — model evaluation (SYNTHETIC labels)

> **SYNTHETIC labels. These metrics show whether the pipeline can learn the simulated Bazaro Plus signup process built on real dunnhumby behaviour. They do NOT measure performance on real membership signups.**

Split (scoring days): train <= 316, valid 428–456, test 568–596, with 90-day embargo gaps. Build details and integrity checks: `reports/synthetic/target_b_build_report.md`.

| Fold | Rows | Positives | Base rate |
|---|--:|--:|--:|
| train | 14,661 | 1,616 | 11.0% |
| valid | 2,768 | 229 | 8.3% |
| test | 2,483 | 176 | 7.1% |

## Test fold (scored once)

| Model | PR-AUC | ÷ base rate | ROC-AUC | Top-decile lift | ECE | PR-AUC 95% CI | Lift 95% CI |
|---|--:|--:|--:|--:|--:|---|---|
| dummy (prior rate) | 0.071 | 1.00× | 0.500 | 1.36× | 0.0393 | — | — |
| rule: rank by 90-day spend | 0.101 | 1.42× | 0.616 | 1.70× | n/a | 0.076–0.138 | 1.02–2.46 |
| logistic (calibrated) | 0.102 | 1.44× | 0.584 | 2.27× | 0.0288 | 0.078–0.139 | 1.56–3.03 |
| LightGBM (calibrated) | 0.126 | 1.78× | 0.650 | 2.21× | 0.0105 | 0.092–0.170 | 1.67–3.10 |

Intervals: 500 household-cluster bootstrap replicates of the test fold. The dummy's lift is not meaningful: every score ties, so its top decile is an arbitrary slice of rows.

## One row per household (each household's first test scoring day only)

| Model | Rows | PR-AUC | ÷ base rate | Top-decile lift |
|---|--:|--:|--:|--:|
| dummy (prior rate) | 1,307 | 0.071 | 1.00× | 1.39× |
| rule: rank by 90-day spend | 1,307 | 0.101 | 1.42× | 2.04× |
| logistic (calibrated) | 1,307 | 0.118 | 1.66× | 2.79× |
| LightGBM (calibrated) | 1,307 | 0.131 | 1.83× | 2.36× |

## By test scoring day

| Model | Day | Rows | Base rate | PR-AUC | Lift | ECE |
|---|--:|--:|--:|--:|--:|--:|
| dummy (prior rate) | 568 | 1,255 | 7.0% | 0.070 | 1.47× | 0.0401 |
| dummy (prior rate) | 596 | 1,228 | 7.2% | 0.072 | 0.91× | 0.0386 |
| rule: rank by 90-day spend | 568 | 1,255 | 7.0% | 0.102 | 2.04× | n/a |
| rule: rank by 90-day spend | 596 | 1,228 | 7.2% | 0.104 | 1.36× | n/a |
| logistic (calibrated) | 568 | 1,255 | 7.0% | 0.114 | 2.83× | 0.0250 |
| logistic (calibrated) | 596 | 1,228 | 7.2% | 0.095 | 2.16× | 0.0343 |
| LightGBM (calibrated) | 568 | 1,255 | 7.0% | 0.127 | 2.38× | 0.0119 |
| LightGBM (calibrated) | 596 | 1,228 | 7.2% | 0.126 | 2.38× | 0.0090 |

## What the LightGBM learned vs what the generator used

| Feature (gain share) | Share |
|---|--:|
| `cust_n_baskets_90` | 0.241 |
| `cust_coupon_line_share_365` | 0.173 |
| `cust_coupon_disc_share_365` | 0.099 |
| `cust_tenure_days` | 0.091 |
| `cust_premium_spend_90` | 0.045 |
| `cust_n_lines_90` | 0.043 |
| `cust_premium_lines_90` | 0.043 |
| `cust_retail_disc_share_365` | 0.041 |
| `cust_recency_days` | 0.039 |
| `cust_premium_spend_share_365` | 0.035 |
| `cust_avg_basket_value_365` | 0.021 |
| `cust_spend_90` | 0.019 |
| `cust_premium_line_share_365` | 0.017 |
| `cust_premium_lines_365` | 0.012 |
| `demo_classification_3` | 0.011 |

Generator drivers (log-odds per SD): log_spend_60 0.45, baskets_60 0.35, coupon_line_share_180 0.4, premium_line_share_180 0.2, recent_membership_offer 0.6, household_sd 0.8.
The household taste term is invisible to every feature, which caps how well any model can rank.

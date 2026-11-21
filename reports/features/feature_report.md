# Target A — Point-in-Time Feature Report

> Features built from **real** dunnhumby data strictly before each observation's cutoff day (`day < feature_cutoff_day`). Definitions: `docs/features/FEATURE_DICTIONARY.md`.

- Observations: **408,404**  ·  Features: **62**  ·  Windows: [90, 365] days  ·  Build: 13.7s
- Positive base rate (from labels, not stored in matrix): 0.0762
- Observations with no pre-cutoff purchase history: 0.00%  ·  no history in the target commodity: 41.30%
- Features by family: `cust`=24, `cc`=17, `demo`=8, `camp`=7, `hist`=4, `comm`=2

## Leakage audit (real data)

_perturb every transaction/redemption/exposure row at or after the cutoff (scale, re-key, reassign product, duplicate onto cutoff day) and rebuild; features for observations with cutoff <= that day must be identical_

| Cutoff day | Observations checked | Future tx rows perturbed | Invariant | Seconds |
|--:|--:|--:|---|--:|
| 224 | 12,616 | 1,968,005 | PASS | 4.4 |
| 435 | 122,086 | 1,122,076 | PASS | 14.4 |
| 659 | 408,404 | 220,825 | PASS | 38.5 |

**Result: ALL INVARIANT — no leakage detected**

## Strongest univariate signals (AUC vs label; 0.5 = no signal)

| Feature | Univariate AUC |
|---|--:|
| `cc_premium_lines_ever` | 0.8788 |
| `cc_premium_spend_365` | 0.8688 |
| `cc_n_baskets_365` | 0.8451 |
| `cc_n_lines_365` | 0.8418 |
| `cc_lines_ever` | 0.8406 |
| `cc_spend_365` | 0.8164 |
| `cc_n_baskets_90` | 0.8062 |
| `cc_premium_spend_90` | 0.8051 |
| `cc_n_lines_90` | 0.8038 |
| `cc_share_of_wallet_365` | 0.8036 |
| `comm_n_buyers_365` | 0.7894 |
| `cc_spend_90` | 0.7872 |

Flagged by the screen (|AUC−0.5| > 0.35): ['cc_premium_lines_ever', 'cc_premium_spend_365']

> How to read the flag: it is a *screen*, not a verdict. A pre-cutoff feature with high univariate AUC is leakage only if the leakage audit above is **not** invariant. When the audit passes, a strong feature is strong because the behaviour is habitual — here, households that already bought private label in the target commodity convert at a far higher rate (label stats: ~21.7% vs ~1.3%). That is exactly the propensity-≠-uplift caution in the label spec.

## Feature statistics

| Feature | Family | Type | Null rate | Mean | P50 | Min | Max | Uni-AUC |
|---|---|---|--:|--:|--:|--:|--:|--:|
| `cust_tenure_days` | cust | int64 | 0.000 | 435.718 | 447.000 | 134.000 | 655.000 | 0.456 |
| `cust_recency_days` | cust | int64 | 0.000 | 6.989 | 3.000 | 1.000 | 145.000 | 0.432 |
| `cust_n_baskets_90` | cust | float64 | 0.000 | 24.926 | 20.000 | 0.000 | 257.000 | 0.606 |
| `cust_n_lines_90` | cust | float64 | 0.000 | 236.053 | 199.000 | 0.000 | 1206.000 | 0.643 |
| `cust_spend_90` | cust | float64 | 0.000 | 738.679 | 594.440 | 0.000 | 3949.930 | 0.625 |
| `cust_premium_spend_90` | cust | float64 | 0.000 | 213.942 | 149.200 | 0.000 | 1737.850 | 0.640 |
| `cust_premium_lines_90` | cust | float64 | 0.000 | 67.664 | 53.000 | 0.000 | 510.000 | 0.663 |
| `cust_n_baskets_365` | cust | int64 | 0.000 | 98.242 | 78.000 | 8.000 | 916.000 | 0.583 |
| `cust_n_lines_365` | cust | int64 | 0.000 | 936.984 | 805.000 | 64.000 | 4546.000 | 0.622 |
| `cust_spend_365` | cust | float64 | 0.000 | 2904.757 | 2376.150 | 174.010 | 16290.680 | 0.604 |
| `cust_premium_spend_365` | cust | float64 | 0.000 | 820.156 | 591.940 | 12.710 | 6063.770 | 0.621 |
| `cust_premium_lines_365` | cust | int64 | 0.000 | 267.957 | 214.000 | 6.000 | 1836.000 | 0.644 |
| `cust_n_commodities_365` | cust | int64 | 0.000 | 122.109 | 123.000 | 17.000 | 231.000 | 0.606 |
| `cust_n_stores_365` | cust | int64 | 0.000 | 4.895 | 4.000 | 1.000 | 20.000 | 0.520 |
| `cust_premium_spend_share_90` | cust | float64 | 0.005 | 0.283 | 0.270 | 0.000 | 1.000 | 0.566 |
| `cust_premium_line_share_90` | cust | float64 | 0.005 | 0.287 | 0.275 | 0.000 | 1.000 | 0.576 |
| `cust_avg_basket_value_90` | cust | float64 | 0.005 | 34.634 | 29.273 | 1.880 | 300.424 | 0.546 |
| `cust_premium_spend_share_365` | cust | float64 | 0.000 | 0.277 | 0.268 | 0.009 | 0.811 | 0.563 |
| `cust_premium_line_share_365` | cust | float64 | 0.000 | 0.287 | 0.278 | 0.027 | 0.698 | 0.573 |
| `cust_avg_basket_value_365` | cust | float64 | 0.000 | 34.280 | 29.947 | 2.460 | 188.337 | 0.534 |
| `cust_coupon_disc_share_365` | cust | float64 | 0.000 | 0.005 | 0.002 | -0.000 | 0.121 | 0.530 |
| `cust_retail_disc_share_365` | cust | float64 | 0.000 | 0.180 | 0.169 | 0.031 | 0.690 | 0.538 |
| `cust_coupon_line_share_365` | cust | float64 | 0.000 | 0.013 | 0.005 | 0.000 | 0.265 | 0.525 |
| `cust_has_history` | cust | int8 | 0.000 | 1.000 | 1.000 | 1.000 | 1.000 | nan |
| `cc_recency_days` | cc | float64 | 0.413 | 113.454 | 70.000 | 1.000 | 639.000 | 0.272 |
| `cc_premium_recency_days` | cc | float64 | 0.690 | 139.967 | 100.000 | 1.000 | 619.000 | 0.239 |
| `cc_premium_lines_ever` | cc | float64 | 0.000 | 2.013 | 0.000 | 0.000 | 403.000 | 0.879 |
| `cc_lines_ever` | cc | float64 | 0.000 | 5.690 | 1.000 | 0.000 | 577.000 | 0.841 |
| `cc_n_lines_90` | cc | float64 | 0.000 | 1.222 | 0.000 | 0.000 | 136.000 | 0.804 |
| `cc_n_baskets_90` | cc | float64 | 0.000 | 0.902 | 0.000 | 0.000 | 88.000 | 0.806 |
| `cc_spend_90` | cc | float64 | 0.000 | 3.876 | 0.000 | 0.000 | 995.110 | 0.787 |
| `cc_premium_spend_90` | cc | float64 | 0.000 | 1.328 | 0.000 | 0.000 | 995.110 | 0.805 |
| `cc_n_lines_365` | cc | float64 | 0.000 | 4.754 | 1.000 | 0.000 | 451.000 | 0.842 |
| `cc_n_baskets_365` | cc | float64 | 0.000 | 3.523 | 1.000 | 0.000 | 353.000 | 0.845 |
| `cc_spend_365` | cc | float64 | 0.000 | 15.055 | 2.290 | 0.000 | 5731.680 | 0.816 |
| `cc_premium_spend_365` | cc | float64 | 0.000 | 5.107 | 0.000 | 0.000 | 5731.680 | 0.869 |
| `cc_premium_spend_share_90` | cc | float64 | 0.667 | 0.322 | 0.000 | 0.000 | 1.000 | 0.757 |
| `cc_premium_spend_share_365` | cc | float64 | 0.444 | 0.302 | 0.038 | 0.000 | 1.000 | 0.760 |
| `cc_premium_line_share_ever` | cc | float64 | 0.413 | 0.315 | 0.087 | 0.000 | 1.000 | 0.763 |
| `cc_has_history` | cc | int8 | 0.000 | 0.587 | 1.000 | 0.000 | 1.000 | 0.701 |
| `comm_n_buyers_365` | comm | int64 | 0.000 | 1031.311 | 1093.000 | 5.000 | 2302.000 | 0.789 |
| `comm_premium_spend_share_365` | comm | float64 | 0.000 | 0.267 | 0.193 | 0.000 | 1.000 | 0.741 |
| `hist_n_prior_campaigns` | hist | float64 | 0.000 | 2.375 | 2.000 | 0.000 | 15.000 | 0.511 |
| `hist_n_prior_redemptions` | hist | float64 | 0.000 | 0.645 | 0.000 | 0.000 | 27.000 | 0.519 |
| `hist_redemption_recency_days` | hist | float64 | 0.823 | 87.366 | 73.000 | 1.000 | 426.000 | 0.477 |
| `hist_prior_redemption_rate` | hist | float64 | 0.203 | 0.232 | 0.000 | 0.000 | 10.000 | 0.524 |
| `campaign_type` | camp | string | 0.000 | 3 unique — TypeA:400,908, TypeB:7,236, TypeC:260 | | | | |
| `camp_window_len` | camp | int64 | 0.000 | 49.611 | 48.000 | 32.000 | 65.000 | 0.479 |
| `camp_n_coupons` | camp | int64 | 0.000 | 203.111 | 209.000 | 2.000 | 209.000 | 0.492 |
| `camp_n_products_in_commodity` | camp | int64 | 0.000 | 205.129 | 102.000 | 1.000 | 2406.000 | 0.533 |
| `camp_n_premium_products_in_commodity` | camp | float64 | 0.000 | 36.499 | 15.000 | 1.000 | 510.000 | 0.662 |
| `camp_n_coupons_in_commodity` | camp | int64 | 0.000 | 2.483 | 2.000 | 1.000 | 12.000 | 0.613 |
| `camp_premium_product_share_in_commodity` | camp | float64 | 0.000 | 0.361 | 0.218 | 0.006 | 1.000 | 0.655 |
| `demo_classification_1` | demo | string | 0.442 | 6 unique — Age Group4:81,835, Age Group3:56,035, Age Group2:39,223 | | | | |
| `demo_classification_2` | demo | string | 0.442 | 3 unique — X:97,764, Y:96,477, Z:33,793 | | | | |
| `demo_classification_3` | demo | string | 0.442 | 12 unique — Level5:56,358, Level4:48,396, Level6:25,872 | | | | |
| `demo_classification_4` | demo | string | 0.442 | 5 unique — 2:91,948, 1:73,079, 3:31,604 | | | | |
| `demo_classification_5` | demo | string | 0.442 | 6 unique — Group5:74,105, Group4:51,026, Group3:41,635 | | | | |
| `demo_homeowner` | demo | string | 0.442 | 5 unique — Homeowner:142,432, Unknown:66,030, Renter:13,317 | | | | |
| `demo_kid_category` | demo | string | 0.442 | 4 unique — None/Unknown:161,290, 1:32,408, 3+:18,133 | | | | |
| `demo_has_demographics` | demo | int8 | 0.000 | 0.558 | 1.000 | 0.000 | 1.000 | 0.540 |
| `cc_share_of_wallet_365` | cc | float64 | 0.000 | 0.005 | 0.001 | 0.000 | 0.850 | 0.804 |
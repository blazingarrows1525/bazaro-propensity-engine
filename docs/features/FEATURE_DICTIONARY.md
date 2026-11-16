# TARGET A — POINT-IN-TIME FEATURE DICTIONARY

> Built from **real** dunnhumby data through the canonical DB. Code: `src/bazaro/features/point_in_time.py`.
> Runner: `scripts/build_features.py`. Proof of leakage-safety: `tests/features/test_point_in_time.py`
> (unit) + `reports/features/leakage_audit.json` (real-data invariance audit).
> Statistics for every feature: `reports/features/feature_report.md`.

## 1. The one rule

For an observation `(customer_id, campaign_id, target_commodity)` with
`cutoff_day = feature_cutoff_day = exposure_day`:

```
a feature may use ONLY rows with  day < cutoff_day
```

Rows on the cutoff day itself or later are the outcome window / the future and are invisible.
Every builder slices history with `day < cutoff` **before** aggregating. The assembled matrix
carries **no label, window or outcome columns** — it cannot leak the target by construction.

**Windows.** A window `W` means the days `[cutoff − W, cutoff)` — lower bound inclusive, upper
bound exclusive. Two windows are built: **90** days (recent behaviour) and **365** days (habitual
behaviour). "Ever" means all history before the cutoff (the earliest cutoff is day 224, so every
observation has ≥ 224 days of possible history).

**Null semantics.** Counts and sums are `0` when there is no history. Ratios are `NaN` (unknown)
when the denominator is 0 — a customer who never bought in a category does *not* have "0 %
premium share", they have *no* share. Recency/tenure are `NaN` when there is nothing to measure
from. Flags `cust_has_history` / `cc_has_history` make the distinction explicit for the model.

## 2. Observation keys (not features)

| Column | Meaning |
|---|---|
| `observation_id` | 1:1 with `data/processed/target_a_labels.parquet` |
| `customer_id` | household |
| `campaign_id` | the exposure event |
| `target_commodity` | the category in which premium trade-up is predicted |
| `cutoff_day` | = exposure day; the point in time features are "as of" |

## 3. Feature families

### `cust_` — customer as of the cutoff (RFM, breadth, premium habit, discount sensitivity)
Source: `fact_transaction_line` ⨝ `dim_product`.

| Feature | Definition |
|---|---|
| `cust_tenure_days` | cutoff − first purchase day (NaN if no history) |
| `cust_recency_days` | cutoff − last purchase day (always ≥ 1 by construction) |
| `cust_has_history` | 1 if any purchase before cutoff |
| `cust_n_baskets_{90,365}` | distinct `basket_id` in window |
| `cust_n_lines_{90,365}` | transaction lines in window |
| `cust_spend_{90,365}` | Σ `sales_value` in window |
| `cust_avg_basket_value_{90,365}` | spend ÷ baskets (NaN if 0 baskets) |
| `cust_premium_spend_{90,365}` | Σ `sales_value` on private-label (`is_premium=1`) lines |
| `cust_premium_lines_{90,365}` | count of private-label lines |
| `cust_premium_spend_share_{90,365}` | premium spend ÷ spend (NaN if 0 spend) |
| `cust_premium_line_share_{90,365}` | premium lines ÷ lines |
| `cust_n_commodities_365` | distinct commodities bought |
| `cust_n_stores_365` | distinct stores visited |
| `cust_coupon_disc_share_365` | −Σ `coupon_disc` ÷ spend — manufacturer-coupon sensitivity |
| `cust_retail_disc_share_365` | −Σ `retail_disc` ÷ spend — loyalty/promo discount sensitivity |
| `cust_coupon_line_share_365` | lines with a coupon discount ÷ lines |

### `cc_` — customer × target commodity as of the cutoff
Same source, restricted to `commodity_desc == target_commodity`.

| Feature | Definition |
|---|---|
| `cc_recency_days` | cutoff − last purchase day in the commodity |
| `cc_has_history` | 1 if any purchase in the commodity before cutoff |
| `cc_lines_ever` / `cc_premium_lines_ever` | all-history line counts (any brand / private label) |
| `cc_premium_recency_days` | cutoff − last private-label purchase day in the commodity |
| `cc_premium_line_share_ever` | premium lines ÷ lines (all history) |
| `cc_n_lines_{90,365}`, `cc_n_baskets_{90,365}` | activity in the commodity in window |
| `cc_spend_{90,365}`, `cc_premium_spend_{90,365}` | spend / private-label spend in window |
| `cc_premium_spend_share_{90,365}` | premium spend ÷ spend in the commodity |
| `cc_share_of_wallet_365` | `cc_spend_365` ÷ `cust_spend_365` — how important the category is to this household |

> `prior_premium_in_commodity` from the label table is intentionally **not** copied into the
> matrix: it is a label-side diagnostic; the equivalent signal lives in `cc_premium_lines_ever`.

### `comm_` — category context across all customers (population, as of cutoff)
| Feature | Definition |
|---|---|
| `comm_n_buyers_365` | distinct households buying the commodity in the 365-day window |
| `comm_premium_spend_share_365` | private-label share of the commodity's spend across all households |

### `hist_` — prior campaign exposure & coupon redemption history
Source: `fact_campaign_exposure` ⨝ `dim_campaign` (start_day), `fact_coupon_redemption`.

| Feature | Definition |
|---|---|
| `hist_n_prior_campaigns` | campaigns received with `start_day < cutoff` |
| `hist_n_prior_redemptions` | coupon redemptions with `day < cutoff` |
| `hist_redemption_recency_days` | cutoff − last redemption day |
| `hist_prior_redemption_rate` | redemptions ÷ prior campaigns (NaN if 0 campaigns) |

### `camp_` / `campaign_type` — what this campaign offered (fixed at design time)
Source: `dim_campaign`, `bridge_coupon_product` ⨝ `dim_product`. Known at exposure, so safe.

| Feature | Definition |
|---|---|
| `campaign_type` | TypeA / TypeB / TypeC (categorical; see label spec for exposure reliability) |
| `camp_window_len` | campaign duration (end − start) |
| `camp_n_coupons` | distinct coupons in the campaign |
| `camp_n_coupons_in_commodity` | distinct coupons whose pool touches the target commodity |
| `camp_n_products_in_commodity` | distinct pool products in the target commodity |
| `camp_n_premium_products_in_commodity` | … of which private label |
| `camp_premium_product_share_in_commodity` | premium ÷ products in the commodity pool |

### `demo_` — anonymised household classifications (static)
Source: `dim_customer` (801 of 2,500 households have demographics; others are null, flagged by
`demo_has_demographics`). Values are the User Guide's anonymised groups — **not** age or income.

`demo_classification_1..5`, `demo_homeowner`, `demo_kid_category`, `demo_has_demographics`.

## 4. What is deliberately left out (and why)

| Excluded | Reason |
|---|---|
| `exposure_day` / `cutoff_day` as a feature | would let the model learn the calendar instead of behaviour; kept only as a key for time-based splitting |
| anything from `[cutoff, cutoff+30]` | outcome window — leakage |
| `fact_promotion` (display/mailer, 36.8M rows) | week-grain store promotion; a candidate for a later iteration (`cc_promo_weeks_365`), not needed for the baseline |
| `END_DAY`, `window_end` | label-side |

## 5. How leakage-safety is proven

1. **Unit tests** (`tests/features/test_point_in_time.py`): rows at `day == cutoff` and later are
   invisible; window lower bound is inclusive; no-history gives 0/NaN not fake values; the assembled
   matrix is **byte-identical** after perturbing every transaction, redemption and exposure at/after
   the cutoff — and *does* change when pre-cutoff history changes (so the invariance test has teeth).
2. **Real-data audit** (`scripts/build_features.py` → `reports/features/leakage_audit.json`): for the
   earliest, median and latest cutoff days, every future row in the real tables is scaled, re-keyed,
   reassigned to other products and duplicated onto the cutoff day; the rebuilt matrix for all
   observations up to that cutoff must be identical.
3. **Univariate AUC screen** (`feature_report.md`): any single feature with |AUC − 0.5| > 0.35 is
   flagged for inspection. **Finding on the real build:** `cc_premium_lines_ever` (AUC 0.88) and
   `cc_premium_spend_365` (0.87) trip the screen. They are *not* leakage — the audit in (2) is
   invariant — they are the habitual-buyer effect already visible in the label stats (households
   with a prior private-label purchase in the commodity convert at ~21.7% vs ~1.3%). This is the
   propensity-≠-uplift caution: a model will rank existing premium buyers first; incremental effect
   needs the X5 uplift module. Keep the features (they are legitimate as-of history), report the
   split (prior buyers vs new-to-premium) in evaluation.

**Real build (2026-11-16):** 408,404 observations × 62 features; build 14.9 s; leakage audit
invariant at cutoffs 224 (12,616 obs), 435 (122,086 obs) and 659 (all 408,404 obs);
41.3 % of observations have no prior purchase in the target commodity, 0 % have no purchase history
at all.

## 6. Modelling notes carried forward
- Use `cutoff_day` for the **time-based split** (train on earlier campaigns, test on later ones).
- Train on `is_earliest_in_group == 1` from the label table, or use group-aware CV on
  `(customer_id, target_commodity)` (label spec §overlap).
- `campaign_type` and `demo_*` are categorical: one-hot for Logistic Regression, native categorical
  for LightGBM/CatBoost. NaN ratios are informative — do not impute them to 0.

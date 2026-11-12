# EDA FINDINGS — dunnhumby Complete Journey (real data)

> From `scripts/eda_dunnhumby.py` on the real transactions (2,595,732 rows) joined to product
> metadata. Figures in `reports/figures/`; numbers in `reports/profiling/dunnhumby_eda_stats.json`.
> Each finding lists the business question, the chart, the number, and the limitation.

## 1. Customers — spend is right-skewed (`01_customer_spend.png`)
- **Q:** How much do households spend over 2 years? **Median $2,158, mean $3,223** → right-skewed (a minority of heavy spenders pull the mean up).
- **Implication:** use median/quantile features and log transforms; segment heavy vs light shoppers.

## 2. Engagement — frequent shoppers (`02_baskets_per_household.png`)
- **Median 79 baskets/household** over ~102 weeks ≈ 0.77 trips/week. Confirms the User Guide's "frequent shoppers" framing → rich per-customer history for point-in-time features.

## 3. Baskets — small and frequent (`03_basket_value_size.png`)
- **Median basket value $17.07, median 5 lines/basket.** Typical grocery top-up pattern.
- **Limitation:** `SALES_VALUE` is retailer revenue net of loyalty/coupon-match discount, not shelf price (use User-Guide price formulas for true price features).

## 4. Category mix (`04_top_departments.png`)
- Sales concentrate in a handful of the 44 departments (grocery/produce/etc.). Long tail across 308 commodities / 2,383 sub-commodities → category-level features are meaningful.

## 5. Private-label (premium) penetration (`05_private_label_share.png`)
- **Private-label = 27.8% of revenue** (vs ~15% of the product *catalogue*) → private-label items over-index on sales.
- Share **varies widely by department** → the "target category" choice for Target A matters; pick categories with enough private-label volume.

## 6. Temporal — weekly trend (`06_weekly_trend.png`)
- Clear week-to-week variation across weeks 1–102, incl. end-of-period peaks.
- **Limitation:** weeks are **relative** (no calendar dates) → cannot label literal festivals; model relative seasonality (week index, relative weekday), not Indian festival calendars.

## 7. Temporal — hour & weekday (`07_hour_weekday.png`)
- Intraday pattern from `TRANS_TIME` (daytime peak). Relative-weekday pattern from `DAY % 7` (absolute weekday unknown → labelled 0–6).
- Supports weekend/weekday-style features **as relative patterns only**.

## 8. Exposure → premium share (`08_exposure_premium_share.png`) — the key modelling caution
- Private-label revenue share: **campaign-exposed 27.9% vs never-exposed 26.9%** — a **~1 point raw gap**.
- **Interpretation:** at this crude aggregate, campaign exposure barely moves private-label share. This is an early, honest signal that **a naive exposure→premium effect is small and that propensity ≠ uplift** — the lift (if any) must be found with proper point-in-time modelling and, for true incrementality, a treatment/control design (hence the X5 uplift module). Do **not** over-promise a large campaign effect.

## 9. Redemption timing (`09_redemption_lag.png`)
- **Median redemption lag = 17 days** after campaign start; most redemptions fall inside the campaign window.
- **Supports the 30-day Target A outcome window** (most response happens within ~30 days of exposure).

## Headline numbers
| Metric | Value |
|---|--:|
| Median 2-yr household spend | $2,157.75 |
| Mean 2-yr household spend | $3,222.99 |
| Median baskets / household | 79 |
| Median basket value | $17.07 |
| Median basket size (lines) | 5 |
| Private-label revenue share | 27.8% |
| Private-label share — exposed vs not | 27.9% vs 26.9% |
| Median coupon redemption lag | 17 days |

## What this means for the build
- Target A is viable but the **signal is subtle** → careful point-in-time features + honest metrics (lift, PR-AUC vs base rate, calibration) matter more than model complexity.
- Choose **target categories with sufficient private-label volume**; define premium strictly via `BRAND=Private`.
- Seasonality features are **relative** only. Digital/app features are **absent**. Membership (Target B) remains **mentor-dependent**.

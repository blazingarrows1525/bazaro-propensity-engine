# EDA FINDINGS — dunnhumby Complete Journey (real data)

> From `scripts/eda_dunnhumby.py` on the real transactions (2,595,732 rows) joined to product
> metadata. 18 figures in `reports/figures/`; numbers in `reports/profiling/dunnhumby_eda_stats.json`.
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
- Sales climb for about 17 weeks, then hold steady. The climb is **households joining the data, not growth** (see 11). The week 92 peak is the week before Christmas (see 12).
- **Limitation:** the source has relative days only. US holidays and weekdays can be **inferred** (see 12), but this says nothing about Indian festivals.

## 7. Temporal — hour & weekday (`07_hour_weekday.png`)
- Sales peak in the 5 pm hour. **Saturday and Sunday bring in 34.4% of sales.** Weekday names are inferred from the holidays (see 12); dunnhumby does not state them.
- **EDA only:** no model uses the weekday.

## 8. Exposure → premium share (`08_exposure_premium_share.png`) — the key modelling caution
- Private-label revenue share: **campaign-exposed 27.9% vs never-exposed 26.9%** — a **~1 point raw gap**.
- **Interpretation:** at this crude aggregate, campaign exposure barely moves private-label share. This is an early, honest signal that **a naive exposure→premium effect is small and that propensity ≠ uplift** — the lift (if any) must be found with proper point-in-time modelling and, for true incrementality, a treatment/control design (hence the X5 uplift module). Do **not** over-promise a large campaign effect.

## 9. Redemption timing (`09_redemption_lag.png`)
- **Median redemption lag = 17 days** after campaign start; most redemptions fall inside the campaign window.
- **Supports the 30-day Target A outcome window** (most response happens within ~30 days of exposure).

## 10. Concentration: a few households drive sales (`10_sales_concentration.png`)
- The top 10% of households bring in **34%** of sales, the top 20% **53%**, and the top 50% **84%**.
- **Implication:** use medians and a model that copes with skew; losing one heavy shopper matters more than losing several light ones.

## 11. Why sales climb early (`11_growth_decomposition.png`)
- Active households rise from **88 in week 1 to 1,371 in week 17**. Weekly spend per active household barely moves (**$59 to $58**).
- **Implication:** reading figure 6 as growth would be wrong. Early customer histories are short, so tenure matters.

## 12. Finding the weekdays (`12_holiday_calendar.png`)
- Two days almost vanish: day 278 ($22) and day 643 ($3), one basket each. They are 365 days apart, which fits **Christmas**. Days 247 and 611 dip sharply, 31 and 32 days earlier (24 and 23 November), which fits **Thanksgiving**, always a Thursday.
- So `(day - 1) % 7` runs 0 = Wednesday to 6 = Tuesday, with **3 = Saturday and 4 = Sunday**.
- **Limitation:** strong evidence, but an inference. The year is not established.

## 13. Selection bias (`13_selection_bias.png`)
- Before any campaign started (days 1–223), households that later got one had a median spend of **$778**, against **$178** for those that never did.
- **Implication:** the two groups already differed, so the gap in figure 8 cannot be read as a campaign effect.

## 14. Recency predicts the next purchase (`14_recency_vs_conversion.png`)
- Training campaigns only (122,209 observations, 9.1% average). The chance of buying own brand within 30 days rises from **1%** (never bought the category) to **57%** (bought its own brand in the last 7 days).
- **Implication:** this supports the recency features, which rank among the model's strongest.

## 15. Categories differ hugely (`15_category_conversion.png`)
- Of 92 categories with 500+ training observations, the median rate is **5%**, but milk reaches **73%**, cheese 54% and bread 51%.
- **Implication:** predict per category, not per household alone.

## 16. When people shop (`16_weekday_hour_heatmap.png`)
- Weekdays peak at 5–6 pm. Weekends are busy from about noon to 5 pm; the busiest hour is **Sunday 4 pm, about $1,500**.
- **Implication:** useful for staffing or message timing. It is not a model input.

## 17. Habit and category together (`17_habit_category_heatmap.png`)
- The rate runs from **1%** (never bought, weak category) to **60%** (bought in the last 30 days, strong category). Every cell has at least 714 observations.
- **Implication:** household habit is the stronger signal and category strength adds to it, so the model needs both.

Figures 14, 15 and 17 show patterns, not causes: a recent buyer may have bought anyway.

## 18. Sales peak at the start of the month (`18_month_start.png`)
- The brief names month-start peaks. Each day is compared with the average for its weekday, in weeks 18 to 101, so weekends and the early growth do not distort it.
- Days 1 to 5 sell **9.3% more** than an average day. Days 25 to 31 sell **5.1% less** (Welch's t-test, days 1 to 5 against all others: p = 4.7 × 10⁻¹³).
- **Implication:** an offer that lands in the first days of a month meets fuller baskets. It is not a model input.
- **Limits:** dates are inferred from the holiday dips (section 12), and a leap day would shift the last weeks by one. Neighbouring days resemble each other, so the p-value is strong evidence rather than an exact figure.

## Interactive dashboard
The website shows these findings as an interactive dashboard, `/app/data-exploration`. It asks six questions. Each has its finding as the headline and one large 3D chart to turn and tap, with 13 more plots folded below them. One department filter drives every headline, chart and table, and every chart has a flat view and a table. `python -I scripts/build_eda_cube.py ...` (pipeline step 12) builds its numbers. No cell rests on fewer than 10 households.

What the dashboard adds to the figures above, for the whole store:
- **Every department has its season.** Over their usual week by the most: packaged seafood 48% in March, fuel 29% in July, health foods 26% in February. The data covers two years, so a season is seen twice at most.
- **Frequent shoppers carry the store.** Households in five equal groups by visits: the fifth that comes most often brings 45% of sales, the fifth that comes least 4%. Of the households in the upper half of both visits and basket value, 97% got a campaign and 42% used a coupon; of those in the lower half of both, 18% and 1%.
- **Some departments share a basket.** Fresh meat and packaged seafood are bought together 2.6 times as often as chance would have it, pasta and pasta sauce 10.8 times.
- **Campaigns went to the bigger spenders.** Before the first campaign, households that later got one had spent a median of $778, the others $178. The two groups differed from the start, so comparing them does not show what a campaign does.
- **Habit decides.** From never bought in a weak category to bought within 30 days in a strong one, the share that buys after an offer rises from 0.7% to 60%; the average is 9.1%.

`python -I scripts/eda_dunnhumby.py ...` also writes `reports/eda_interactive.html` when plotly is installed (generated, not in git). Four charts: weekly trend by measure, weekday by hour, category explorer, and recency within each category.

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
- Weekday is used in the EDA only, not in any model. Digital/app features are **absent**. Membership (Target B) remains **mentor-dependent**.

# TARGET A — LABEL CONSTRUCTION SPEC (premium trade-up ≤30 days after coupon)

> Built on real dunnhumby fields. Leakage-safe by construction; proven by
> `tests/data/test_target_a_labels.py`. Produced by `scripts/build_target_a_labels.py`.

## Observation grain
**Customer × Target Category × Coupon Exposure Event** →
`(customer_id, campaign_id, target_commodity, exposure_day)`.

## Exposure (the anchor)
- A household **received campaign c** (`campaign_table`), and campaign c is active over
  `[START_DAY, END_DAY]` (`campaign_desc`). Coupons from a campaign are valid within that window
  (User Guide).
- **exposure_day = campaign START_DAY** (same for all recipients of c — the data has no
  per-household receipt timestamp). This is the honest, documented exposure anchor.
- **Exposure reliability:** TypeB/TypeC recipients get **all** campaign coupons; TypeA recipients
  get a behaviour-selected subset that is **not individually identifiable** (User Guide). So
  exposure is defined at **campaign level**, recorded in `campaign_type` for the model card.

## Target category
- A campaign's **coupon pool** (`coupon` → `product`) defines the promoted commodities.
- **Default (premium-focused):** `target_commodity` ∈ commodities that contain **≥1 private-label
  (BRAND=Private) product** in the campaign's coupon pool. Rationale: "premium trade-up" means the
  campaign actually offered premium coupons in that category. (~467 campaign-commodity pairs;
  ~408k observations.)
- **Alternative (configurable `--mode any`):** all commodities in the pool regardless of brand
  (~1,217 pairs; ~847k observations). Reported for sensitivity, not primary.

## Feature cutoff
- `feature_cutoff_day = exposure_day`. **All features must use only transactions with
  `day < feature_cutoff_day`.** (Enforced later in feature engineering; label file carries the
  cutoff so features can be joined safely.)

## Outcome window & label
- **Window (label definition v2, 2026-11-22) = half-open `[exposure_day, exposure_day + 30)`**: 30 day
  indices, `exposure_day` through `exposure_day + 29`. `window_end = exposure_day + 30` is **exclusive**.
- **label = 1** if the household purchases **≥1 premium (BRAND=Private) product in
  `target_commodity`** with `exposure_day ≤ day < exposure_day + 30`; else **0**.
- *v1 (until 2026-11-21) used `[exposure_day, exposure_day + 30]` inclusive, which is 31 day indices.
  On the real data 581 of 31,129 v1 positives (1.87%) came only from a purchase on day +30. Decision D-20.*
- Uses actual `transaction_data` rows joined to `product` (auditable premium flag). No proxy.

## Right-censoring
- Keep only observations whose last window day is observed: `window_end − 1 = exposure_day + 29 ≤ MAX_DAY`
  (MAX_DAY = 711, last transaction day).
- **Result on this data: 0 excluded** — every campaign starts ≤ day 659, so all 30-day windows are
  fully observed. (Guard implemented defensively regardless.)

## Overlapping exposures (brief §11.4)
- A household can receive several campaigns → the same `(customer_id, target_commodity)` may appear
  for multiple campaigns with **overlapping 30-day windows**.
- Each `(customer, campaign, commodity)` is kept as a **distinct observation** (distinct exposure
  event, distinct anchor), with:
  - `overlap_group_size` = count of observations sharing `(customer, commodity)`.
  - `is_earliest_in_group` = 1 for the earliest exposure in that group.
- **Training guidance:** use `is_earliest_in_group==1` (or group-aware CV on `(customer,commodity)`)
  to avoid duplicated/again-leaky positives. Documented, not silently dropped.

## Safe pre-cutoff context columns (not leaks)
- `prior_premium_in_commodity` = 1 if the household bought premium in `target_commodity` **before**
  `feature_cutoff_day`. Pre-cutoff only → safe. (Flags customers who were *already* premium buyers —
  the core propensity-vs-uplift caution: a positive may be a habitual premium buyer, not a converted
  one.)

## Outputs
- `data/processed/target_a_labels.parquet` (gitignored) — full label table.
- `reports/evaluation/target_a_label_stats.json` — counts, **positive base rate**, censoring,
  overlap, by-campaign-type breakdown.
- `data/processed/target_a_labels_sample.csv` (committed, 50 rows) — inspection sample.

## Honest limitations (for the model card)
- Exposure is campaign-level (TypeA coupons not individually known).
- Positives include **habitual premium buyers** → propensity ≠ incremental uplift (use X5 for uplift).
- Relative day numbers (no calendar) — seasonality is relative.

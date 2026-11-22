# Data Cleaning & Validation Report

> Canonical database built from **real** dunnhumby data. Cleaning = standardisation + validation, not fabricated row edits.

- Source: dunnhumby The Complete Journey (real data)
- Build time: 324.4s
- SQLite DB: `data/processed/bazaro.db`  ·  Parquet: `data/processed/canonical/`
- Checks: **23** run, **0** failed  →  **ALL PASSED**

## Table row counts

| Table | Rows | PK | Dup PK |
|---|--:|---|--:|
| `dim_product` | 92,353 | product_id | 0 |
| `dim_customer` | 2,500 | customer_id | 0 |
| `dim_store` | 582 | store_id | 0 |
| `dim_calendar` | 711 | day | 0 |
| `dim_campaign` | 30 | campaign_id | 0 |
| `dim_coupon` | 1,135 | coupon_upc | 0 |
| `fact_transaction_line` | 2,595,732 | txn_line_id | 0 |
| `fact_campaign_exposure` | 7,208 | — | — |
| `bridge_coupon_product` | 119,384 | ['coupon_upc', 'product_id', 'campaign_id'] | 0 |
| `fact_coupon_redemption` | 2,318 | — | — |
| `fact_membership` | 0 | — | — |
| `fact_promotion` | 36,786,524 | — | — |

## Checks

| Check | Result | Detail |
|---|---|---|
| dim_product.product_id unique | PASS |  |
| dim_customer.customer_id unique | PASS |  |
| dim_store.store_id unique | PASS |  |
| dim_calendar.day unique | PASS |  |
| dim_campaign.campaign_id unique | PASS |  |
| dim_coupon.coupon_upc unique | PASS |  |
| fact_transaction_line.txn_line_id unique | PASS |  |
| bridge_coupon_product.(coupon_upc, product_id, campaign_id) unique | PASS |  |
| transaction_line.product_id -> dim_product | PASS |  |
| transaction_line.customer_id -> dim_customer | PASS |  |
| transaction_line.store_id -> dim_store | PASS |  |
| campaign_exposure.customer_id -> dim_customer | PASS |  |
| campaign_exposure.campaign_id -> dim_campaign | PASS |  |
| bridge.product_id -> dim_product | PASS |  |
| bridge.campaign_id -> dim_campaign | PASS |  |
| bridge.coupon_upc -> dim_coupon | PASS |  |
| redemption.coupon_upc -> dim_coupon | PASS |  |
| promotion.product_id -> dim_product | PASS |  |
| promotion.store_id -> dim_store | PASS |  |
| transaction.quantity >= 0 | PASS |  |
| transaction.sales_value >= 0 | PASS |  |
| transaction.day in 1..711 | PASS |  |
| transaction.week_no in 1..102 | PASS |  |

## Observations (real data properties, not defects)

| Observation | Count | % | Note |
|---|--:|--:|---|
| positive retail_disc rows | 36 | 0.0014 | loyalty-discount reversals/adjustments; discounts are normally <= 0. Tiny fraction — kept verbatim, not altered. |
| zero-quantity rows (loyalty_price null) | 14,466 | 0.5573 | per-unit loyalty_price is undefined when quantity=0; left null by design. |

## Null coverage (selected)

- `dim_customer`: 2,500 households; demographics populated for ~801 (rest null — expected, only a subset has demographics).
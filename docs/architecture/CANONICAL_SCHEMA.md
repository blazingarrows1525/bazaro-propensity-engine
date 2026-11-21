# CANONICAL SCHEMA — Bazaro model (grounded in real dunnhumby fields)

> Every table/column below maps to a **verified** source field in dunnhumby Complete Journey
> (see `docs/data_sourcing/DATA_STUDY_DUNNHUMBY.md`). No field is invented to complete the model.
> Membership is **absent in the source** and is kept as a documented placeholder for mentor data
> (Target B) with real rows; it stays empty because dunnhumby has no membership data, and the clearly labelled synthetic layer is separate, in data/synthetic/ (D-14).

## Design principles
- Star-ish model: conformed dimensions + fact tables at explicit grains.
- Keys preserved from source (`household_key`, `product_id`, `store_id`, `basket_id`, `campaign`, `coupon_upc`).
- Time is **relative** (`day` 1–711, `week_no` 1–102) — no calendar dates. `dim_calendar` is derived from `day`.
- Premium = `product.brand = 'Private'` (auditable, from source).

## Dimensions

### `dim_customer` (grain: 1 row / household)
| Column | Source | Notes |
|---|---|---|
| customer_id (PK) | transaction_data.household_key | 2,500 households |
| classification_1..5 | hh_demographic.classification_1..5 | **intentionally anonymised ordered segmentation** — the User Guide gives these generic names on purpose (classification_1 = Group1..6, classification_3 = Level1..12, classification_4 = 1..5+, classification_2 = X/Y/Z, classification_5 = Group1..6). We **do not** map them to age/income/etc. (would be fabrication). |
| homeowner_desc, kid_category_desc | hh_demographic.HOMEOWNER_DESC / KID_CATEGORY_DESC | the two explicit demographic columns |
| has_demographics | derived | 1 if any demographic populated (**only ~801/2,500**; rest null) |

### `dim_store` (grain: 1 row / store)
| store_id (PK) | transaction_data.STORE_ID / causal_data.STORE_ID | 582 stores |

### `dim_product` (grain: 1 row / product) — 92,353 rows
| product_id (PK) | product.PRODUCT_ID | |
| manufacturer_id | product.MANUFACTURER | |
| department | product.DEPARTMENT | 44 values (level 1) |
| commodity_desc | product.COMMODITY_DESC | 308 values (level 2) |
| sub_commodity_desc | product.SUB_COMMODITY_DESC | 2,383 values (level 3) |
| **brand** | product.BRAND | **{Private, National}** → `is_premium = (brand='Private')` |
| curr_size | product.CURR_SIZE_OF_PRODUCT | nullable |

### `dim_calendar` (grain: 1 row / day 1–711, derived)
| day (PK) | transaction_data.DAY | relative day |
| week_no | transaction_data.WEEK_NO | 1–102 |
| rel_weekday | derived `(day-1) % 7` | 0–6 (absolute weekday unknown) |

### `dim_campaign` (grain: 1 row / campaign 1–30)
| campaign_id (PK) | campaign_desc.CAMPAIGN | |
| campaign_type | campaign_desc.DESCRIPTION | TypeA / TypeB / TypeC |
| start_day, end_day | campaign_desc.START_DAY/END_DAY | **exposure window** |

### `dim_coupon` (grain: 1 row / coupon_upc)
| coupon_upc (PK) | coupon.COUPON_UPC | 1,135 coupons |
| n_campaigns | count of distinct coupon.CAMPAIGN | 171 coupons belong to 2 to 6 campaigns, so no single campaign is stored here (B-03) |

## Facts

### `fact_transaction_line` (grain: basket_id × product line) — 2,595,732 rows
| Column | Source |
|---|---|
| basket_id (FK) | transaction_data.BASKET_ID (276,484 baskets) |
| customer_id (FK) | household_key |
| store_id (FK) | STORE_ID |
| product_id (FK) | PRODUCT_ID |
| day (FK) | DAY |
| trans_time | TRANS_TIME (HHMM) |
| week_no | WEEK_NO |
| quantity | QUANTITY |
| sales_value | SALES_VALUE (retailer revenue, net) |
| retail_disc | RETAIL_DISC (loyalty-card discount) |
| coupon_disc | COUPON_DISC (manufacturer coupon) |
| coupon_match_disc | COUPON_MATCH_DISC (retailer match) |
| *derived* loyalty_price | `(sales_value-(retail_disc+coupon_match_disc))/quantity` |
> "Basket" is the `basket_id` grouping within this fact (no separate basket table needed; a `dim_basket` can be materialised if required: basket_id, customer_id, store_id, day).

### `fact_campaign_exposure` (grain: household × campaign) — 7,208 rows  ← **Target A anchor**
| customer_id (FK) | campaign_table.household_key |
| campaign_id (FK) | campaign_table.CAMPAIGN |
| campaign_type | campaign_table.DESCRIPTION |
> Join to `dim_campaign` for `[start_day, end_day]` = the exposure window.

### `bridge_coupon_product` (grain: coupon × product × campaign) — 119,384 rows (raw 124,548 less 5,164 exact duplicates; B-03)
| coupon_upc (FK), product_id (FK), campaign_id (FK) | coupon.* |

### `fact_coupon_redemption` (grain: household × coupon × day) — 2,318 rows
| customer_id (FK), coupon_upc (FK), campaign_id (FK), day (FK) | coupon_redempt.* |

### `fact_promotion` (grain: product × store × week) — 36,786,524 rows
| product_id (FK), store_id (FK), week_no, display, mailer | causal_data.* |

### `fact_membership` — **placeholder, EMPTY** (mentor data only; Target B)
| customer_id, signup_day, eligibility, status | **NOT in dunnhumby**. Real table stays empty; the SYNTHETIC equivalent is `data/synthetic/bazaro_plus_membership_SYNTHETIC.parquet` (D-14) |

## Cardinalities (supported by source)
- customer 1:N transaction_line · store 1:N transaction_line · product 1:N transaction_line
- customer 1:N basket (basket_id) · basket 1:N line
- customer M:N campaign (via `fact_campaign_exposure`) · campaign 1:N coupon · coupon M:N product (bridge)
- customer 1:N redemption · coupon 1:N redemption
- product 1:N promotion · store 1:N promotion

## Privacy classification (per brief objective 1)
| Column | Class | Handling |
|---|---|---|
| customer_id (household_key) | quasi-identifier (pseudonymous) | **tokenize** (already pseudonymous; re-tokenise for exports) |
| demographic *_desc | quasi-identifier | **generalize/keep** (already grouped) |
| store_id | quasi-identifier | keep |
| product_id, brand, category | safe | keep |
| sales_value, discounts, quantity | safe (behavioural) | keep |
| day, week_no, trans_time | safe (relative) | keep |
No direct identifiers (names/email/address) exist in the source. See `docs/data_dictionary/DATA_DICTIONARY.md` for the full column list.

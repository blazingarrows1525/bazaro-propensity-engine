# DATA DICTIONARY — Bazaro canonical model (dunnhumby-grounded)

> Every column traces to a verified dunnhumby source field. Machine-readable copy:
> `docs/data_dictionary/DATA_DICTIONARY.csv`. Privacy classes per brief objective 1
> (direct identifier / quasi-identifier / sensitive / safe) with handling (drop/tokenize/generalize/keep).

## dim_customer
| Column | Source | Type | Key | Null | Privacy | Feature? | Target use |
|---|---|---|---|---|---|---|---|
| customer_id | transaction_data.household_key | int | PK | no | quasi (pseudonymous) | id | grain for A & B |
| age_desc | hh_demographic | cat | | yes (801/2500) | quasi | yes | no |
| income_desc | hh_demographic | cat | | yes | quasi | yes | no |
| homeowner_desc | hh_demographic.HOMEOWNER_DESC | cat | | yes | quasi | yes | no |
| hh_size | hh_demographic | ord | | yes | quasi | yes | no |
| kid_category | hh_demographic.KID_CATEGORY_DESC | cat | | yes | quasi | yes | no |

## dim_store
| store_id | transaction_data/causal_data.STORE_ID | int | PK | no | quasi | yes | no |

## dim_product
| Column | Source | Type | Key | Null | Privacy | Feature? | Target use |
|---|---|---|---|---|---|---|---|
| product_id | product.PRODUCT_ID | int | PK | no | safe | id | — |
| manufacturer_id | product.MANUFACTURER | int | | no | safe | yes | no |
| department | product.DEPARTMENT | cat(44) | | no | safe | yes | category def |
| commodity_desc | product.COMMODITY_DESC | cat(308) | | no | safe | yes | **target category (A)** |
| sub_commodity_desc | product.SUB_COMMODITY_DESC | cat(2383) | | no | safe | yes | category def |
| brand | product.BRAND | {Private,National} | | no | safe | yes | **premium label (A)** |
| is_premium | derived (brand='Private') | bool | | no | safe | yes | **Target A positive** |
| curr_size | product.CURR_SIZE_OF_PRODUCT | str | | yes | safe | maybe | no |

## dim_calendar
| day | DAY | int(1-711) | PK | no | safe | yes | window anchor |
| week_no | WEEK_NO | int(1-102) | | no | safe | yes | seasonality |
| rel_weekday | derived (day-1)%7 | int(0-6) | | no | safe | yes | weekday pattern |

## dim_campaign
| campaign_id | campaign_desc.CAMPAIGN | int(1-30) | PK | no | safe | yes | — |
| campaign_type | campaign_desc.DESCRIPTION | {TypeA,B,C} | | no | safe | yes | exposure semantics |
| start_day | campaign_desc.START_DAY | int | | no | safe | yes | **exposure window start (A)** |
| end_day | campaign_desc.END_DAY | int | | no | safe | yes | exposure window end |

## dim_coupon
| coupon_upc | coupon.COUPON_UPC | bigint | PK | no | safe | yes | — |
| n_campaigns | count of coupon.CAMPAIGN | int | | no | safe | — | a coupon can be in up to 6 campaigns (B-03) |

## fact_transaction_line (grain: basket × product line)
| Column | Source | Type | Key | Null | Privacy | Feature? | Target use |
|---|---|---|---|---|---|---|---|
| basket_id | BASKET_ID | bigint | FK | no | safe | agg | — |
| customer_id | household_key | int | FK | no | quasi | id | grain |
| store_id | STORE_ID | int | FK | no | quasi | yes | no |
| product_id | PRODUCT_ID | int | FK | no | safe | yes | **outcome join (A)** |
| day | DAY | int | FK | no | safe | yes | **outcome timing (A)** |
| trans_time | TRANS_TIME | int(HHMM) | | no | safe | yes | hour feature |
| week_no | WEEK_NO | int | | no | safe | yes | seasonality |
| quantity | QUANTITY | int | | no | safe | yes | no |
| sales_value | SALES_VALUE | float | | no | safe | yes | spend features |
| retail_disc | RETAIL_DISC | float | | no | safe | yes | loyalty signal |
| coupon_disc | COUPON_DISC | float | | no | safe | yes | no |
| coupon_match_disc | COUPON_MATCH_DISC | float | | no | safe | yes | no |
| loyalty_price | derived | float | | no | safe | yes | price features |

## fact_campaign_exposure (grain: household × campaign) — Target A anchor
| customer_id | campaign_table.household_key | int | FK | no | quasi | id | **observation (A)** |
| campaign_id | campaign_table.CAMPAIGN | int | FK | no | safe | yes | — |
| campaign_type | campaign_table.DESCRIPTION | cat | | no | safe | yes | exposure reliability |

## bridge_coupon_product (grain: coupon × product × campaign; B-03)
| coupon_upc | coupon.COUPON_UPC | bigint | FK | no | safe | — | — |
| product_id | coupon.PRODUCT_ID | int | FK | no | safe | — | target-category pool |
| campaign_id | coupon.CAMPAIGN | int | FK | no | safe | — | — |

## fact_coupon_redemption (grain: household × coupon × day)
| customer_id | coupon_redempt.household_key | int | FK | no | quasi | yes | redemption feature |
| coupon_upc | coupon_redempt.COUPON_UPC | bigint | FK | no | safe | yes | — |
| campaign_id | coupon_redempt.CAMPAIGN | int | FK | no | safe | yes | — |
| day | coupon_redempt.DAY | int | FK | no | safe | yes | redemption timing |

## fact_promotion (grain: product × store × week) — causal_data
| product_id | causal_data.PRODUCT_ID | int | FK | no | safe | yes | promo confounder |
| store_id | causal_data.STORE_ID | int | FK | no | safe | yes | — |
| week_no | causal_data.WEEK_NO | int | | no | safe | yes | — |
| display | causal_data.display | cat | | no | safe | yes | in-store display |
| mailer | causal_data.mailer | cat | | no | safe | yes | mailer feature |

## fact_membership — EMPTY (no real membership data). The SYNTHETIC Target B layer is documented in `docs/synthetic/TARGET_B_SYNTHETIC_ASSUMPTIONS.md` (D-14)
| customer_id | (mentor) | int | FK | — | quasi | — | **Target B grain** |
| signup_day | (mentor) | int | | — | sensitive | — | **Target B label** |
| eligibility, status | (mentor) | cat | | — | sensitive | — | eligibility/exclusion |

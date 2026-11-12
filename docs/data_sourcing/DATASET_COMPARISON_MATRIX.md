# DATASET COMPARISON MATRIX — Day 1

> Statuses: **CONFIRMED / NOT PROVIDED / NOT VERIFIED / ACCESS RESTRICTED / UNKNOWN / NOT APPLICABLE.**
> No inferred field is shown as confirmed. "Exposure proxy" = household-level *campaigns received*,
> which is weaker than per-coupon delivery/receipt — stated honestly.

## A. Primary target-relevant candidates

| Dimension | **dunnhumby Complete Journey** | **UCI Online Retail II** | **Acquire Valued Shoppers** |
|---|---|---|---|
| Provider | dunnhumby / 84.51° | Daqing Chen / UCI | Kaggle competition sponsor |
| Original source | dunnhumby.com/source-files | archive.ics.uci.edu/dataset/502 | kaggle.com/c/acquire-valued-shoppers-challenge |
| Download availability | Link on page (registration in practice) | **Direct `.xlsx` (43.5 MB) + `ucimlrepo`** | ACCESS RESTRICTED (login + rules) |
| Licence | **NOT stated on page** (academic/classroom; CONDITIONAL) | **CC BY 4.0** (verified) | Competition rules (restricted) |
| Usage restrictions | Academic/classroom use; redistribution unclear | Attribution | Competition-specific; redistribution restricted |
| Registration required | Yes (in practice) | No | Yes |
| Geography | USA (retailer) | UK retailer | USA |
| Records | ~2,500 households, 2 yrs (counts vary by version) | 1,067,371 rows | ~350M txn rows / ~300k shoppers (~22 GB) |
| Customers | CONFIRMED (household_id) | CONFIRMED (CustomerID; ~243k null) | CONFIRMED |
| Products | CONFIRMED (products table) | CONFIRMED (StockCode) | CONFIRMED (per offer) |
| Category hierarchy | CONFIRMED on full file (commodity/sub-commodity) — NOT VERIFIED on R sample | NOT PROVIDED | PARTIAL (category/brand/company) |
| **Premium / private-label** | **NOT VERIFIED** (products.brand Private/National — verify on original file) | NOT PROVIDED | NOT PROVIDED |
| **Coupon exposure** | PARTIAL — `campaigns` received (proxy) | NOT PROVIDED | CONFIRMED (offer made to customer) |
| Coupon redemption | CONFIRMED (`coupon_redemptions`) | NOT PROVIDED | CONFIRMED (repeat/redeem) |
| Membership | NOT PROVIDED | NOT PROVIDED | NOT PROVIDED |
| App events | NOT PROVIDED | NOT PROVIDED | NOT PROVIDED |
| Product prices | CONFIRMED (sales_value, discounts) | CONFIRMED (UnitPrice) | CONFIRMED |
| Known missingness | Version/count variance | ~243k rows null CustomerID; cancellations ('c') | Large scale; sparse offers |
| Known quality problems | Household vs row count ambiguity across mirrors | Returns/cancellations, negative qty | Size/compute burden |
| **Target A coverage** | **Strongest public** (exposure proxy + redemptions + private-label-if-verified + 30/90d windows) | None | Analog (offer→repeat, not premium-category) |
| **Target B coverage** | None | None | None |
| Suitability score (/100) | **78 (Conditional→Strong if premium verified)** | 58 (clean base, not targets) | 61 (gated + heavy + analog) |
| Final decision | **PRIMARY (Target A)** | **FALLBACK / clean base** | Consider (Day-2 if premium unverifiable) |

## B. Supplementary / methodology & context sources (not for merged customer base)

| Candidate | Role | Target support | Why kept | Hard limit |
|---|---|---|---|---|
| **Criteo Uplift** | Uplift / incrementality methodology (true treatment/control) | Demonstrates propensity-vs-uplift (brief's "incremental margin") | Only real randomized-exposure set found | Anonymised; no retail identity/category → **separate study**, never merged |
| **KKBox Churn** | Target B *methodology* (membership lifecycle, time-to-event, censoring) | Membership label mechanics only | Closest real subscription-lifecycle data | Music not retail; churn (members) not acquisition (non-members) → **separate study** |
| **Ta-Feng** | Basket/category EDA | None | Real grocery baskets w/ categories | 4-month span; no coupons/premium/membership |
| **Retailrocket** | App-behaviour feature pattern | None | view/addtocart/transaction event design | Hashed props; no coupons/membership |
| **Corporación Favorita / MoSPI HCES** | Seasonality / promotion / market context | None (customer-level) | Festive/seasonality + India market sizing | Aggregate / no customer_id |

## C. Rejected for target modelling (with reason)

- **Instacart** — order *sequence* only, **no absolute calendar dates** → cannot anchor 30/90-day calendar outcome windows. EDA only.
- **Corporación Favorita** — **no customer_id** (store-item-date grain). Context only.
- **Snapbizz / Actowiz / most Indian Kaggle "retail" uploads** — paid, catalog-scrape, or synthetic/undocumented → fail provenance/licence gates.

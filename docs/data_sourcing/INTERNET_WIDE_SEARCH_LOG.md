# INTERNET-WIDE DATASET SEARCH LOG — Day 1

> All times approximate **IST (UTC+5:30)**, 2026-11-12. Tooling: Claude Code `WebSearch`
> (US-region results) and `WebFetch` (public pages only). **Honesty note:** this is a
> documented multi-channel search, **not** a claim of an exhaustive internet crawl.
> Login-gated, paywalled and region-restricted sources were not accessed. Snippets are
> leads; licence/schema facts are taken from primary pages where fetched (marked ✔ verified).

## Coverage summary (Day 1)

- **Queries executed:** 12 WebSearch sessions + 4 primary-page WebFetch verifications.
- **Channel families covered (≥6):** (1) general web search, (2) Kaggle (datasets + competitions), (3) GitHub / code repos, (4) academic/papers (arXiv, Mendeley, university repos), (5) dataset registries (UCI, OpenML, Hugging Face mirrors), (6) government / public-sector (MoSPI `microdata.gov.in`).
- **Credible leads investigated:** 9 (dunnhumby Complete Journey, UCI Online Retail I/II, Acquire Valued Shoppers Challenge, Instacart, Corporación Favorita, Retailrocket, Criteo Uplift, KKBox Churn, Ta-Feng) + Indian context sources (MoSPI HCES, Mendeley NE-India, Snapbizz[paid]).
- **Primary-source schema/licence review (≥3):** UCI Online Retail II ✔, dunnhumby source-files page ✔, dunnhumby `completejourney` CRAN vignette ✔ (+ partial Kaggle/registry cross-checks).
- **Stopping rule:** additional queries were returning mostly mirrors (Baselight/Kaggle re-hosts), synthetic "retail transaction" uploads, vendor/marketing pages, or context-only aggregates — i.e. diminishing returns against the two binding gaps (coupon *exposure* + premium flag for Target A; non-member→signup labels for Target B). Query count (12) is below the prompt's aspirational 20; **depth of primary-source verification was prioritised over raw query count**, and a Day-2 extension plan is listed at the end.

## Search sessions

| # | Time (IST) | Channel | Query | Key result URLs | Candidate(s) | Source type | Follow-up | Limitations |
|---|---|---|---|---|---|---|---|---|
| 1 | ~18:35 | General/registry | `dunnhumby The Complete Journey dataset download transactions coupon campaign demographics` | dunnhumby.com/source-files; cran.r-project.org `completejourney`; 8451.com/area51 | **dunnhumby Complete Journey** | Original provider + R-package mirror | WebFetch source-files + CRAN vignette | Official page states no explicit licence; row/household counts vary by mirror (2,500 vs 801 vs 2,469) → verify on file |
| 2 | ~18:35 | Registry (UCI/OpenML) | `UCI Online Retail II dataset description attributes licence invoice customer` | archive.ics.uci.edu/dataset/502; api.openml.org/d/43368 | **UCI Online Retail II** (+ Online Retail I) | Original provider (UCI) | WebFetch UCI page ✔ | OpenML mirror lists CC0 vs UCI CC BY 4.0 → UCI authoritative |
| 3 | ~18:36 | Kaggle (competition) | `Kaggle Acquire Valued Shoppers Challenge dataset offer redemption repeat purchase history` | github.com/MathieuCliche/…; arxiv 2404.18209 (4DBInfer); r-bloggers 2014 | **Acquire Valued Shoppers Challenge** | Kaggle competition (via 3rd-party writeups) | Note offers+offer-details+transactions tables; ~350M rows / ~300k shoppers / ~22GB | Official Kaggle data tab not fetched (login); exact columns unconfirmed |
| 4 | ~18:36 | Kaggle (dataset) | `Instacart Market Basket Analysis dataset columns orders no prices no dates anonymized` | mavenanalytics.io/project/16029; kmezhoud docs | **Instacart Market Basket** | Kaggle dataset (via writeups) | 3.4M orders / 200k users; order *sequence* not calendar dates; no prices | "no dates/prices" consistent but unconfirmed from primary |
| 5 | ~18:40 | Kaggle (competition) | `Corporacion Favorita Grocery Sales Forecasting dataset store item date onpromotion no customer id` | rdrr.io/github/alexhallam/cfsales; ar5iv 1803.04037 | **Corporación Favorita** | Kaggle competition | store_nbr/family/item_nbr/onpromotion/sales; 125M train rows | **No customer_id** → store-item-date grain only |
| 6 | ~18:40 | Registry/academic | `Retailrocket recommender system dataset events view addtocart transaction visitorid itemid timestamp` | arxiv 2010.12540; rdrr bancommender; packtpub | **Retailrocket** | Kaggle dataset (Retail Rocket co.) | events(timestamp,visitorid,event,itemid,transactionid); 2.76M events; item props hashed | ~4.5 months; no coupons/membership |
| 7 | ~18:40 | Registry/academic | `Criteo uplift modeling dataset treatment control conversion visit features` | tensorflow.org/datasets/catalog/criteo; uplift-modeling.com; bohrium arxiv 2111.10106 | **Criteo Uplift** | Original provider (Criteo) + TFDS/sklift | 13.9M rows; f0–f11 hashed; treatment + visit/conversion labels | Anonymised; no retail semantics / customer identity |
| 8 | ~18:40 | General/vendor | `public dataset membership subscription signup conversion customer churn with signup date retail loyalty` | USPTO patents; tibco/atlas loyalty docs; upside report | *(none suitable)* | Vendor docs / patents | Confirms no clean public retail membership-signup dataset | Target B public gap confirmed |
| 9 | ~18:45 | Government (India) | `data.gov.in retail consumer household expenditure transaction microdata dataset India open data` | microdata.gov.in/…/catalog/108, /123, /105 (MoSPI HCES) | **MoSPI HCES** (2023-24, 66th, 61st rounds) | Government microdata (MoSPI) | Household survey aggregates, value terms, login-gated | **Not** customer-level transactions → context only |
| 10 | ~18:45 | Academic/Kaggle | `KKBox churn prediction dataset subscription membership_expire_date transactions registration WSDM` | arxiv 1802.03396; data.mendeley.com/datasets/mv3f8bdrvy; github RyuJiseung/WSDM_2018 | **KKBox Churn (WSDM 2018)** | Kaggle competition + Mendeley mirror | members/transactions/user_logs; membership_expire_date, is_cancel, is_churn; 30-day resubscribe window | Music subscription (not retail); churn (members) not acquisition |
| 11 | ~18:45 | Kaggle/general (India) | `Indian ecommerce retail customer transactions dataset Kaggle loyalty basket India grocery` | whylogs ecommerce (India grocery catalog); data.mendeley.com/datasets/5vr9vcwvrr (NE India); datarade Snapbizz | Mendeley NE-India; whylogs India grocery; Snapbizz(paid) | Mendeley / vendor / Kaggle mirrors | Mostly synthetic, catalog/price scrapes, or paid | No clean customer-level India loyalty+basket found |
| 12 | ~18:45 | Academic | `Ta-Feng grocery dataset transactions customer product category basket academic` | arxiv 1702.07158, 2109.14233; nicoleobrero MBA | **Ta-Feng** | Academic benchmark (Kaggle mirrors) | 817,741 txns / 32,266 customers / 4 months; customer+product+category+basket | Short 4-month span; no coupons/membership/premium; mirror licence unclear |

## Primary-source verifications (WebFetch)

| Target | URL | Verified facts |
|---|---|---|
| UCI Online Retail II ✔ | archive.ics.uci.edu/dataset/502 | 1,067,371 rows; 8 attrs (InvoiceNo, StockCode, Description, Quantity, InvoiceDate, UnitPrice, CustomerID, Country); 01/12/2009–09/12/2011; **CC BY 4.0**; DOI 10.24432/C5CG6D; direct `online_retail_ii.xlsx` (43.5 MB) + `ucimlrepo`. |
| dunnhumby source files ✔ | dunnhumby.com/source-files | "The Complete Journey": ~2,500 frequent-shopper households; "over two years"; household transactions + customer attributes + direct-marketing contact history; **no licence text on page**; download link + contact email; intended for academic/classroom use. |
| dunnhumby `completejourney` tables ✔ | cran.r-project.org `completejourney` vignette | Tables: `transactions`(household_id, store_id, basket_id, product_id, quantity, sales_value, retail_disc, coupon_disc, coupon_match_disc, week, transaction_timestamp), `campaigns`(households→campaigns received), `campaign_descriptions`(length active), `coupons`, `coupon_redemptions`, `demographics`, `products`(brand, description, …), `promotions`(product_id, store_id, display/mailer location, week). **Private/National value and commodity hierarchy NOT confirmed on this page** → verify on original dunnhumby product file (Day 2). **No membership/subscription table.** |

## Day-2 search extension plan (to reach prompt breadth targets)

- Fetch the **original dunnhumby/8451 Complete Journey** product file to confirm `BRAND = Private/National` and `COMMODITY_DESC`/`SUB_COMMODITY_DESC` (premium-flag gate for Target A).
- Attempt Kaggle **Acquire Valued Shoppers Challenge** and **Instacart** official data tabs (may require login → document as registration-gated).
- Query Zenodo / Figshare / Harvard Dataverse / OSF directly for "retail coupon exposure" and "loyalty membership signup".
- Query `data.gov.in` (distinct from `microdata.gov.in`) and Indian state portals directly by URL.
- Search Hugging Face Datasets + AWS Registry of Open Data for retail/coupon/subscription.

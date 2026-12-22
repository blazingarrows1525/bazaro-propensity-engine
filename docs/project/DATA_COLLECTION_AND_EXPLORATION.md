# Data Collection & Exploration — Complete Study Guide
### Bazaro Premium Trade-Up & Membership Propensity Engine

> **One self-contained document** covering everything about the data part of this project:
> how we found and chose the data, how we verified it, what's inside it, and what exploring it
> revealed. Read this to understand (and defend) the data foundation. Charts referenced here live
> in `reports/figures/`. Everything below is from **real data** — nothing is fabricated.
>
> Companion docs if you want to go deeper on one topic: search log (`docs/data_sourcing/`),
> canonical schema (`docs/architecture/`), data dictionary (`docs/data_dictionary/`).

---

## PART 0 — Why we need data at all (the problem in 30 seconds)

Bazaro is a fictional Indian grocer: ~600 stores, an app, 12M loyalty members. It sends the **same**
coupons to everyone; **<2%** get redeemed and much of the spend is wasted on people who'd have bought
anyway. We want to **predict** two things per customer so marketing can target smartly:

- **Target A — Premium Trade-Up:** probability of buying a **premium (private-label)** product in a
  **category** within **30 days** of a coupon.
- **Target B — Membership:** probability a **non-member** joins **Bazaro Plus** within **90 days**.

To predict these we need real shopping data with customers, products (incl. a premium flag), categories,
coupons/campaigns with timing, and — for Target B — membership signups.

---

## PART 1 — DATA COLLECTION (how we found and chose the data)

### 1.1 The search (what "collection" meant here)
We ran a **documented, internet-wide search** — **22 queries across 7 channel families** (general web,
Kaggle, GitHub, academic/arXiv, dataset registries like UCI/OpenML/Hugging Face, government portals
like India's MoSPI, and cloud catalogues), plus **5 primary-source verifications**. We did **not** claim
to crawl the whole internet; we logged every query and which channels were inaccessible.
Full log: `docs/data_sourcing/INTERNET_WIDE_SEARCH_LOG.md`.

### 1.2 Candidates we evaluated (and why most lost)
| Dataset | What it is | Why not chosen as primary |
|---|---|---|
| **dunnhumby The Complete Journey** | Real US grocery: transactions + coupons + campaigns + private-label flag, 2 yrs | **CHOSEN** — only public set that supports Target A end-to-end |
| UCI Online Retail II | Clean UK online retail, 1.07M rows, CC BY 4.0 | No categories/premium/coupons/membership → kept only as a bring-up base |
| X5 RetailHero | Real retail with a **randomized SMS test** (true uplift) | Premium flag unverified, generic target, Russian → kept as the **uplift** module |
| Instacart | 3.4M grocery orders | **No absolute dates** → can't anchor 30/90-day windows |
| Corporación Favorita | Store–item–date sales | **No customer ID** |
| Retailrocket / Taobao / Tmall | Web/app behaviour events | No coupons/premium/membership |
| Criteo / KKBox / Santander | Uplift / subscription / acquisition analogs | Not retail or not membership → methodology references only |
| MoSPI HCES (India) | Household expenditure survey | Aggregates, not customer-level → context only |

**The decisive fact:** *no single public dataset supports **both** targets.* Target A is well-supported
by dunnhumby; **Target B (membership) has no public source at all.**

### 1.3 Why dunnhumby won (scored 84/100)
It is the only public dataset with, together: real **customer-level** transactions, an **auditable
premium flag** (`BRAND = Private`), a **category hierarchy**, **coupon/campaign exposure with timing**,
coupon **redemptions**, and a **2-year** span (enough for 30- and 90-day windows). It also best matches
the brief's required schema (Customer, Store, Product→brand→category, Basket, Coupon, Campaign…).
Decision record: `docs/data_sourcing/DATASET_FEASIBILITY_VERDICT.md`.

### 1.4 Provenance, licence, acquisition (collection done properly)
- **Source (primary):** dunnhumby "Source Files" programme, official download (© 2023 dunnhumby / 84.51°).
- **Licence:** free for **academic / classroom** use; no explicit licence text on the page → we treat it
  as **non-redistribution**, so the raw files are **kept out of git** (only provenance is committed).
- **Integrity:** archive **sha256 `5e0a3d72…0558f9a`** recorded; the dataset shipped with its official
  **User Guide PDF** (the authoritative data dictionary), which we used to verify every field.
- **Target B gap:** escalated — a **mentor request** is drafted (`docs/data_sourcing/MENTOR_DATASET_REQUEST.md`).
  Per your rule, **no synthetic membership data** will be created.

---

## PART 2 — WHAT'S IN THE DATA (the 8 tables)

dunnhumby Complete Journey = **2,500 households, ~2 years, 2,595,732 transaction lines, 582 stores.**
Time is stored as **relative day numbers (day 1–711)** and **week 1–102** — *not* calendar dates.

| Table | Rows | In plain words | Key columns |
|---|--:|---|---|
| `transaction_data` | 2,595,732 | every line on every receipt | household_key, BASKET_ID, DAY, PRODUCT_ID, QUANTITY, SALES_VALUE, STORE_ID, discounts, TRANS_TIME, WEEK_NO |
| `product` | 92,353 | product catalogue + **premium flag** | PRODUCT_ID, **BRAND (Private/National)**, DEPARTMENT, COMMODITY_DESC, SUB_COMMODITY_DESC |
| `hh_demographic` | 801 | demographics (only 32% of households) | age/income/homeowner/household-size groups |
| `campaign_table` | 7,208 | **which household received which campaign** (=exposure) | household_key, CAMPAIGN, DESCRIPTION (TypeA/B/C) |
| `campaign_desc` | 30 | **when each campaign ran** | CAMPAIGN, START_DAY, END_DAY |
| `coupon` | 124,548 | coupons → the products they're valid on | COUPON_UPC, PRODUCT_ID, CAMPAIGN |
| `coupon_redempt` | 2,318 | which coupons each household redeemed | household_key, DAY, COUPON_UPC, CAMPAIGN |
| `causal_data` | 36,786,524 | weekly in-store display / mailer placement | PRODUCT_ID, STORE_ID, WEEK_NO, display, mailer |

**Three distinctions you must keep straight** (they're easy to confuse and examiners probe them):
- **Exposure** = a household *received* a campaign (`campaign_table`), active over `[START_DAY, END_DAY]`.
- **Redemption** = a household *used* a coupon (`coupon_redempt`).
- **Premium purchase** = a household *bought* a `BRAND=Private` product — this is the **outcome we predict**.

**Price note (from the User Guide):** `SALES_VALUE` is money the *retailer* receives (net of loyalty +
coupon-match discounts), not the shelf price. Shelf price must be reconstructed with the User-Guide formula.

---

## PART 3 — DATA EXPLORATION (profiling: is the data trustworthy?)

We profiled the real files (`scripts/profile_dunnhumby.py`). Findings:

### 3.1 Integrity & quality — the data is clean
- **100% referential integrity:** every transaction's PRODUCT_ID exists in `product` (0 orphans).
- **0 negative** quantities and **0 negative** sales values in this release (no corruption; no stray returns).
- Total sales ≈ **$8.06M** over the 2 years.
- **Premium flag confirmed on the real file:** `BRAND` = **National 78,537 / Private 13,816** (~15% of
  the catalogue is private-label).
- **Category depth:** 44 departments → 308 commodities → 2,383 sub-commodities.

### 3.2 Coverage — who is exposed / who redeems
- **1,584 / 2,500 households (63%)** received at least one campaign (so Target A has a real population).
- Only **434 / 2,500 (17%)** ever redeemed a coupon (redemption is sparse — another reason we predict the
  *purchase*, not the redemption).
- Demographics exist for only **801** households → demographic features are optional/partial.

### 3.3 Known limitations (write these in the model card)
1. **No calendar dates** (relative day 1–711) → only *relative* seasonality; can't map Indian festivals.
2. **US grocer in USD** — a documented stand-in for Bazaro/India.
3. **No app-event data** → the brief's "digital behaviour" features aren't available here.
4. **No membership table** → Target B needs mentor data.
5. **TypeA campaigns:** the *specific* coupons each customer got aren't identifiable → exposure is defined
   at **campaign level**.

---

## PART 4 — DATA EXPLORATION (EDA: what do shoppers look like?)

Script: `scripts/eda_dunnhumby.py` → 18 figures in `reports/figures/`.

| # | Figure | What it shows | Key number |
|---|---|---|---|
| 01 | `01_customer_spend.png` | 2-yr spend per household (right-skewed) | median **$2,158**, mean $3,223 |
| 02 | `02_baskets_per_household.png` | shopping trips per household | median **79** (~0.77/week) |
| 03 | `03_basket_value_size.png` | basket value & size | median **$17**, **5 items** |
| 04 | `04_top_departments.png` | where sales concentrate | top ~10 of 44 depts dominate |
| 05 | `05_private_label_share.png` | premium penetration by department | private-label = **27.8%** of revenue |
| 06 | `06_weekly_trend.png` | sales across weeks 1–102 | clear weekly variation |
| 07 | `07_hour_weekday.png` | time-of-day & weekday (inferred) | 5 pm peak; weekend = **34%** of sales |
| 08 | `08_exposure_premium_share.png` | premium share: exposed vs not | **27.9% vs 26.9%** |
| 09 | `09_redemption_lag.png` | days from campaign start to redemption | median **17 days** |
| 10 | `10_sales_concentration.png` | how much the biggest households contribute | top 20% = **53%** of sales |
| 11 | `11_growth_decomposition.png` | why sales climb early | households joining: **88 → 1,371** |
| 12 | `12_holiday_calendar.png` | Christmas and Thanksgiving, used to infer weekdays | days 3 and 4 = Sat and Sun |
| 13 | `13_selection_bias.png` | spend before any campaign started | **$778 vs $178** median |
| 14 | `14_recency_vs_conversion.png` | recent own-brand buyers buy again | **1% → 57%** |
| 15 | `15_category_conversion.png` | how much categories differ | median **5%**, milk **73%** |
| 16 | `16_weekday_hour_heatmap.png` | busiest times | Sunday 4 pm |
| 17 | `17_habit_category_heatmap.png` | habit and category together | **1% → 60%** |
| 18 | `18_month_start.png` | sales by day of the month | days 1–5 **+9.3%**, days 25–31 **−5.1%** |

### The two findings that shape the whole project
1. **Private-label is ~28% of revenue but only ~15% of the catalogue** → premium items sell hard; there is
   real room to grow premium (Target A is worth doing).
2. **Exposure barely moves premium share (27.9% vs 26.9%).** Combined with the label analysis (Part 6),
   this is the project's central caution: **being "likely to buy premium" (propensity) is mostly about who
   already buys premium — not proof the coupon caused it (uplift).** Honest metrics and, for true
   incrementality, a treatment/control design (the X5 module) are required.

---

## PART 5 — FROM RAW TO MODELLING TABLES (canonical schema, briefly)

We don't model the raw CSVs directly; we map them to clean **canonical tables** (facts + dimensions),
using **only fields the source actually has** (no invented columns):

- **Dimensions:** `dim_customer`, `dim_store`, `dim_product` (with `is_premium = BRAND=='Private'` and the
  3-level category), `dim_calendar` (day/week/relative-weekday), `dim_campaign` (with exposure window),
  `dim_coupon`.
- **Facts:** `fact_transaction_line` (receipts), `fact_campaign_exposure` (the Target-A anchor),
  `fact_coupon_redemption`, `fact_promotion` (display/mailer), and an **empty** `fact_membership`
  placeholder reserved for real mentor data.

Full design + ER diagram: `docs/architecture/CANONICAL_SCHEMA.md` and `ER_DIAGRAM.md`.
Column-by-column: `docs/data_dictionary/DATA_DICTIONARY.md`.

---

## PART 6 — WHERE EXPLORATION LEADS: the Target A label (how data becomes a question)

Using the explored data, we turned Target A into **408,404 yes/no observations** of the form
*(customer, category, coupon-exposure day)* — "did they buy premium in that category within 30 days?"

- **Positive base rate: 7.62%** (so accuracy is the wrong metric; we use lift & PR-AUC).
- **0 censored** — every campaign's 30-day window is fully observed within the 2 years.
- **Built leakage-safe** (features will use only pre-coupon data) and verified by **11 passing tests**.
- **The uplift caution, quantified:** households who **already** bought premium in that category convert at
  **21.7%**, vs **1.28%** for those who hadn't — a ~17× gap. A plain model will mostly re-find existing
  premium buyers. (Spec: `docs/features/TARGET_A_LABEL_SPEC.md`.)

---

## PART 7 — ONE-PARAGRAPH SUMMARY (say this in a review)

> "We ran a documented internet-wide search and chose dunnhumby's real *Complete Journey* grocery dataset —
> 2,500 households over two years — because it's the only public data with customer-level transactions, an
> auditable private-label (premium) flag, a category hierarchy, and timed coupon campaigns. We verified it
> at source (checksums, the official User Guide) and profiled it: it's clean (100% referential integrity,
> no negative values), ~28% of revenue is private-label, and 63% of households were campaign-exposed. EDA
> showed exposure barely shifts premium share, warning us that propensity isn't uplift. Membership (Target B)
> has no public data, so we've requested real data from the mentor rather than fabricate it. From the
> explored data we built a leakage-safe Target A label set — 408k observations, 7.6% base rate — ready for
> feature engineering."

---

### Quick file map (if you want to open the source material)
- Search & sources: `docs/data_sourcing/` (search log, source ledger, comparison matrix, verdict, manifest)
- Dataset study: `docs/data_sourcing/DATA_STUDY_DUNNHUMBY.md`
- Profiling output: `reports/profiling/`  · EDA charts: `reports/figures/`  · EDA write-up: `docs/analysis/EDA_FINDINGS.md`
- Schema: `docs/architecture/`  · Dictionary: `docs/data_dictionary/`  · Target A label: `docs/features/TARGET_A_LABEL_SPEC.md`
- Progress & briefing: `docs/project/PROJECT_PROGRESS.md`, `docs/project/OWNER_BRIEFING.md`

# DATA STUDY — dunnhumby "The Complete Journey" (REAL data, primary dataset)

> Produced from the actual downloaded files (not snippets). Profiled 2026-11-12 with
> `scripts/profile_dunnhumby.py` + a transaction-stats pass. JSON evidence:
> `reports/profiling/dunnhumby_profile.json`, `reports/profiling/dunnhumby_tx_stats.json`.
> Authoritative field definitions from the bundled **User Guide PDF**
> (`data/raw/dunnhumby_complete_journey/USER_GUIDE_extracted.txt`).

## Provenance
- **Source:** dunnhumby Source Files programme — "The Complete Journey" (© 2023 dunnhumby).
- **Acquired:** 2026-11-12 via official download. **zip sha256:** `5e0a3d72fe8562fe0ab995f70fb58b74359e8ec4bbccd1521e2b137da0558f9a` (~128 MB).
- **Bundled:** 8 CSVs + official User Guide PDF (data dictionary).
- **Access/licence:** free via dunnhumby's Source Files programme for academic/classroom use; no explicit licence text on the page → treat as **academic-use, non-redistribution assumed**; raw kept out of git.

## Tables (real counts)

| Table | Rows | Key columns | Role |
|---|--:|---|---|
| `transaction_data` | **2,595,732** | household_key, BASKET_ID, DAY, PRODUCT_ID, QUANTITY, SALES_VALUE, STORE_ID, RETAIL_DISC, COUPON_DISC, COUPON_MATCH_DISC, TRANS_TIME, WEEK_NO | Basket lines (receipt grain) |
| `product` | **92,353** | PRODUCT_ID, MANUFACTURER, DEPARTMENT, **BRAND (National/Private)**, COMMODITY_DESC, SUB_COMMODITY_DESC, CURR_SIZE_OF_PRODUCT | Product + **premium flag** + category |
| `hh_demographic` | **801** | household_key + classification_1..5, HOMEOWNER_DESC, KID_CATEGORY_DESC | Demographics (only 801/2,500 households) |
| `campaign_table` | **7,208** | household_key, CAMPAIGN (1–30), DESCRIPTION (TypeA/B/C) | **Which household received which campaign = EXPOSURE** |
| `campaign_desc` | **30** | CAMPAIGN, DESCRIPTION, START_DAY, END_DAY | **Campaign active window = exposure timing** |
| `coupon` | **124,548** | COUPON_UPC, PRODUCT_ID, CAMPAIGN | Coupon → redeemable products (per campaign) |
| `coupon_redempt` | **2,318** | household_key, DAY, COUPON_UPC, CAMPAIGN | Coupon redemptions |
| `causal_data` | **36,786,524** | PRODUCT_ID, STORE_ID, WEEK_NO, display, mailer | In-store display / mailer placement (promotions) |

## Key study facts (from the real transactions)
- **Households:** 2,500 · **Baskets:** 276,484 · **Products purchased:** 92,339 · **Stores:** 582
- **Time:** DAY 1–711 (~2 years), WEEK_NO 1–102. **Relative day numbers — NO absolute calendar dates.**
- **Monetary:** total SALES_VALUE ≈ **$8.06M**; **0 negative quantities, 0 negative sales** in this release (unusually clean — returns not present as negatives).
- **Referential integrity:** **100%** — every transaction PRODUCT_ID exists in `product` (0 orphans).
- **Exposure coverage:** **1,584 / 2,500 households (63%) received ≥1 campaign.**
- **Redemption:** only **434 / 2,500 households (17%) redeemed any coupon** (2,318 redemptions total — sparse).
- **Premium (private-label):** **13,816 Private** vs 78,537 National products (≈15% private-label) → auditable premium flag.
- **Category depth:** 44 departments → 308 commodities → 2,383 sub-commodities.

## Price semantics (from User Guide — important for features)
`SALES_VALUE` is dollars received by the retailer (net of loyalty + coupon-match discount), **not** shelf price. Use:
- Loyalty-card price = `(SALES_VALUE − (RETAIL_DISC + COUPON_MATCH_DISC)) / QUANTITY`
- Non-loyalty price = `(SALES_VALUE − COUPON_MATCH_DISC) / QUANTITY`

## Exposure semantics (critical for Target A)
- Exposure = **household received CAMPAIGN c**, active over `[START_DAY, END_DAY]` (`campaign_desc`).
- **TypeA:** each customer got a *subset* (16) of the campaign's coupon pool, **selected by prior behaviour — the specific 16 are NOT identifiable** (User Guide, p.5). **TypeB/TypeC:** every participant got **all** the campaign's coupons.
- ⇒ Exposure is reliable at **campaign level** (and coupon-pool level); **per-customer per-coupon exposure is only fully known for TypeB/C.** This is the honest exposure definition for the model card.

## Target feasibility on this real data
- **Target A (premium trade-up ≤30d after coupon): SUPPORTED.** Anchor = campaign exposure window; positive = purchase of a `BRAND=Private` product in the target COMMODITY within 30 days of exposure. Customer, premium flag, category, exposure window, purchases with day — all present and clean. Limitation: exposure is campaign-level (document in model card); define "target category" from the campaign's coupon pool commodities.
- **Target B (membership signup ≤90d): NOT SUPPORTED — no membership table.** Unchanged. The mentor confirmed no real data will come; Target B now uses a clearly labelled synthetic membership layer on these households (D-14).

## Canonical-schema mapping (confirmed source fields)
Customer=household_key · Store=STORE_ID (582) · Product=PRODUCT_ID (+MANUFACTURER, BRAND, DEPARTMENT/COMMODITY/SUB_COMMODITY, CURR_SIZE) · Basket=BASKET_ID · BasketLine=transaction_data row · Loyalty signal=RETAIL_DISC (loyalty-card discount) + campaign history · Coupon=COUPON_UPC · Campaign=CAMPAIGN (+desc window) · Redemption=coupon_redempt · Promotion=causal_data · Membership=**absent (mentor)**.

## Caveats to carry into the build
1. **No calendar dates** (relative day 1–711) → weekly/relative seasonality only; cannot map literal Indian festivals (brief's "festive seasons" is contextual).
2. **US grocery retailer, USD** (not India) — geography is a documented stand-in.
3. **Demographics sparse** (801/2,500) → demographic features optional/partial.
4. **Exposure is campaign-level** for TypeA (per-coupon not identifiable).
5. **No app-event data** → digital-behaviour features (brief §12.5) not available here.
6. **No membership** → Target B blocked pending mentor data.

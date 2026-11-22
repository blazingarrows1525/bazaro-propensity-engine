# DATASET FEASIBILITY VERDICT — decisive recommendation before build

> Written 2026-11-12 after a **second, deeper discovery pass** (prompted by the owner's
> requirement to commit to one dataset irreversibly). This supersedes the Day-1 shortlist's
> provisional pick and folds in newly verified evidence. Every claim traces to a primary
> source where possible; unverified items are labelled.

## The one fact that governs the choice

**No single public dataset natively supports BOTH Bazaro targets.**
- **Target A** (premium trade-up in a category within 30 days of a coupon) needs: customer + category + *auditable premium/private-label flag* + *coupon exposure timestamp* + subsequent purchase.
- **Target B** (a non-member signing up for Bazaro Plus within 90 days) needs: non-member population + eligibility + *membership signup date* + 90-day follow-up.

After two passes across general web, Kaggle, GitHub, academic, registries, cloud catalogues and Indian government portals, **Target A is well-supported by one dataset; Target B is supported by none in public retail data.** So "best and feasible" = the dataset that (1) supports Target A as a defensible supervised task, (2) best matches the brief's required retail schema, (3) is legally usable and reproducible, and (4) leaves the smallest, cleanest gap to fill for Target B.

## Verified head-to-head of the realistic *build-on-this* bases

| Criterion | **dunnhumby Complete Journey** | **X5 RetailHero** | UCI Online Retail II (have it) |
|---|---|---|---|
| Customer identity | ✅ household_id | ✅ client_id | ✅ CustomerID (20–25% null) |
| Transactions + timestamps | ✅ `transaction_timestamp` | ✅ 45.8M purchases (datetime documented; not re-verified this session) | ✅ InvoiceDate |
| Category hierarchy | ✅ department → product_category → product_type (**verified**) | ⚠️ level_1..4 (documented, not re-verified) | ❌ |
| **Premium / private-label flag** | ✅ **`products.brand` = Private/National (verified on primary)** | ⚠️ `is_own_trademark` (documented in competition sources, **NOT verified this session**) | ❌ |
| **Coupon / campaign exposure** | ✅ `campaigns` received + `campaign_descriptions` (**campaign-level proxy**) + `coupons` + `coupon_redemptions` (**verified**) | ✅ **`treatment_flg` = real randomized SMS exposure WITH control group** | ❌ |
| Loyalty signal | ✅ demographics + campaign history + discounts | ✅ `first_issue_date`/`first_redeem_date` (card tenure, **verified**) | ❌ |
| Store / basket structure | ✅ store_id, basket_id, lines | ✅ store_id, transaction_id, lines | ⚠️ invoice only (no store) |
| **Uplift / incremental margin** (brief's goal) | ❌ no control group (propensity only) | ✅ **true treatment/control → real uplift** | ❌ |
| Membership (Target B) | ❌ | ❌ | ❌ |
| Geography | USA grocery | Russia grocery | UK gift-ware |
| Time span | ~2 years (✅ 30d & 90d windows) | pre-communication history + outcome | 2 years |
| Licence / access | Free academic/classroom; **registration (manual)**; licence not stated → **CONDITIONAL**; R subset is CC0 | Competition data; **programmatic** via `scikit-uplift fetch_x5` / HuggingFace; licence not stated → verify | **CC BY 4.0, direct download (already acquired)** |
| Schema match to brief | ✅✅ **best** (brief's schema ≈ dunnhumby) | ✅ good | ⚠️ minimal |
| **Suitability score /100** | **84 (Strong)** | **76 (Strong, uplift-leaning)** | 58 |

### Why dunnhumby's score rose from 75 → 84
The single Day-1 blocker — "is there an auditable premium flag?" — is now **resolved CONFIRMED**: the `products` table (92,331 products) carries `brand` ∈ {Private, National} plus a 3-level category hierarchy, verified on the CRAN/rdrr primary docs. That turns Target A from "conditional" into "genuinely constructible."

## Recommendation (decisive)

### PRIMARY dataset to build the whole project on → **dunnhumby "The Complete Journey"**
It is the **best-fit and most feasible single base**:
- Only public dataset that supports **Target A as a real supervised task** — auditable premium flag + category + coupon/campaign exposure + redemptions + 2-year span for 30/90-day windows.
- **Richest match to the brief's required schema** (Customer, Store, Product SKU→brand→category, Basket, Basket Line, Loyalty/campaign, Coupon, Redemption, demographics) — you can build the canonical model, EDA, features, Target A model, API and dashboard end-to-end on it.
- Honest limitations to carry in the model card: exposure is **campaign-level** (which households received a campaign), not per-coupon delivery receipt; it is **US grocery**, so "festive/India seasonality" is contextual, not literal; **no membership** (Target B).

### SECONDARY (programmatic, for the incremental-margin / uplift module) → **X5 RetailHero**
The brief's goal is *"expected incremental margin vs today's blanket campaign"* — that is **uplift**, and **propensity alone cannot establish it**. X5 is the only base found with a **real randomized treatment/control**, so it is the right place to demonstrate true incrementality. Loaded programmatically, kept as a **separate study** (never merged as the same customers as dunnhumby).

> **SUPERSEDED (2026-11-21, decision D-14).** The mentor confirmed that no real membership data
> will be provided and approved a clearly labelled synthetic membership layer on the real dunnhumby
> households. The section below is the 2026-11-12 position, kept as history. Current design:
> `docs/synthetic/TARGET_B_SYNTHETIC_ASSUMPTIONS.md`.

### TARGET B (membership) → REAL mentor data only (NO synthetic — owner policy D-13) — *superseded, see note above*
No public retail dataset has membership-signup labels, and **synthetic data is prohibited for this project.** Therefore Target B can be built **only** on a real mentor-provided membership dataset:
1. **Send the mentor request now** (membership signup history) — this is now **mandatory and blocking**, not optional. Brief explicitly permits mentor data.
2. **Until real membership data arrives, Target B is held as a documented feasibility gap — it is NOT simulated.** The project ships Target A on real data; Target B ships as a model only if/when the mentor supplies real labels.
3. **Santander Product Recommendation** is kept purely as a **label-design reference** (how to frame "acquire, excluding existing owners" with censoring) — **not** as a data source and **not** merged with any dataset.

### KEEP (already acquired) → **UCI Online Retail II** for pipeline bring-up (open, working today).

## New candidates evaluated this pass (for completeness)
| Candidate | Relevance | Verdict |
|---|---|---|
| **X5 RetailHero** | Real SMS treatment/control + purchases + loyalty dates | **SECONDARY (uplift)** |
| **AmEx DataHack 2019 (coupon redemption)** | campaign_data + coupon_item_mapping + customer_demographics + transactions; predict redemption | Strong Target-A *analog* but predicts redemption (not premium purchase), no premium flag, gated → **supplementary/reference** |
| **Santander Product Recommendation** | customer×month product *acquisition* label (exclude owners) | **Target B methodology template** |
| **Olist (Brazil e-commerce)** | customers/orders/items/reviews/payments, 2016–2018, CC BY-NC-SA | Clean e-commerce base but **no coupons/premium/membership/loyalty** → not selected |
| **Taobao / Tmall IJCAI-16** | behavior (click/cart/buy); Tmall tied to a coupon app | App-behaviour/repeat-buyer analog; no premium/membership → context only |
| **`couponsretailer` R pkg** | 1,582 customers × 32 coupon campaigns, MIT | Too small; reference only |

## What this means for you (the irreversible commitment)
- **Commit to dunnhumby Complete Journey as the project's primary dataset.** It carries the project on its own for the schema, EDA, features, Target A, API and dashboard.
- Target B will **not** be real on any public data — that is a property of the problem, not of this choice. It is handled by mentor data and/or labelled synthetic regardless of which base you pick, so it does not argue against dunnhumby.
- If you would rather have a **fully programmatic, no-registration** base and are willing to accept a *generic purchase* target plus a real uplift capability, **X5 RetailHero** is the credible alternative primary. The trade-off is: dunnhumby = better Bazaro-schema + auditable premium + coupons (but manual registration, propensity-only); X5 = programmatic + real uplift + loyalty dates (but premium flag unverified, generic target, Russian retail).

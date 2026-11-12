# DATASET SHORTLIST, SCORING & RECOMMENDATION — Day 1

> **⚠️ SUPERSEDED IN PART by `DATASET_FEASIBILITY_VERDICT.md` (second deep pass).**
> Key update: dunnhumby's premium flag is now **CONFIRMED** (`products.brand` = Private/National),
> raising its score **75 → 84** and confirming it as PRIMARY. X5 RetailHero added as the
> uplift SECONDARY. Read the verdict doc for the decisive, current recommendation.

> Weighted score /100 (prompt §5.7). Hard gates (§5.8) override scores. Scores are Day-1
> judgements on verified evidence; dunnhumby's premium gate is **unverified** and capped
> accordingly until the original product file is inspected (Day 2).

## 1. Weighted scoring

| Criterion (weight) | dunnhumby CJ | UCI OR II | Criteo Uplift | KKBox | Ta-Feng |
|---|--:|--:|--:|--:|--:|
| Business objective alignment (20) | 16 | 7 | 9 | 7 | 7 |
| Schema & relationship quality (15) | 13 | 11 | 10 | 12 | 11 |
| Data completeness & consistency (20) | 15 | 15 | 17 | 15 | 13 |
| Temporal quality & coverage (15) | 13 | 11 | 6 | 13 | 7 |
| Provenance & documentation (10) | 7 | 10 | 8 | 7 | 5 |
| Access & usage rights (10) | 5 | 10 | 7 | 5 | 4 |
| Reproducibility & accessibility (10) | 6 | 10 | 8 | 6 | 6 |
| **Total** | **75** | **74** | **65** | **65** | **53** |
| Class | Conditional→Strong* | Conditional | Conditional | Conditional | Reject-ish |

\* dunnhumby rises to **Strong (≈82)** if `products.brand = Private/National` and the commodity hierarchy are confirmed on the original file; it is held at **75 (Conditional)** today because that premium gate is **NOT yet verified** and the licence is not stated on the page.

## 2. Two rankings (prompt §5.7 / §H)

**Ranking 1 — cleanest provenance & legally usable:** 1) **UCI Online Retail II** (CC BY 4.0, direct, verified) · 2) Criteo Uplift · 3) dunnhumby (licence unstated) · 4) KKBox/Ta-Feng (gated/mirror).

**Ranking 2 — best fit to Bazaro targets:** 1) **dunnhumby Complete Journey** (only public set with customer + coupons + campaigns + redemptions + private-label-if-verified) · 2) Acquire Valued Shoppers (offer→repeat analog) · 3) UCI OR II (clean base, no targets).

## 3. Target feasibility (separate, per brief)

### Target A — Premium Trade-Up (30-day, after coupon)
| Requirement | Best public support | Status |
|---|---|---|
| Customer identity | dunnhumby `household_id` | ✅ |
| Product / category identity | dunnhumby products + commodity (full file) | ✅ (verify hierarchy on file) |
| **Premium designation** | dunnhumby `products.brand` Private/National | ⚠️ **NOT VERIFIED** — Day-2 gate |
| **Coupon exposure timestamp** | dunnhumby `campaigns` received + `campaign_descriptions` active window | ⚠️ **PARTIAL** — household-campaign proxy, not per-coupon delivery receipt |
| Subsequent purchase within 30d | dunnhumby `transactions.transaction_timestamp` | ✅ |
**Verdict:** Target A is **conditionally supportable** on dunnhumby as a *campaign-exposure → private-label purchase in category within 30 days* task — **subject to verifying the premium flag and accepting campaign-level (not per-coupon) exposure semantics.** State this limitation in the model card.

### Target B — Bazaro Plus Membership (90-day, non-members)
| Requirement | Best public support | Status |
|---|---|---|
| Customer activity history | dunnhumby / any transaction set | ✅ |
| Existing membership status | — | ❌ NOT PROVIDED |
| Membership eligibility | — | ❌ NOT PROVIDED |
| **Membership signup date** | — (KKBox has subscription dates but music/churn, not retail acquisition) | ❌ NOT PROVIDED in retail |
| 90-day follow-up window | dunnhumby 2-yr span OK for windowing | ✅ (window only) |
**Verdict:** Target B is **NOT supported by any public retail dataset found.** It requires a **mentor-provided membership dataset** (brief explicitly permits this) or **clearly-labelled synthetic** membership events layered on the real customer base — usable only for pipeline/dashboard demonstration, never as real predictive evidence. KKBox may be used as a **separate methodology study** for the time-to-event/censoring mechanics.

## 4. Recommendation (Day-1, pending Friday gate)

- **PRIMARY:** **dunnhumby — The Complete Journey.** Drives Target A and the full canonical retail schema (Customer, Store, Product, Basket, Basket Line, Coupon, Campaign, Redemption). Acquisition = **manual** (registration; not auto-downloadable here). Day-2 must verify premium flag + licence terms before final approval → status **CONDITIONAL**.
- **FALLBACK / bring-up base:** **UCI Online Retail II** (CC BY 4.0, auto-downloadable today). Use to stand up the pipeline, validation and transaction EDA immediately while dunnhumby access is arranged. Does **not** satisfy either target.
- **SUPPLEMENTARY (separate studies, never merged as same customers):** Criteo Uplift (incrementality/uplift methodology), KKBox (Target B membership-lifecycle methodology), Ta-Feng/Retailrocket (basket & app-behaviour patterns), Favorita/MoSPI (seasonality & India context).
- **MENTOR ESCALATION:** **Required for Target B** (membership signup labels). Draft ready: `MENTOR_DATASET_REQUEST.md`.

## 5. Open issues → Friday (13 Nov) gate
1. Verify dunnhumby `products.brand` (Private/National) + commodity hierarchy on the **original file** → promotes/holds Target A.
2. Confirm dunnhumby **licence/terms** for a training project (page states none).
3. Arrange dunnhumby acquisition (registration) — manual, user-assisted.
4. Decide Target B route: mentor dataset vs labelled synthetic (recommend: request mentor now; build synthetic scaffold in parallel for demo only).
5. Acquire UCI OR II today as the guaranteed open base (next action, Day 1→2).

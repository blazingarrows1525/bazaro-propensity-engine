# PROJECT REQUIREMENTS — Bazaro Premium Trade-Up & Membership Propensity Engine

> Structured extraction of the original project brief. Source of truth:
> `references/RetailPropensity_01.pdf` (the Bazaro use-case brief) and
> `references/Propel Timeline Broucher DS.pdf` (the Tailwyndz Propel internship timeline).
> This file **preserves the brief's own terminology**. Where the master execution prompt
> (`references/Bazaro_Claude_Code_Master_Prompt_...md`) adds detail, it is labelled as
> *prompt guidance* and does not override the brief.
>
> Extraction date: 2026-11-12 (Day 1). Prepared by the implementation team (Claude Code).

---

## 1. Project identity

- **Title:** Premium Trade-Up & Membership Propensity Engine
- **Tagline (brief):** "Audience Intelligence on retail transaction, loyalty and app-behaviour data for a fictional grocery retailer, Bazaro."
- **Project type:** Data Science / Data Analytics training project (Tailwyndz Propel internship, DS–DA track).

## 2. Business context (verbatim intent from the brief)

- Bazaro runs **about 600 supermarkets** and a **shopping app** across **India**, with **12 million loyalty members**.
- Two margin levers:
  1. Getting shoppers to **trade up to the premium private-label range**.
  2. Selling **Bazaro Plus**, a **paid membership** with free delivery and member prices.
- Current state: every member gets the **same weekly coupons and membership offers**.
- Pain points: **fewer than 2% of coupons are redeemed**, **opt-outs are rising**, and **many coupons go to shoppers who would have bought anyway** (wasted / non-incremental spend).

## 3. Problem statement (verbatim intent)

Build an **end-to-end propensity system from scratch**. For every **active member**, estimate the probability that the member will:

- **(a)** buy from the **premium range in a target category within 30 days of receiving a coupon** → **Target A**
- **(b)** **sign up for Bazaro Plus within the next 90 days** → **Target B**

Train it on **basket, loyalty and app-behaviour data that reflects retail reality** (weekend and month-start peaks, festive seasons, promotions) and **preserves referential integrity**.

## 4. Goal (verbatim intent)

Deliver a **live, explainable propensity-scoring service and campaign dashboard**. Marketing should be able to choose the **top-N members for each offer** and see the **expected incremental margin** compared with today's blanket campaign.

## 5. Prediction objectives — precise definitions

### Target A — Premium Trade-Up Propensity
- **Conceptual target:** `P(customer purchases a qualifying premium product in the target category within 30 days after coupon exposure)`
- **Prediction grain:** `Customer × Target Category × Coupon Exposure Timestamp`
- **Outcome window:** `[exposure_timestamp, exposure_timestamp + 30 days]`
- **Positive label:** at least one qualifying **premium** product purchased in the target category during the window, from **actual transaction records** and an **auditable premium classification**.
- **Caution (brief + prompt):** coupon *redemption* ≠ coupon *exposure*; redemption ≠ a subsequent premium purchase. Exposure semantics (delivered / notified / available / received) must be stated from what the dataset actually provides.

### Target B — Bazaro Plus Membership Propensity
- **Conceptual target:** `P(eligible non-member acquires Bazaro Plus within 90 days after observation timestamp)`
- **Prediction grain:** `Customer × Observation Timestamp`
- **Outcome window:** `[observation_timestamp, observation_timestamp + 90 days]`
- **Eligibility:** customer exists; active (if source supports the distinction); eligible for Bazaro Plus (if available); **not already a member** at prediction time.
- **Label:** `1` = first valid membership acquisition within 90 days; `0` = no acquisition across a **fully observed** 90-day window. Right-censor observations without complete follow-up — **do not** auto-assign `0`.

## 6. Minimum success criteria (brief)

| Metric | Target | Notes |
|---|---:|---|
| Top-decile lift | **≥ 3.0×** | On an out-of-time test set. Define lift as positive rate in top-scored 10% ÷ positive rate in the full evaluation population. |
| PR-AUC | **≥ 4× the positive base rate** | Bounded by 1.0; if base rate is high, 4× may be mathematically unreachable — report the base rate honestly. |
| Calibration (ECE) | **≤ 0.02** | Fit calibration only on a valid validation procedure, never on the test set. |

These are **success criteria, not guaranteed results**. If unmet, report actual metrics, investigate causes, recommend realistic improvements. **No leakage, no test-set manipulation, no selective reporting.**

## 7. Objectives list (brief, Section "OBJECTIVES")

1. **Schema and privacy design.** Document the retail schema: Customer, Store, Product (SKU → brand → category), Basket, Basket Line, Loyalty Points, App Event, Coupon/Redemption and Membership. Cover relationships, cardinality (**1 customer : N baskets : N lines; 1 store : N baskets**), distributions and seasonality, and draw an **ER diagram**. Tag every column as **direct identifier / quasi-identifier / sensitive / safe**, with a handling rule (**drop / tokenize / generalize / keep**).
2. **Data sourcing.** Search for suitable datasets yourself (public sources, government open-data portals, academic repositories) covering shopping baskets, loyalty, coupons and customer behaviour. Document each source, its **licence, size, time span and gaps**, and **map it to the schema**. **If no suitable dataset is found, ask the mentor**, who will provide a dataset for this assessment.
3. **Data validation and quality.** *DIY — explore options.*
4. **EDA and point-in-time features.** *DIY — explore options.*
5. **Modelling.** Start with a **baseline**, then train a **gradient-boosted model on a time-based split**. *DIY — explore options.*
6. **MLOps and hosting.** *DIY — explore options.*
7. **Business readout.** *DIY — explore options.*

## 8. Deliverables (brief, "DELIVERABLES")

- **GitHub repo** with regular commits.
- **Data dictionary.**
- **Architecture diagram** and **ER diagram.**
- **Data-sourcing note** and **data-quality report.**
- **Model card.**
- **Dockerfile.**
- **Live API URL** and **dashboard URL** — *only if genuinely deployed.* A working local service beats a fictitious one.
- **10–12 slide weekly progress deck.**

## 9. Canonical entities to model (prompt guidance, consistent with brief)

Customer, Store, Product, SKU, Brand, Category, Basket, Basket Line, Loyalty Points, App Event, Coupon, Coupon Exposure/Delivery, Coupon Redemption, Membership, Campaign/Offer, and a Calendar/Date dimension if justified. Model only relationships the **actual source supports** — do not invent fields to complete the ER diagram.

## 10. Hard constraints and integrity rules (brief + prompt + Part IV)

1. A dataset is not approved merely because it downloads.
2. Size does not establish quality.
3. A basket dataset does not automatically support coupon propensity.
4. Coupon **redemption** ≠ coupon **exposure**.
5. Purchase history does not automatically support **premium** classification.
6. A transaction table does not automatically support **membership conversion**.
7. Unrelated datasets must **not** be joined as if customer IDs refer to the same people.
8. **Synthetic data** is allowed for pipeline tests and clearly-labelled demos — **never as evidence of real-world predictive performance**.
9. **Propensity ≠ uplift**; propensity ranking alone does not establish causal incremental margin. Label projections **"scenario-estimated margin"** unless a valid experiment exists.
10. Negative labels require **complete** future observation windows (right-censoring).
11. Temporal features must not use information from after prediction time (no leakage).
12. A local tested prototype is preferable to a fictitious/broken deployment.
13. Every reported metric must have a reproducible evaluation process.
14. If critical fields are unavailable, **escalate to the mentor promptly** and document the limitation.
15. Never fabricate a source, download, licence, statistic, experiment, test result, deployment URL or metric.

## 11. Timeline reconciliation (brief brochure vs. accelerated sprint)

**Propel brochure (`Propel Timeline Broucher DS.pdf`) — 8-week schedule (dates imply 2025 calendar):**

| Week | Focus | Start | End | Note |
|---|---|---|---|---|
| 1 — Exploration & Foundation | Technical base, self-learning, exploratory DS | Wed 21 Oct | Sun 25 Oct | 19–20 Oct holiday |
| 2 — Data Gathering & Planning | Gather, profile, prepare data | Mon 26 Oct | Fri 30 Oct | |
| 3 — Data Gathering & Planning | Refine datasets, EDA, define modelling objectives | Mon 02 Nov | Fri 06 Nov | |
| 4 — Base Model | Data transformation and workflow implementation | Mon 09 Nov | Fri 13 Nov | |
| Examination / Festival Break | Academic / examination break | Sat 14 Nov | Sun 13 Dec | |
| 5 — Model Improvement & Fine Tuning | First-cut model + benchmarks | Mon 14 Dec | Fri 18 Dec | |
| 6 — Documentation & Deployment | Deployment + documentation | Mon 21 Dec | Fri 25 Dec | |
| 7 — Data Visualization Activities | Visualization & storytelling (Power BI) | Mon 28 Dec | Thu 31 Dec | |
| 8 — Evaluation & Closure | Final evaluations, presentations, feedback | Mon 04 Jan | Fri 08 Jan | 1 Jan New Year |

**Accelerated 21-day sprint (master prompt) — 2026 dates:** Day 1 = Thu **12 Nov 2026**; first mandatory dataset gate = Fri **13 Nov 2026**; target completion = Wed **2 Dec 2026**.

**Reconciliation note (important):** The brochure does not state its calendar year and its dates match a 2025 calendar; the master prompt runs a 2026 sprint. **The accelerated sprint overlaps the brochure's Examination/Festival break.** Therefore this sprint is presented as an **execution plan aligned to the brochure's stages, not a replacement for the full training calendar**, and it must **not assume mentor availability** during the break. See `SPRINT_PLAN.md`.

## 12. Day-1 scope boundary

Day 1 and the Friday 13 Nov gate are **dataset discovery, verification and a defensible dataset decision only**. Do **not** train models, build the dashboard, or begin feature engineering until the dataset passes the acceptance gate.

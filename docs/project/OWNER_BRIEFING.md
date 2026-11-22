# OWNER BRIEFING — understand your project (plain English)

> Written so you can explain this project confidently in a technical review. Read top to bottom once.

## 1. What are we building, in one sentence?
A system that scores each shopper with a **probability** of doing something valuable, so the marketing
team can send offers to the **right** people instead of everyone — and measure the money that creates.

Bazaro is a (fictional) Indian grocery chain: ~600 stores, an app, 12M loyalty members. Today they
send the **same** weekly coupons to everyone. **<2% of coupons are redeemed**, and many go to people
who would have bought anyway (wasted money). We fix the targeting with data science.

## 2. The two things we predict (the "targets")
- **Target A — Premium Trade-Up:** *Will this customer buy a **premium (private-label)** product in a
  **specific category** within **30 days** of getting a coupon?* → helps push higher-margin own-brand goods.
- **Target B — Membership:** *Will a non-member sign up for **Bazaro Plus** (paid membership) within
  **90 days**?* → grows subscription revenue.

We score people, rank them, pick the **top-N**, and estimate the extra margin vs blanketing everyone.

## 3. The data we're using (and why)
We searched the whole public internet (22 searches, documented) and chose **dunnhumby "The Complete
Journey"** — **real** data from a US grocer: **2,500 households, 2 years, 2.6 million purchase lines,
582 stores.** It's the only public dataset rich enough to actually build Target A. It has 8 linked tables:

| Table | In plain words | Why it matters |
|---|---|---|
| `transaction_data` | Every line on every receipt (who, what, when, how much) | the behaviour we learn from |
| `product` | Product catalogue, incl. **BRAND = Private/National** and category | **Private = "premium" own-brand** → defines Target A |
| `campaign_table` | Which household **received** which marketing campaign | this is "**coupon exposure**" |
| `campaign_desc` | When each campaign ran (start/end day) | the 30-day clock starts here |
| `coupon` / `coupon_redempt` | Coupons offered, and which were redeemed | promotion detail |
| `causal_data` | Which products were on display / in the mailer each week | store effects (a confounder) |
| `hh_demographic` | Age/income/etc. for 801 households | optional extra features |

**Important honesty points you should know:**
- Time is stored as **"day 1 to 711"**, not real calendar dates → we can study weekly patterns but
  **cannot** map real Indian festivals. The data is a **US** grocer standing in for Bazaro.
- There is **no membership table** → Target B cannot be built on real membership data. *(Superseded on
  2026-11-21, decision D-14: the mentor approved a clearly labelled synthetic membership layer on these
  households; see `docs/synthetic/TARGET_B_SYNTHETIC_ASSUMPTIONS.md`.)*
- "**Exposure**" (got the campaign) is not the same as "**redemption**" (used the coupon), which is not
  the same as "**bought premium**" (the outcome). We model the real outcome: a premium purchase.

## 4. Key concepts you'll be asked about
- **Base rate:** how common the "yes" is. Target A base rate = **7.6%** (so a dumb model guessing "no"
  is 92.4% accurate but useless — that's why we use PR-AUC and lift, not accuracy).
- **Leakage:** using information from *after* the prediction moment. It makes models look great and fail
  in reality. We **forbid** it: features use only data *before* the coupon; we wrote **11 tests** that
  prove the labels respect the time boundary.
- **Right-censoring:** you can't label someone "didn't convert in 30 days" unless you actually have
  30 days of future data for them. We only keep observations with a fully-observed window.
- **Propensity vs uplift (the big one):** *propensity* = "likely to buy." *Uplift* = "buys **because of**
  the coupon." Our data shows households who **already** bought premium convert at **21.7%** vs **1.3%**
  for others — so a propensity model mostly re-finds existing premium buyers. To prove the coupon
  *caused* extra sales, you need a treatment/control experiment — that's why we keep the **X5 RetailHero**
  dataset (which has a real randomized test) as a separate "uplift" module.

## 5. What we've actually built so far (all on real data, nothing faked)
1. Project set up, requirements written from the brief.
2. Datasets researched, verified, and chosen (full paper trail).
3. dunnhumby downloaded, checksummed, profiled (it's real and clean).
4. **EDA** — 9 charts + findings (spend, baskets, categories, premium share, seasonality, exposure).
5. **Canonical schema** — how the 8 raw tables become clean modelling tables (+ ER diagram, data dictionary).
6. **Target A labels** — the 408,404 "questions" the model will answer, built leakage-safe and tested.

## 6. What's next (the road to the finished project)
Features → baseline model → gradient-boosted model → honest evaluation (lift, PR-AUC, calibration) →
explainability → a local API → a dashboard → Docker → docs → a 10–12 slide deck.
**Target B waits on your mentor's membership data.** Full step-by-step status is in
`docs/project/PROJECT_PROGRESS.md` (updated after every step).

## 7. How to talk about it (one paragraph you can say out loud)
> "We built a propensity engine on the real dunnhumby grocery dataset. For premium trade-up, we define a
> leakage-safe label — did a customer buy a private-label product in a coupon's category within 30 days of
> exposure — giving a 7.6% base rate across 408k observations. We're careful to separate propensity from
> causal uplift, because most 'converters' were already premium buyers; for true incrementality we use a
> separate dataset with a randomized treatment. Membership prediction needs real labelled data we've
> requested from the mentor, since we don't fabricate data."

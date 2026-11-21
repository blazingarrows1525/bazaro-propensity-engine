# MENTOR DATASET REQUEST (DRAFT) — Target B membership labels

> **Status: ANSWERED 2026-11-21.** No real membership data will be provided; synthetic Target B approved (D-14).
> Original draft kept below for the record.
>
> **Former status: DRAFT for the project owner to review and send.** The brief explicitly states:
> *"If you cannot find a suitable dataset, ask your mentor, who will provide a dataset for this assessment."*
> This request is **evidence-backed** and asks only for what the public search could not supply.
> Do not send until the project owner approves. (Mentor may be on the exam/festival break — see RISK R-06.)

---

**Subject:** Bazaro Propensity Engine — data request for Target B (membership conversion) + optional Target A enrichment

Hi Madhav Bhaiya,

I've completed Day-1 internet-wide dataset discovery for the Premium Trade-Up & Membership Propensity Engine (search log, comparison matrix and scoring are in the repo under `docs/data_sourcing/`). Summary of what the public search established:

**Target A (premium trade-up after coupon, 30 days) — conditionally supportable.**
The **dunnhumby "The Complete Journey"** dataset provides customer-level transactions, campaigns received, coupons and coupon redemptions over ~2 years, which supports a defensible *campaign-exposure → private-label purchase in category within 30 days* task. Two items I'm still verifying: (a) the product-level **private-label / premium** flag on the original file, and (b) that **campaign-level exposure** (not per-coupon delivery receipt) is acceptable as the exposure definition.

**Target B (Bazaro Plus membership signup within 90 days for non-members) — NOT supported by any public dataset.**
No public retail dataset I found contains **membership status, eligibility, or a signup date** alongside customer transactions. (The KKBox WSDM dataset has subscription lifecycle fields but it is music streaming and models *churn of existing members*, not *acquisition of non-members* — so it is only a methodology analog, not a valid label source.)

**Could you provide an anonymised assessment dataset** for this project containing, where available:
- Customer-level transaction data (customer ID, basket, line items, timestamps).
- Product / SKU / category mappings, incl. a **premium / private-label** designation.
- Customer loyalty information (tenure, points, redemption).
- Coupon issue / delivery / **exposure** / redemption history (ideally with exposure timestamps).
- **Membership signup history** (signup date, eligibility, active/inactive) — this is the critical gap for Target B.
- App-event data (sessions, views, add-to-cart), if available.
- A data dictionary, coverage period, and pseudonymisation/anonymisation details.
- Confirmation of permitted usage for this training project.

If a full real dataset isn't available, is a **benchmark or clearly-labelled synthetic prototype acceptable** for Target B (used only to demonstrate the pipeline, API and dashboard, never reported as real predictive performance)? I'll keep real, benchmark and synthetic data strictly separated and documented either way.

Thanks,
Harsh

---

### Exact fields missing and why they are necessary

| Field | Needed for | Why it cannot be substituted |
|---|---|---|
| Membership signup date | Target B label (`1` if signup within 90 days) | No signup event ⇒ no label can be constructed; assigning `0` to everyone is invalid. |
| Existing membership status + eligibility | Target B population (exclude current members; restrict to eligible) | Required to define the at-risk non-member population per the brief. |
| Premium / private-label product flag | Target A positive label | Premium must be auditable, not inferred from price alone. |
| Coupon exposure timestamp | Target A observation anchor | Redemption ≠ exposure; exposure time anchors the 30-day outcome window. |

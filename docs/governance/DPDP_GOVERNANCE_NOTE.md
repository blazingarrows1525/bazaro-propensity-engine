# Data protection note — Digital Personal Data Protection Act, 2023 (DPDP)

> Scope set by the mentor (2026-11-21): no fixed template or depth. This note records how the
> prototype handles personal data and what a production Bazaro deployment would need. It is a
> design note, not legal advice.

## 1. What the prototype holds

| Data | Personal data? | Handling |
|---|---|---|
| dunnhumby households | Pseudonymous: integer keys, anonymised demographic bands, no names or contact details | Kept local and gitignored; only aggregate reports and 50-row samples are committed |
| Transactions | Linked to pseudonymous keys | Kept local and gitignored |
| Synthetic membership events | No new personal data; simulated events on the same keys | Labelled `is_synthetic = 1` and kept in `data/synthetic/` |
| Models | Trained parameters only; no rows are stored in the model files | Gitignored |

The prototype processes a public research dataset under its licence. DPDP obligations bite when
Bazaro runs the engine on its own Indian customers.

## 2. What a production deployment needs

| DPDP principle | What the engine would do |
|---|---|
| **Notice and consent** (sections 5 and 6) | Collect purchase history for "personalised offers and membership invitations" under a clear notice, with a separate, withdrawable consent for profiling and marketing. Customers who withdraw drop out of scoring at the next run. |
| **Purpose limitation** | Scores are used only for coupon targeting and membership invitations. They are not used for pricing, credit or exclusion decisions, as both model cards already state. |
| **Data minimisation** | The model needs only basket history, coupon use and coarse household bands. Names, phone numbers, addresses and payment data never enter the feature store. |
| **Pseudonymisation** | The scoring service works on a tokenised customer ID. The mapping to real identities stays in the CRM, outside the engine. |
| **Retention** (section 8(7)) | Features use at most 365 days of history. Raw transactions older than the longest window plus an audit buffer are deleted or aggregated. Scores are kept only as long as the campaign that used them. |
| **Accuracy and correction** | Scores are recomputed from source data at each run, so a corrected purchase record flows through automatically. |
| **Data principal rights** (sections 11 to 13) | Access: show the customer which offers they were scored for. Erasure: delete the customer's rows and exclude the token from future runs. Grievance: route requests through Bazaro's grievance officer. |
| **Security safeguards** (section 8(5)) | Role-based access to the feature store, encryption at rest and in transit, and no personal data in logs. The API returns scores and reason codes only. |
| **Breach notification** (section 8(6)) | Follow Bazaro's incident process and notify the Data Protection Board and affected customers. |
| **Children's data** (section 9) | Household-level data only, with no profiling of individual minors. Both prototype models take the household child-band field (`demo_kid_category`) as an input. Since demographics carry almost no weight, production should review that field and drop it if it is not needed. |

## 3. Fairness and explanation
Demographic bands carry almost no weight in Target A (SHAP shares near zero). Each score is
explained with its top SHAP reasons, so a reviewer can see why a household was selected.

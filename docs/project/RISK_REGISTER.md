# RISK REGISTER

> **Planning-phase register (2026-11-12 onwards), kept as history.** Current technical risks are
> tracked in `docs/project/TECHNICAL_RISK_REGISTER.md`.

> Likelihood (L) / Impact (I): Low / Med / High. Status updated each session.

| ID | Risk | L | I | Mitigation | Status |
|---|---|---|---|---|---|
| R-01 | **No single public dataset supports both Target A (coupon exposure + premium) and Target B (membership signup).** This is the central, expected risk. | High | High | Evaluate targets separately; prepare composite strategy with strict join rules; prepare mentor dataset request; allow labelled synthetic for pipeline/demo only. | **Open** — under active investigation Day 1–2. |
| R-02 | Coupon **exposure** (not just redemption) is absent in public retail data. | High | High | Flag Target A as not fully supervised-learnable from public data; document exact missing field; escalate to mentor. | Open |
| R-03 | **Premium / private-label** designation not present as an auditable field. | Med | High | Require documented or defensible auditable mapping; never infer premium from price alone without explicit approval. | Open |
| R-04 | Kaggle/registration-gated data cannot be auto-acquired this session. | High | Med | Prefer open directly-downloadable sources for acquisition; document manual steps for gated ones. | Open (see B-01) |
| R-05 | WebSearch is US-region → Indian portals under-represented. | Med | Med | Query `data.gov.in` and Indian sources directly by URL. | Open |
| R-06 | Mentor unavailable during exam/festival break → escalation delay. | Med | Med | Prepare mentor request early; proceed with public-data MVP + clearly-labelled synthetic for unsupported targets. | Open |
| R-07 | Success metrics (lift ≥3×, PR-AUC ≥4× base rate, ECE ≤0.02) may be unattainable on available data. | Med | Med | Report honestly; investigate causes; recommend realistic improvements; never manufacture success. | Open |
| R-08 | Temporal leakage in point-in-time features / label windows. | Med | High | Dedicated leakage unit tests; chronological splits; right-censoring. | Planned (Phase B) |

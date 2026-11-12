# SPRINT PLAN — Bazaro Propensity Engine (21-day accelerated execution)

> This is an **execution plan aligned to the Propel brochure's stages**, not a replacement
> for the formal 8-week training calendar. The sprint overlaps the brochure's
> **Examination / Festival Break (Sat 14 Nov – Sun 13 Dec)**; **mentor availability is not assumed**
> during it. See `PROJECT_REQUIREMENTS.md` §11 for the timeline reconciliation.

## Dates
- **Day 1:** Thu 12 Nov 2026 · **Dataset gate (P0):** Fri 13 Nov 2026 · **Target completion:** Wed 2 Dec 2026.

## Effort model
- ~5–6 focused hours on a normal working day; ~2–4 hours on weekend days; contingency buffer retained. No 12-hour days.

## Phases

| Phase | Dates | Theme | Exit criterion |
|---|---|---|---|
| **A — Data foundation** | 12–18 Nov | Research, acquisition, validation, canonical schema | `DATA_FOUNDATION_SIGNOFF.md`, target feasibility documented |
| **B — Analysis & modelling** | 19–25 Nov | EDA, point-in-time features, labels, baseline + boosted models, evaluation | Model acceptance gate met or feasibility report produced |
| **C — Engineering & delivery** | 26 Nov–2 Dec | FastAPI, Docker, Streamlit dashboard, tests, docs, deck | Release candidate + demo package |

## Day-by-day (condensed; full detail in master prompt §23)

| Day | Date | Objective | Key artifacts |
|---|---|---|---|
| 1 | Thu 12 Nov | Workspace + references + **dataset discovery** | PROJECT_REQUIREMENTS, search log, longlist, comparison matrix, DECISION_LOG |
| 2 | Fri 13 Nov | **P0 DATASET GATE** — verify, sample, score, decide | DATASET_EVALUATION_REPORT, DATASET_DECISION, DATASET_MANIFEST, mentor request if needed |
| 3 | Sat 14 Nov | Preserve + register raw data | raw manifest, acquisition log |
| 4 | Sun 15 Nov | Initial profiling | profiling outputs |
| 5 | Mon 16 Nov | Canonical schema design | ER_DIAGRAM, DATA_DICTIONARY, CANONICAL_SCHEMA |
| 6 | Tue 17 Nov | Validation + transformation | validation scripts, quality config |
| 7 | Wed 18 Nov | Data foundation sign-off | DATA_QUALITY_REPORT, DATA_FOUNDATION_SIGNOFF |
| 8 | Thu 19 Nov | Customer/transaction EDA | EDA notebook + charts |
| 9 | Fri 20 Nov | Temporal + category analytics | TEMPORAL_AND_CATEGORY_ANALYSIS |
| 10 | Sat 21 Nov | Feature engineering | feature pipeline |
| 11 | Sun 22 Nov | Label construction + leakage tests | label report + tests |
| 12 | Mon 23 Nov | Baseline models | BASELINE_RESULTS |
| 13 | Tue 24 Nov | Gradient boosting | MODEL_COMPARISON |
| 14 | Wed 25 Nov | Evaluation + explainability | MODEL_EVALUATION_REPORT, MODEL_CARD |
| 15 | Thu 26 Nov | FastAPI service | working local API |
| 16 | Fri 27 Nov | Docker + integration | container |
| 17 | Sat 28 Nov | Dashboard foundation | Dashboard v1 |
| 18 | Sun 29 Nov | Campaign analytics | Dashboard v2 |
| 19 | Mon 30 Nov | Documentation completion | docs package |
| 20 | Tue 1 Dec | Integration + QA | release candidate |
| 21 | Wed 2 Dec | Final prototype + deck | review package |

## Gates
- **G1 (Fri 13 Nov):** defensible dataset decision with evidence. Blocks all modelling.
- **G2 (Wed 18 Nov):** data foundation sign-off. Blocks feature/label work from being called final.
- **G3 (Wed 25 Nov):** model acceptance gate. Blocks API from serving as "real".

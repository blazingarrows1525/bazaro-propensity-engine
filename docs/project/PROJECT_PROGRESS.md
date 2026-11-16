# PROJECT PROGRESS TRACKER — Bazaro Propensity Engine

> **Living checklist.** Updated at the end of every working step so you always know where the
> project stands versus the final deliverable. Legend: ✅ done · 🟡 partial/in-progress ·
> ⛔ blocked · ⬜ not started.
> **Last updated:** 2026-11-16 (after Day 14 evaluation + model card).

## Overall status

| Phase | Theme | Progress |
|---|---|---|
| **A — Data foundation** (Days 1–7) | Research, acquire, validate, schema | **~95%** (privacy/DPDP governance note pending) |
| **B — Analysis & modelling** (Days 8–14) | EDA, features, labels, models, evaluation | **~90%** (Target B blocked; X5 uplift module optional) |
| **C — Engineering & delivery** (Days 15–21) | API, Docker, dashboard, tests, docs, deck | **0%** |
| **Overall toward final deliverable** | | **≈ 60%** |

## Final deliverables (from the brief) — status
| Deliverable | Status | Where |
|---|---|---|
| GitHub repo w/ regular commits | 🟡 (local git, 12 commits; not pushed to GitHub yet) | this repo |
| Data dictionary | ✅ | `docs/data_dictionary/` |
| Architecture diagram | ⬜ | (ER done; system arch pending) |
| ER diagram | ✅ (+ visual ER/schema artifact) | `docs/architecture/ER_DIAGRAM.md` |
| Data-sourcing note | ✅ | `docs/data_sourcing/` |
| Data-quality report | ✅ (20/20 integrity checks on canonical DB) | `reports/data_quality/cleaning_report.md` |
| Study guide (data collection & exploration) | ✅ (markdown + shareable PDF) | `docs/project/DATA_COLLECTION_AND_EXPLORATION.{md,pdf}` |
| Model card | ✅ | `docs/model_card/MODEL_CARD_TARGET_A.md` |
| Dockerfile | ⬜ | pending (Day 16) |
| Live API URL | ⬜ (local only planned; no fake URLs) | pending (Day 15) |
| Dashboard URL | ⬜ (local Streamlit planned) | pending (Day 17) |
| 10–12 slide deck | ⬜ | pending (Day 21) |

## Task checklist (21-day plan)

### Phase A — Data foundation
- ✅ Day 1 — Workspace + references read + requirements extracted
- ✅ Day 1 — Internet-wide dataset discovery (22 queries, 7 channels)
- ✅ Day 2 — Dataset decision & verification → **dunnhumby Complete Journey** (primary), UCI OR II (base)
- ✅ Day 3 — Raw data acquired, checksummed, provenance registered (dunnhumby + UCI)
- ✅ Day 4 — Initial profiling (all 8 dunnhumby tables, real counts)
- ✅ Day 5 — Canonical schema + ER diagram + data dictionary
- ✅ Day 6 — Canonical DB build + validation pipeline (`scripts/build_canonical_db.py`: 12 tables, SQLite + parquet, 20/20 PK/FK/range checks in plain pandas; pandera deferred as optional)
- 🟡 Day 7 — Data-quality report ✅ (`reports/data_quality/`) + foundation sign-off ✅ · **privacy/DPDP governance note still pending**

### Phase B — Analysis & modelling
- ✅ Day 8 — EDA (9 figures + findings) *(done early)*
- 🟡 Day 9 — Temporal & category analysis — partial (covered within EDA)
- ✅ Day 10 — **Point-in-time feature engineering** (`src/bazaro/features/point_in_time.py`, 14 unit tests incl. future-perturbation invariance, real-data leakage audit; see `docs/features/FEATURE_DICTIONARY.md`, `reports/features/feature_report.md`)
- ✅ Day 11 — **Target A label construction** (leakage-safe, 11/11 tests pass) *(done early)*
- ⛔ Day 11 — **Target B label construction** — **BLOCKED: needs real mentor membership data** (no synthetic)
- ✅ Day 12 — Baseline models: chronological split (train ≤477 / valid ≤575 / test >575), DummyClassifier + Logistic Regression + isotonic calibration on valid; **test: lift 6.3×, PR-AUC 8.0× base, ECE 0.013 — all three brief targets met** (`docs/models/BASELINE_MODELS.md`, `reports/evaluation/baseline_report.md`)
- ✅ Day 13 — LightGBM (early stop + isotonic on valid): **test PR-AUC 0.558 (8.4× base), lift 6.43×, ECE 0.003** — beats LR on every metric; LR regularisation check shows demographic coefficients were noise (`docs/models/GBM_MODEL.md`, `reports/evaluation/gbm_report.md`)
- ✅ Day 14 — Evaluation figures (lift/capture, PR, reliability), SHAP global + local explanations, **model card** (`docs/model_card/MODEL_CARD_TARGET_A.md`, `reports/evaluation/model_evaluation.md`, `reports/figures/model/`)
- ⬜ (supplementary) — X5 RetailHero uplift module (incremental margin)

### Phase C — Engineering & delivery
- ⬜ Day 15 — FastAPI scoring service
- ⬜ Day 16 — Docker + integration tests
- ⬜ Day 17 — Streamlit dashboard (foundation)
- ⬜ Day 18 — Campaign analytics dashboard pages
- ⬜ Day 19 — Documentation completion (README, model card, API docs)
- ⬜ Day 20 — Final integration + QA (full pipeline + all tests)
- ⬜ Day 21 — Final prototype + 10–12 slide deck + demo script

## Blockers
| ID | Blocker | Impact | Needs |
|---|---|---|---|
| B-02 | Target B has no real public membership data; synthetic prohibited | Target B cannot be modelled | **Send mentor request; mentor supplies real data** |
| B-01 | Kaggle CLI absent | minor (dunnhumby obtained manually) | — |

## What's verified & real so far
- Primary dataset downloaded, checksummed, profiled: 2,500 households, 2.6M lines, 582 stores, 2 yrs.
- Canonical DB: 12 tables / 39.6M rows, 20/20 integrity checks pass (commit `7562141`).
- Premium flag real & auditable (`BRAND=Private`, 13,816 products).
- Target A labels: 408,404 observations, **7.62% positive base rate**, 0 censored, leakage-tested.
- Target A features: 408,404 × **62 features** (6 families; 90/365-day windows), built in ~15 s from the canonical DB; 30/30 tests pass; real-data leakage audit invariant at cutoffs 224/435/659. 41.3% of observations have no prior purchase in the target commodity (ratios NaN by design).

- Baselines (out-of-time test, 146,326 obs, base rate 6.67%): dummy = chance; calibrated LR PR-AUC 0.537, ROC-AUC 0.906, top-decile lift 6.31×, ECE 0.013. Caveat: most lift is habitual premium buyers (new-to-premium segment lift 3.1×, PR-AUC 0.026 on 1% base rate).

- LightGBM (same split): calibrated test PR-AUC 0.558, ROC-AUC 0.914, lift 6.43×, ECE 0.003; gain dominated by `cc_premium_lines_ever` (51%) + `cc_premium_recency_days` (19%).

- Day 14: decile 1 captures 64% of positives (43% hit rate), reliability on the diagonal in all 10 bins; SHAP: category premium share/buyers + household premium history in the category carry ~55% of |SHAP|.

## Next step (when you say go)
**Phase C — FastAPI scoring service (Day 15)** — load `lightgbm_calibrated.joblib`, expose
`/score` (features in → calibrated probability + top SHAP reasons out) and `/health`, with
integration tests; then Docker (Day 16) and the Streamlit dashboard (Day 17).

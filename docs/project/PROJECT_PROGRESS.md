# PROJECT PROGRESS TRACKER — Bazaro Propensity Engine

> **Living checklist.** Updated at the end of every working step so you always know where the
> project stands versus the final deliverable. Legend: ✅ done · 🟡 partial/in-progress ·
> ⛔ blocked · ⬜ not started.
> **Last updated:** 2026-12-22 (deliverables audit; redesign V3 and the interactive EDA dashboard live; slides, report and guides show the new interface).

## Overall status

| Phase | Theme | Progress |
|---|---|---|
| **A — Data foundation** (Days 1–7) | Research, acquire, validate, schema | **100%** (DPDP note done; coupon-bridge defect B-03 fixed) |
| **B — Analysis & modelling** (Days 8–14) | EDA, features, labels, models, evaluation | **100%** (Target B on SYNTHETIC labels; uplift stretch goal done on X5) |
| **C — Engineering & delivery** (Days 15–21) | API, Docker, dashboard, tests, docs, deck | **100%** |
| **Overall toward final deliverable** | | **100%** of the 21-day plan, plus the uplift stretch goal |

## Final deliverables (from the brief) — status
| Deliverable | Status | Where |
|---|---|---|
| GitHub repo w/ regular commits | ✅ public repo, full cleaned history since 2026-11-29 (PRs #1–#11 in a private archive) | https://github.com/blazingarrows1525/bazaro-propensity-engine |
| Data dictionary | ✅ | `docs/data_dictionary/` |
| Architecture diagram | ✅ Excalidraw source + PNG | `docs/architecture/architecture.excalidraw`, `docs/architecture/ARCHITECTURE.md` |
| ER diagram | ✅ (+ visual ER/schema artifact) | `docs/architecture/ER_DIAGRAM.md` |
| Data-sourcing note | ✅ | `docs/data_sourcing/` |
| Data-quality report | ✅ (23/23 integrity checks on canonical DB) | `reports/data_quality/cleaning_report.md` |
| Study guide (data collection & exploration) | ✅ (markdown + shareable PDF) | `docs/project/DATA_COLLECTION_AND_EXPLORATION.{md,pdf}` |
| Model cards | ✅ Target A (real) + Target B (SYNTHETIC labels) | `docs/model_card/` |
| Synthetic Target B assumptions + dictionary | ✅ | `docs/synthetic/TARGET_B_SYNTHETIC_ASSUMPTIONS.md` |
| DPDP governance note | ✅ | `docs/governance/DPDP_GOVERNANCE_NOTE.md` |
| Dockerfile | ✅ (+ docker-compose, non-root, health check, pinned deps) | `Dockerfile`, `docker-compose.yml` |
| API | ✅ live on the production site: `POST https://bazaro-propensity-engine-web.vercel.app/api/score/target_a` and `/target_b`, with `/api/health` and `/api/models` (the website's own TypeScript port of the scoring over a sealed copy of both models, D-29); FastAPI locally in Docker: `http://localhost:8000/docs` | `docs/api/API.md` |
| Dashboard | ✅ live: the campaign planner and the analytics workspace at https://bazaro-propensity-engine-web.vercel.app/app/overview; the original Streamlit dashboard runs locally in Docker: `http://localhost:8501` | `docs/dashboard/DASHBOARD.md` |
| 10–12 slide deck | ✅ 12 slides and 2 backup slides, light theme, Excalidraw diagrams + demo script | `docs/presentations/` |
| Public website | ✅ live on Vercel with the full aggregate results (owner's decision, 2026-11-29) and live scoring (D-29), redesign V3 with the interactive EDA dashboard since 2026-12-22 (PR #10, `fe8fbbb`) | https://bazaro-propensity-engine-web.vercel.app, `docs/frontend/POST_DEPLOYMENT_AUDIT.md`, `docs/frontend/redesign-v3/AUDIT.md` |

## Task checklist (21-day plan)

### Phase A — Data foundation
- ✅ Day 1 — Workspace + references read + requirements extracted
- ✅ Day 1 — Internet-wide dataset discovery (22 queries, 7 channels)
- ✅ Day 2 — Dataset decision & verification → **dunnhumby Complete Journey** (primary), UCI OR II (base)
- ✅ Day 3 — Raw data acquired, checksummed, provenance registered (dunnhumby + UCI)
- ✅ Day 4 — Initial profiling (all 8 dunnhumby tables, real counts)
- ✅ Day 5 — Canonical schema + ER diagram + data dictionary
- ✅ Day 6 — Canonical DB build + validation pipeline (`scripts/build_canonical_db.py`: 12 tables, SQLite + parquet, 23/23 PK/FK/range checks in plain pandas (20 originally, 3 added with the B-03 fix); pandera deferred as optional)
- ✅ Day 7 — Data-quality report + foundation sign-off + DPDP governance note (`docs/governance/DPDP_GOVERNANCE_NOTE.md`)
- ✅ B-03 fixed 2026-11-21: coupon bridge keyed on coupon × product × campaign (restores 7,238 links); canonical rebuilt, Target A features and models retrained, every metric moved in the third decimal only

### Phase B — Analysis & modelling
- ✅ Day 8 — EDA (9 figures + findings) *(done early)*
- 🟡 Day 9 — Temporal & category analysis — partial (covered within EDA)
- ✅ Day 10 — **Point-in-time feature engineering** (`src/bazaro/features/point_in_time.py`, 14 unit tests incl. future-perturbation invariance, real-data leakage audit; see `docs/features/FEATURE_DICTIONARY.md`, `reports/features/feature_report.md`)
- ✅ Day 11 — **Target A label construction** (leakage-safe, 11/11 tests pass) *(done early)*
- ✅ Day 11 — **Target B (SYNTHETIC)**: seeded membership generator on real households, 90-day labels on 18 monthly scoring days, 13 integrity checks + leakage audit (`docs/synthetic/`, `docs/features/TARGET_B_LABEL_SPEC.md`, `reports/synthetic/target_b_build_report.md`)
- ✅ Target B models on an embargoed chronological split: LightGBM test PR-AUC 2.52× base, lift 3.55×, ECE 0.016, beating the spend rule and the logistic baseline (`reports/evaluation/target_b_report.md`). **Synthetic labels — not real signup performance.**
- ✅ Day 12 — Baseline models: chronological split (train ≤477 / valid ≤575 / test >575), DummyClassifier + Logistic Regression + isotonic calibration on valid; **test: lift 6.3×, PR-AUC 8.0× base, ECE 0.012 — all three brief targets met** (`docs/models/BASELINE_MODELS.md`, `reports/evaluation/baseline_report.md`)
- ✅ Day 13 — LightGBM (early stop + isotonic on valid): **test PR-AUC 0.556 (8.3× base), lift 6.42×, ECE 0.003** (retrained after B-03) — beats LR on every metric; LR regularisation check shows demographic coefficients were noise (`docs/models/GBM_MODEL.md`, `reports/evaluation/gbm_report.md`)
- ✅ Day 14 — Evaluation figures (lift/capture, PR, reliability), SHAP global + local explanations, **model card** (`docs/model_card/MODEL_CARD_TARGET_A.md`, `reports/evaluation/model_evaluation.md`, `reports/figures/model/`)
- ✅ Target A rolling-origin check at origins 412/504/587 by wave, campaign type and new vs habitual (`reports/evaluation/rolling_origin_target_a.md`)
- ✅ Target A premium-definition sensitivity: price tier still meets all brief targets (`reports/evaluation/premium_tier_sensitivity.md`)
- ✅ Stretch goal — X5 RetailHero uplift module: class transformation +8.1 pts uplift in the top 30% against +3.3 average; propensity ranking no better than random (`docs/uplift/UPLIFT_MODULE.md`)

### Phase C — Engineering & delivery
- ✅ Day 15 — FastAPI scoring service: `/health`, `/models`, `/score/{target}` with calibrated probability + TreeSHAP reasons, provenance on every response (`src/bazaro/api/`, `docs/api/API.md`)
- ✅ Day 16 — Docker + integration tests: 16 API tests; container smoke test gives identical scores to local scoring for 50 real Target A and 50 Target B rows (`scripts/smoke_test_api.py`)
- ✅ Day 17 — Streamlit dashboard in Docker beside the API: overview, Target A model quality, Target B (SYNTHETIC) page, live household scoring via the API (`src/bazaro/dashboard/`, `docs/dashboard/DASHBOARD.md`)
- ✅ Day 18 — Campaign planner: budget slider with expected purchases against random targeting, variation between campaign waves, new versus habitual buyers
- ✅ Day 19 — Documentation: top-level README (results, one-command Docker run, reproduction steps, rules), architecture doc and Excalidraw diagram
- ✅ Day 20 — Final integration + QA: one-command clean rebuild from raw data (10 steps, 408 s) reproduced every committed result; containers healthy; smoke test passed; 126 tests passed, none skipped (`reports/qa/QA_REPORT.md`, `scripts/run_pipeline.py`)
- ✅ Day 21 — 12-slide deck (light theme, two Excalidraw diagrams, live dashboard screenshot) and demo script with expected values and fallbacks (`docs/presentations/`)

### Phase D — Mentor-feedback refinement (v2.0, 2026-11-22, branch `feature/mentor-feedback-refinement`)
- ✅ Audit: `docs/project/REPOSITORY_AUDIT.md`, `MENTOR_FEEDBACK_TRACEABILITY.md`, `IMPLEMENTATION_BACKLOG.md`, `TECHNICAL_RISK_REGISTER.md`
- ✅ P0-03 Target A label window made half-open, `[C, C+30)` (D-20)
- ✅ P0-04 Purged chronological split: 510 train and 202 validation rows whose window had not closed are removed (D-22)
- ✅ P0-01 Premium classification v2: definitions A, B and C, unit prices from parsed pack sizes, UNKNOWN statuses (D-23, official definition awaits approval)
- ✅ P0-02 Premium definitions compared on the validation fold only (`reports/evaluation/premium_tier_sensitivity.md`)
- ✅ P0-05 Generator v2.0.0: synthetic offers replace the real-campaign driver; 20/20 integrity checks (D-21)
- ✅ P0-07 Pipeline and tests run in Docker (`Dockerfile.pipeline`, `tools` profile, D-24); full rebuild passed, 10 steps, 814 s
- ✅ P0-06 Results updated: Target A LightGBM 8.40×, lift 6.43×, ECE 0.003; Target B LightGBM 1.78×, lift 2.21×, ECE 0.010 (SYNTHETIC). v1.1 reports archived in `reports/archive/v1.1_2026-11-21/`
- ⏳ Owner/mentor decision on the official premium definition (D-23)
### Phase E — Next.js frontend (2026-11-22/23, branch `feature/nextjs-frontend`)
- ✅ API model versions come from a checksummed artifact manifest (2.0, verified); typed `/health`, `/models`, `/score` responses (D-27)
- ✅ Allowlisted, privacy-tested aggregate export for the web app, pipeline step 11 (D-26)
- ✅ Next.js 16 app in `apps/web`: landing page with lazy 3D hero, methodology, and eight workspace pages; server-side BFF to FastAPI (D-25)
- ✅ Docker: `web` (port `BAZARO_WEB_PORT`, default 3000), `web-public` analytics-only preview, `web-tests`, `web-e2e`
- ✅ Tests in Docker: Python 248 passed; web lint/types clean, Vitest 98 passed, Playwright 55 passed (axe on 10 routes, 8 widths)
- ✅ Local Docker is the v1 runtime; public deployment prepared as analytics-only, not deployed (D-28)
- ⏳ Owner decisions: public use under Vercel terms (O-2), hosting a dunnhumby-derived model (O-3), Git author identity (O-5)
### Phase F — Interactive 3D landing ("Signal Studio", 2026-11-26, branch `feature/immersive-bazaro-frontend`)
- ✅ Loop 0 audit: baseline screenshots, interaction matrix, gap register G-01 to G-20, reference research, three concepts (`docs/frontend/visual-upgrade/`)
- ✅ Loop 1: A and C built as throwaway prototypes side by side and compared; **A, Signal Observatory, chosen** with three lessons from C (`DESIGN_DECISIONS.md`, `ART_DIRECTION.md`, `3D_SCENE_STORYBOARD.md`, `SCROLL_STORYBOARD.md`)
- ✅ Loop 1 design approved by the owner (2026-11-26)
- ✅ Loop 2: hero rebuilt as the Signal Observatory: five stops, Pause/Play, Reset, cut-off slider, context-loss fallback, redrawn static SVG; 3D chunk 248,688 B encoded (budget 262,000), 34 draw calls; Docker: web unit 165 passed, e2e 101 passed / 3 skipped, pytest 248 passed, public scan clean (`docs/frontend/visual-upgrade/IMPLEMENTATION_PLAN.md` (Loop 2), screenshots kept outside the repository)
- ✅ Loop 3: landing as a five-chapter scroll story (Observe → Decide) driving the pinned scene at ≥ 1024 px; stop buttons open chapters; cut-off slider in Decide; header shows the section in view; phone picture above the supporting text and chapter vignettes; architecture label fix and phone list (G-01, G-02, G-08, G-09, G-16, G-20). 3D chunk 248,742 B encoded, 33–34 draw calls; Docker: web unit 196 passed, e2e 116 passed / 3 skipped, pytest 248 passed, public scan clean, 0 of 11 local headline values on the public landing (`docs/frontend/visual-upgrade/IMPLEMENTATION_PLAN.md` (Loop 3), screenshots kept outside the repository)
- ✅ Loop 4: interaction polish — pressed, hover and busy states on buttons and links, arrow nudges, nav and definition-button states, drawer and popover motion, landing section reveals, Target cards as links (G-06, G-07 owner-approved, G-19). Docker: web unit 215 passed, e2e 128 passed / 3 skipped, state + scroll + hero specs ×5 290/290, public e2e 17/17, pytest 248 passed, public scan clean (one false positive from a random build key, see decisions) (`docs/frontend/visual-upgrade/IMPLEMENTATION_PLAN.md` (Loop 4), screenshots kept outside the repository)
- ✅ Loop 5: workspace refinement — 2 × 2 KPI panels with definitions beside their labels, planner outputs glow on change, clearer data-table disclosure, page and sidebar transitions; stop-scroll lock opens only on real signals (target arrives, visitor scrolls, 4 s). Docker: web unit 234 passed, e2e 131 passed / 3 skipped, loaded ×5 305/305, pytest 248, public scan clean (`docs/frontend/visual-upgrade/IMPLEMENTATION_PLAN.md` (Loop 5), screenshots kept outside the repository)
- ✅ Loop 6: performance and accessibility re-measured (lab) — route JS like-for-like within 10% of 2026-11-26 (Lighthouse first-load scripts: landing +3.9%, workspace +0.3–0.5%; the first report's "phone landing −32%" was a measurement artifact, corrected after review, and the budget now reads each page to the bottom), 3D chunk 248,742 B, no leaked WebGL contexts over 5 round trips (+1.8 MB heap), touch/keyboard/200% text/axe at ten widths clean; Lighthouse medians of 3: LCP ≤ 0.91 s, CLS 0, A11y 100 everywhere after fixing a Loop 5 regression (page fade held workspace LCP at 3.1–3.7 s). Docker: web unit 234, after the review fixes e2e 147 passed / 3 skipped with retries off, new and changed specs ×3 30/30, pytest 248 (`docs/frontend/audit/PERFORMANCE_AUDIT.md`, `ACCESSIBILITY_AUDIT.md` §6, `docs/frontend/visual-upgrade/IMPLEMENTATION_PLAN.md` (Loop 6))
- ✅ Loop 7: Docker integration — one official command, `scripts/docker/verify.sh`, builds every image labelled with its commit, refuses stale images and runs every suite with its real exit code. No image holds household rows, raw data, model bundles or secrets: the audit of 7 images found 0 findings. Before this loop the dashboard image baked in the two household-keyed samples; it now mounts the Target A sample read-only. The resilience scenarios run from the repo (`scripts/docker/resilience.sh`, 4/4, the API always restored), and CI runs the same Docker checks. A fresh review's six important findings were fixed, each through a failing test first: the audit's blind spots (it now fails closed and has a canary self-test), Docker Desktop turning a missing bind file into a folder, a shell without the stack's port variables, scripts not runnable outside Git Bash, no early notice of missing model bundles, and dirty-state labels. Official run after the fixes (2026-11-27, `523102b`): web-tests 234, pytest 255, e2e 147 passed / 3 skipped with retries off, resilience 4/4, audit self-test 2/2 canaries exact, audit 0 findings, public scan OK (788 markers) (`docs/frontend/DEPLOYMENT_RUNBOOK.md` §1, `docs/frontend/audit/SECURITY_AUDIT.md`, `docs/frontend/visual-upgrade/IMPLEMENTATION_PLAN.md` (Loop 7))
- ✅ Loop 8: independent visual QA — a fresh reviewer agent on the most capable model drove every route at desktop, tablet and phone in both builds with real input (34 findings); the builder's real-GPU pass added 5. All 19 at P1/P2 fixed test-first: charts (decile labels, SHAP names, dead Tab stops, tap tooltips), hero (caption backing, controls under the header on short laptops, no pinning under reduced motion, first-visit shader stalls), narrow widths (drawer home link, architecture and lineage as cards, table scroll cue, beeswarm redrawn in the site palette with its numbers checked unchanged) and details (dashed SYNTHETIC badges, scoring chevrons, 404 in the site frame); plus A-05 (focus hidden under the evidence band) and N-01 (a tap-opened tooltip never closed). The reviewer's re-check: 18 of 19 fixed, 0 regressed; V-07 (the phone's first screen) stays open: in real phone browser viewports the main button ends 16–181 px below the fold (owner's call, corrected in Loop 9). Probe pre → final: scene-text contrast failures 13 → 3 (controls under the evidence band, by design), obscured focus stops 52 → 6, 75 dead Tab stops gone; overflow, small targets and missing focus rings 0. Official run on `6805936` (2026-11-28, `verify.sh --lighthouse`, the first end-to-end Lighthouse run, closing M11): web-tests 242, pytest 257, e2e 187 passed / 3 skipped, resilience 4/4, audit 0 findings, public scan OK, Lighthouse 27/27 usable; mobile LCP ≤ 0.91 s and CLS 0.000 on every page, TBT medians within the larger of the two runs' run-to-run spreads of Loop 6 (`docs/frontend/audit/VISUAL_QA_AUDIT.md`, `docs/frontend/visual-upgrade/IMPLEMENTATION_PLAN.md` (Loop 8))
- ✅ Loop 9: final audit — `origin/master` merged in (README conflict resolved); every §17 criterion mapped to evidence, with gap tests for links (both builds), the served public build and the server-rendered hero; a fresh final review (Critical 0, Important 3) whose findings were fixed or restated: V-07 corrected to open on every phone's browser viewport, README evidence statements, citations of untracked files, and the hero's Pause/Play semantics; the §18 documents written and committed. Official run on `9d1f42b` (2026-11-29, `verify.sh --lighthouse`): web-tests 242, pytest 257, e2e 191 passed / 4 skipped, resilience 4/4, audit 0 findings, public scan OK, Lighthouse 27/27; LCP and CLS unchanged, TBT higher on a 27 % slower host by Lighthouse's own benchmark (`docs/frontend/visual-upgrade/POST_IMPLEMENTATION_AUDIT.md`)
- ✅ V-07 decided and fixed (2026-11-29): a smaller picture on phones, then a smaller phone hero below 390 px, put the main button on the first screen of every phone in Playwright's device list at least 560 px tall, iPhone SE to Pixel 10 Pro XL (a sweep e2e test plus five named phones; `fa90072`, `1de207b`, `624431f`). Release run on `624431f` (`verify.sh --lighthouse`): web-tests 242, pytest 257, e2e 197 passed / 3 skipped, resilience 4/4, audit 0 findings, Lighthouse 27/27; LCP and CLS unchanged (`docs/frontend/visual-upgrade/POST_IMPLEMENTATION_AUDIT.md`)
- ✅ Deployed to production (2026-11-29): PR #9 merged into `master` (merge commit `0f9f636`, same tree as `5777719`) after CI passed; Vercel production `dpl_89d9kLS1Gw2WBCeNafEhaPz8yTzS` READY (rebuilt as `dpl_AW9RdZBDK3TKh8SPENxZY5hzunhu` after the history rewrite, same files), build 36 s, public scan OK (788 markers). Live checks: 10 pages 200, the new phone hero served, withheld notices and SYNTHETIC / REAL labels in place, no headline value or private marker in the HTML or the 23 JS chunks, scoring 503 `not_configured`, security headers and noindex unchanged; the V-07 phone tests 7/7 against the live domain; live Lighthouse (3 runs per page) LCP ≤ 1.01 s, CLS 0, Accessibility 100, landing 89 mobile / 100 desktop. Rollback: promote `dpl_EVGWhRb851uvAfT9BxVdHBV3MGa3` or revert `0f9f636` (`docs/frontend/POST_DEPLOYMENT_AUDIT.md`, Release 2)
- ✅ History rewrite (2026-11-29, owner's decision): Claude co-author trailers removed from all 126 commits and the 25 placeholder-identity commits re-authored to the owner, on all 8 branches; each of 141 commits checked (same tree, mapped parents, same dates) before the force-push; commit IDs cited in 40 files mapped to the new IDs. No Claude attribution from now on (`docs/frontend/POST_DEPLOYMENT_AUDIT.md`, Release 2)
- ✅ F-11 fixed (2026-11-29, `de303f2`): the public build's withheld pages (Target A, Target B, explainability, planner) no longer download the chart library. Full page bodies moved to `src/views/`, and the withheld build stubs them. About 120–130 KB gzip less per page, now the same as the overview. Official run `verify.sh --lighthouse` on `de303f2`: web-tests 242, pytest 257, e2e 198 passed / 3 skipped, resilience 4/4, audit 0 findings, Lighthouse 27/27; LCP and CLS unchanged. The phone before/after pair was retaken after V-07
- ✅ Clean repository (2026-11-29, owner's decision): the old repository became the private, archived `bazaro-propensity-engine-archive` (PRs #1–#11 kept); a new public `bazaro-propensity-engine` holds the full cleaned history (148 commits, one contributor: the owner); Vercel reconnected to it with the same project and URL (`docs/frontend/POST_DEPLOYMENT_AUDIT.md`, Release 2)
- ✅ Graphify knowledge map live (2026-11-29): graphify's interactive graph published on GitHub Pages (https://blazingarrows1525.github.io/bazaro-propensity-engine/) by `.github/workflows/pages.yml`, with every node's source file (at its line) and community wiki linked to GitHub; both READMEs open it; the website gains `/graphify`. Builder `scripts/diagrams/build_graphify_site.py` with 10 tests; official run `verify.sh` on `40a7e83`: web-tests 245, pytest 266, e2e 203 passed / 3 skipped, resilience 4/4, audit 0 findings, public scan OK
- ✅ Working prototype on the live site (2026-11-29, owner's decision): the production site shows the full aggregate results (`BAZARO_DATA_PUBLICATION=full` on Vercel Production; no written dunnhumby permission on file, recorded in `docs/frontend/PUBLICATION_PERMISSION_REVIEW.md`); live scoring stays in the local Docker build. The two household-keyed samples left the repository (R-01). The full-data public build was checked locally first (14 checks) and one defect fixed test-first (the overview's model-status panel polled the API in a public deployment)
- ✅ Public live scoring (2026-11-29, owner's decision, D-29): the production site scores on `/app/scoring` with the website's own TypeScript port of the API's scoring over a sealed copy of both models (AES-256-GCM; `BAZARO_MODEL_KEY` only in Vercel). Equal to the API on 857 real rows (largest difference 3.3e-16), 17/17 BFF responses identical to the FastAPI build, and the FastAPI build's 41 scoring and app e2e tests pass on it. No authentication or per-user rate limit (F-09). Live on production since PR #4 (`ed26eb9`, `dpl_5woYcr831Rh4EQktdscezFS2b2Zm`): health shows both models loaded and verified, and 17/17 production responses equal the local FastAPI build's (`docs/frontend/POST_DEPLOYMENT_AUDIT.md`, Release 3)
- ✅ Final deliverables (2026-11-30): the combined PDF is now the Final Project Report (`docs/project/BAZARO_FINAL_PROJECT_REPORT.pdf`, built by `scripts/build_final_report.py`, which also writes one PDF per step with `--steps`); the final presentation is in the repository as PowerPoint and PDF (`docs/presentations/`), with slides 1, 4, 10, 11 and 12 updated for the web app, live scoring and current test counts
- ⏳ Owner decisions G-15, G-12, gold outline on explored stops, public-scan false positives on random build keys; Loop 8: stop-3 framing, what a dashed line means (lineage vs badges), and the P3 list in `VISUAL_QA_AUDIT.md`

### Phase G — EDA insights and redesign V3 (2026-12-21/22, branch `feature/eda-page`)
- ✅ EDA weekdays inferred from the holiday dips and eight more figures (2026-12-21, merged and deployed)
- ✅ Deliverables audit against the mentor's brief: 18 items covered, 5 gaps closed, 3 open, one of them closed since (`docs/project/DELIVERABLES_AUDIT_2026-12-22.md`)
- ✅ Interactive EDA dashboard at `/app/data-exploration`: 13 charts in six sections, one department filter, a 3D week, heatmaps, every value also in a table (`scripts/build_eda_cube.py`, pipeline step 12)
- ✅ Month-start peaks: days 1 to 5 sell 9.3% more than an average day for their weekday, days 25 to 31 5.1% less (Welch's t-test, p = 4.7 × 10⁻¹³); EDA figure 18
- ✅ Scenario-estimated incremental margin on the campaign planner (D-31); "Call it yourself" on `/app/system` names the live API
- ✅ A list for each offer on the campaign planner (D-32): 27 promoted categories, each ranked on its own, and the best length for each under the reader's values (`scripts/evaluate_offers.py`, pipeline step 7; no published metric moved)
- ✅ Redesign V3 "Own label" (D-30): one 3D scene behind the pages, stills where it does not run; the scene starts in short tasks (longest about 80 ms in an already running browser, was about 1 s) and waits for a Play press where the browser draws in software
- ✅ Checked on the production builds (2026-12-22): 214 browser tests, 362 web unit tests, 300 Python tests; every page also opened in Firefox and WebKit (`docs/frontend/redesign-v3/AUDIT.md`). Not run: the Docker verification, Lighthouse, a real phone
- ✅ Published (2026-12-22, owner's decision): PR #10 merged into `master` (`fe8fbbb`) and live
- ✅ The handed-over documents show the new interface (2026-12-22, owner's decision): new pictures in the slides, the final report and the frontend guide; the demo script follows the new pages; two backup slides (EDA, best list for each offer); no result changed. The November versions are in `docs/archive/handover_2026-11-30/`
- ⏳ Power BI report, official premium definition (D-23)

### Phase H — Redesign, second round (2026-12-22, branch `feature/real-shop`)
- ✅ The groceries stand in a real shop: pictures path traced in Blender from our own models, live groceries with weight in the same light (`docs/frontend/redesign-v3/shop-pictures/`)
- ✅ Data page: six questions, each with its finding and a large 3D chart, 13 more plots folded below, one department filter for everything; new totals for seasons, customer groups and shared baskets (`src/bazaro/eda_cube.py`), none on fewer than 10 households
- ✅ Overview, both models, the planner, the explanation and the data checks open with findings as 3D charts; tables and rules one click below; plain names for every model input
- ✅ Seven menu entries instead of ten; every address unchanged
- ✅ Checked on the production builds: 234 browser tests, 409 web unit tests, 309 Python tests; 59 to 60 frames a second (`docs/frontend/redesign-v3/AUDIT.md`, section 8). No model, label or published metric changed
- ✅ The Graphify page and its links left the website (2026-12-30, mentor's review): the map stays on GitHub, in the README and as the interactive graph on GitHub Pages
- ⏳ The slides, the report and the guides show the first round's pages (owner's word)

## Blockers
| ID | Blocker | Impact | Needs |
|---|---|---|---|
| B-01 | Kaggle CLI absent | minor (dunnhumby obtained manually) | — |
| ~~B-02~~ | ~~Target B had no real data~~ | resolved 2026-11-21 by D-14 (synthetic, labelled) | — |

## What's verified & real so far
- Primary dataset downloaded, checksummed, profiled: 2,500 households, 2.6M lines, 582 stores, 2 yrs.
- Canonical DB: 12 tables / 39.6M rows, 23/23 integrity checks pass (rebuilt 2026-11-21 for B-03).
- Premium flag real & auditable (`BRAND=Private`, 13,816 products).
- Target A labels: 408,404 observations, **7.62% positive base rate**, 0 censored, leakage-tested.
- Target A features: 408,404 × **62 features** (6 families; 90/365-day windows), built in ~15 s from the canonical DB; 30/30 tests pass; real-data leakage audit invariant at cutoffs 224/435/659. 41.3% of observations have no prior purchase in the target commodity (ratios NaN by design).

- Baselines (out-of-time test, 146,326 obs, base rate 6.67%): dummy = chance; calibrated LR PR-AUC 0.537, ROC-AUC 0.906, top-decile lift 6.31×, ECE 0.012. Caveat: most lift is habitual premium buyers (new-to-premium segment lift 3.1×, PR-AUC 0.026 on 1% base rate).

- LightGBM (same split): calibrated test PR-AUC 0.556, ROC-AUC 0.914, lift 6.42×, ECE 0.003; gain dominated by `cc_premium_lines_ever` (53%) + `cc_premium_recency_days` (19%).

- Target B (SYNTHETIC labels): 2,500 real households, 43.8% join over the programme, 28,872 label rows, 2,807 positives; test fold 180 positives from 119 households.

- Day 14: decile 1 captures 64% of positives (43% hit rate), reliability on the diagonal in all 10 bins; SHAP: category premium share/buyers + household premium history in the category carry ~55% of |SHAP|.

## Status
The 21-day plan and the uplift stretch goal are complete. The repository is published publicly on
GitHub. The one open, optional item is to swap real Bazaro Plus events in for the synthetic Target B
layer, if they ever become available.

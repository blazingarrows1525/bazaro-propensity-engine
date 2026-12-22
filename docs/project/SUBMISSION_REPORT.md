---
title: "Bazaro Propensity Engine — Final Project Report"
subtitle: "Propel internship: what was built, the evidence for each step, and the documentation behind it"
label: "FINAL REPORT · 2026-11-30"
build: "master, Vercel production with full results"
date: "2026-11-30, interface updated 2026-12-22"
---

# How to read this report

This PDF has two parts.

1. **This report** (the next pages): the project in one place. It gives the problem, the results,
   each step from data to deployment and where to see the working prototype.
2. **The documents behind each step**, in the order the work was done. Each chapter starts with a
   divider page naming the step and its documents. Links in them open the file in the repository.

| | |
|---|---|
| **Live prototype** | https://bazaro-propensity-engine-web.vercel.app |
| **Interactive knowledge graph** | https://blazingarrows1525.github.io/bazaro-propensity-engine/ |
| **Repository** | https://github.com/blazingarrows1525/bazaro-propensity-engine |
| **Run everything locally** | `docker compose up --build -d` (Docker Desktop), see section 5 |

# 1. The problem and the two targets

Blanket promotions treat every basket the same, so most of the coupon budget reaches people who
would never use it, or who would have bought anyway. Bazaro scores every household on how likely it
is to act on an offer, explains each score, and gives a campaign planner for choosing where to draw
the line.

It answers two separate questions, with deliberately different evidence:

| | **Target A: premium trade-up** | **Target B: Bazaro Plus membership** |
|---|---|---|
| Question | Will this household buy a private-label product in the promoted category within 30 days of seeing a coupon? | Will this eligible non-member join Bazaro Plus within 90 days? |
| Data | **REAL**: dunnhumby *The Complete Journey*, 2,500 US households, two years of baskets and campaigns | **SYNTHETIC**: a clearly labelled simulated programme on the same real households |
| What it proves | The model ranks real buyers well, on later data it never saw | The pipeline learns a planted behaviour; not evidence about real signups |

The two targets are scored, reported and shown separately, and never combined. Every Target B table,
chart, API response and page carries the SYNTHETIC label.

# 2. Results

**Target A** (REAL, out-of-time test fold of 146,326 coupon offers, base rate 6.6%):

| Measure | Brief target | Logistic regression (calibrated) | **LightGBM (calibrated)** |
|---|:-:|:-:|:-:|
| PR-AUC ÷ base rate | ≥ 4× | 8.12× | **8.40×** |
| Top-decile lift | ≥ 3× | 6.32× | **6.43×** |
| Calibration error (ECE) | ≤ 0.02 | 0.012 | **0.003** |

- All three brief targets are met by a wide margin, on later campaigns the model never saw.
- Contacting only the top 10% of scored offers would have reached **64%** of all the purchases that
  happened, at a **42%** hit rate (against 6.6% on average).
- Across three campaign waves (rolling-origin check), lift stays between **5.9× and 6.5×**.

**Target B** (SYNTHETIC labels, test fold of 2,483 rows, base rate 7.1%): calibrated LightGBM reaches
**1.78×** PR-AUC over the base rate, **2.21×** top-decile lift and ECE **0.010**, beating a spend rule
(1.42× / 1.70×) and logistic regression (1.44× / 2.27× / 0.029). These describe the simulation only.

**Uplift (stretch goal):** on X5 RetailHero, a separate real randomised SMS campaign never joined to
dunnhumby, an uplift model found the people the SMS actually moved: **+8.1 points** in its top 30%,
against **+3.3** on average. Ranking by propensity alone did no better than random. This is why the
product presents propensity as "who is likely to act", not "whom a coupon changes".

# 3. The work, step by step

Each step lists what was done, what it produced, and where its documents are in this report.

## Step 1. Data sourcing and feasibility

- Internet-wide search for retail datasets (22 queries, 7 channels), a long list, a short list, a
  comparison matrix and a feasibility verdict.
- Decision: **dunnhumby *The Complete Journey*** as the primary dataset (household-level baskets,
  campaigns and coupons over two years), with UCI Online Retail II as a base; raw files checksummed
  and their provenance registered.
- *Documents:* dataset feasibility verdict, dataset study.

## Step 2. Data collection and exploration

- Profiling of all eight dunnhumby tables with real counts: 2,500 households, 2.6 million
  transaction lines, 582 stores, two years.
- Exploratory analysis with 18 figures and findings.
- *Documents:* the data collection and exploration study guide.

## Step 3. Data model and data quality

- A canonical schema, an ER diagram and a data dictionary.
- A canonical database built by script: 12 tables, 39.6 million rows, **23 of 23** primary-key,
  foreign-key and range checks passing. Defect B-03 (the coupon bridge) was found and fixed,
  restoring 7,238 links.
- *Documents:* canonical schema, ER diagram, data dictionary, data-quality report.

## Step 4. Features, labels and models

- **Point-in-time features:** 62 per offer, in six families, over 90- and 365-day windows. A feature
  at cut-off day *C* uses only days before *C*; tests perturb every row from *C* onwards and require
  identical features.
- **Target A labels:** 408,404 observations, 7.62% positive, half-open window [C, C+30), purged
  chronological split.
- **Models:** baselines (dummy, calibrated logistic regression) and calibrated LightGBM with early
  stopping and isotonic calibration on the validation fold only. The test fold is used once, and
  every use is logged in the model card.
- **Explanations:** TreeSHAP, global and per score.
- **Target B:** a seeded membership generator (v2.0.0) on real households, with 20 of 20 integrity
  checks and a leakage audit.
- **Mentor-feedback refinement (v2.0):** half-open label window, purged split, three premium
  definitions compared on the validation fold only, generator v2. All results were rebuilt in Docker.
- *Documents:* model cards for Target A and Target B, Target B synthetic assumptions.

## Step 5. Engineering: API, dashboard, architecture

- **FastAPI scoring service:** `/health`, `/models` and `/score/{target}` return a calibrated
  probability with TreeSHAP reasons and provenance. Model versions are verified against a checksummed
  manifest.
- **Docker:** the whole stack runs with one command, and a smoke test gives identical scores
  in-container and directly.
- **Streamlit dashboard:** overview, model quality, Target B and live scoring. Since replaced by the
  web app and kept as the legacy dashboard.
- *Documents:* architecture, API, dashboard.

## Step 6. The web application

- A Next.js web app: a landing page on which twelve 3D groceries act out five steps, a methodology
  page, and an analytics workspace. The workspace covers the overview, a data exploration, Target A,
  Target B, a campaign planner, explainability, data quality and system status, plus a scoring page.
- **Interactive data exploration** (`/app/data-exploration`, REAL, aggregates only): 13 charts in six
  parts, a department filter, the week as a 3D city or a flat heatmap, and a table under every chart.
- **The best list for each offer** (`/app/campaign-planner`, scenario-estimated): 27 offers, each ranked
  on its own. With the example values, planning them one by one comes to $2,026, one length for all of
  them to $1,799, and contacting everyone to $1,626.
- **Upgrade in loops**, each verified before the next: design, interaction polish, workspace
  refinement, performance and accessibility, Docker integration, an independent visual QA (21 fixes)
  and a final audit. A redesign followed in December 2026 (version 3, "Own label").
- **One official check** (`scripts/docker/verify.sh`) builds every image from the commit and runs
  every suite, real exit codes only.
- *Documents:* frontend guide, redesign audit, final audit of the interface before the redesign
  (post-implementation audit).

## Step 7. Deployment, governance and publication

- **Live site:** Vercel, deployed from `master`. Since 2026-11-29 it shows the full aggregate results
  (the owner's decision, recorded in the publication review). It also scores live on
  `/app/scoring`: the web server runs a sealed copy of both models and returns exactly the FastAPI
  service's answers (checked on 857 real rows before release; the key is held only in Vercel).
- **Fail-closed by default:** preview deployments and the public Docker preview build withhold every
  dataset-derived value, and a scan fails the build if one slips in.
- **Governance:** the DPDP governance note. Row-level data, household IDs and model files are never
  published. The two 50-row household-keyed samples were removed from the repository on 2026-11-29.
- *Documents:* deployment runbook, post-deployment audit, publication review, DPDP governance note.

## Step 8. Presentation and demo

- A 12-slide deck, with two backup slides for the data exploration and the best list for each offer, and
  a demo script with the expected values and fallbacks.
- The Graphify knowledge map of the whole project: 1,706 nodes, 3,967 links and 94 communities, live
  and interactive on GitHub Pages and linked from the website.
- *Documents:* presentation notes, demo script.

# 4. Evidence and quality

- **Tests:** web checks (lint, strict types, 246 unit tests) and the Python suite (266 tests) run in
  Docker. End-to-end browser tests (203) cover every route at ten widths, accessibility (axe, WCAG 2.2
  A/AA), keyboard paths, reduced motion and the public build. Four resilience scenarios include the
  API down and a model missing. The redesigned interface was tested on 2026-12-22, without Docker: 362
  web unit tests, 214 browser tests and 300 Python tests passed.
- **Reproducibility:** a one-command rebuild from raw data reproduces every committed result.
- **Honesty rules held throughout:**
  - REAL and SYNTHETIC are never mixed;
  - no future data enters a feature;
  - propensity is never presented as uplift;
  - every claim in the documents names the file, test or log it comes from.

# 5. Try the working prototype

**Online, no install:** https://bazaro-propensity-engine-web.vercel.app

- **Landing page:** the five-step story with twelve 3D groceries; pick one up and throw it.
- **Workspace** (*Open workspace*): every result and chart, the data exploration, the campaign planner
  (move the cut-off, or plan one offer at a time) and explainability.
- **Live scoring** (`/app/scoring`): edit a feature vector and score it with Target A (REAL) or
  Target B (SYNTHETIC). The answer is the calibrated probability, the model version, its provenance
  and disclaimer, and the largest TreeSHAP contributions, exactly as the FastAPI service returns them.
- **Graphify** (header link): the knowledge map, with the interactive graph on GitHub Pages.

**Locally, with the FastAPI service** (Docker Desktop):

```bash
git clone https://github.com/blazingarrows1525/bazaro-propensity-engine.git
cd bazaro-propensity-engine
docker compose up --build -d
```

| Open | What you get |
|---|---|
| http://localhost:3000 | The web app with live scoring on `/app/scoring` |
| http://localhost:8000/docs | The scoring API |
| http://localhost:8501 | The legacy Streamlit dashboard |

Live scoring needs the model bundles, which are not in git; build them with the pipeline
(`docker compose --profile tools run --rm pipeline`, which needs the dunnhumby raw files). Without them
every analytics page still works and the app says scoring is unavailable.

# 6. Limitations

- The data come from a US grocer, with relative days and US dollars. The pipeline transfers to
  Bazaro; the numbers do not.
- 97.6% of the Target A test fold is one TypeA campaign wave, so the results say little about other
  campaign types.
- Target B is simulated: its metrics describe the simulation, not real customers.
- The official premium definition (private label, or a price tier) awaits the owner's and mentor's
  decision (D-23).
- Publishing the aggregate results and hosting the models for live scoring are the owner's
  decisions; no written dunnhumby permission is on file.
- Public scoring has request caps (five records, 64 KB) but no login or per-user rate limit.
- Not yet done by a person: a manual screen-reader pass and tests on real phones.

# 7. Deliverables index

| Deliverable | Where |
|---|---|
| Final project report (this PDF) | `docs/project/BAZARO_FINAL_PROJECT_REPORT.pdf`; one PDF per step: `python -I scripts/build_final_report.py --steps <folder>` |
| Repository with regular commits | https://github.com/blazingarrows1525/bazaro-propensity-engine |
| Working prototype (live) | https://bazaro-propensity-engine-web.vercel.app |
| Data-sourcing note | `docs/data_sourcing/` (Step 1 in this report) |
| Study guide: data collection and exploration | `docs/project/DATA_COLLECTION_AND_EXPLORATION.md` (Step 2) |
| Canonical schema, ER diagram, data dictionary | `docs/architecture/`, `docs/data_dictionary/` (Step 3) |
| Data-quality report | `reports/data_quality/cleaning_report.md` (Step 3) |
| Model cards (Target A REAL, Target B SYNTHETIC) | `docs/model_card/` (Step 4) |
| Synthetic Target B assumptions | `docs/synthetic/TARGET_B_SYNTHETIC_ASSUMPTIONS.md` (Step 4) |
| Architecture diagram | `docs/architecture/ARCHITECTURE.md` (Step 5) |
| API and dashboard | `docs/api/API.md`, `docs/dashboard/DASHBOARD.md` (Step 5) |
| Dockerfiles and one-command run | `Dockerfile*`, `docker-compose.yml`, section 5 |
| Web frontend guide and final audit | `docs/frontend/` (Step 6) |
| Deployment, publication and governance | `docs/frontend/`, `docs/governance/` (Step 7) |
| Final presentation (12 slides and 2 backup slides) and demo script | `docs/presentations/Bazaro_Propensity_Engine_Final_Presentation.pptx` (and `.pdf`), `docs/frontend/BAZARO_DEMO_SCRIPT.md` (Step 8) |
| Interactive knowledge graph | https://blazingarrows1525.github.io/bazaro-propensity-engine/ |
| Progress record | `docs/project/PROJECT_PROGRESS.md` (appendix) |

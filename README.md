# Bazaro Premium Trade-Up & Membership Propensity Engine

Two propensity models for Bazaro, a grocer that wants more customers to trade up to premium
products and to join its Bazaro Plus membership. Both run behind a scoring API, a Next.js web
app (landing page and analytics workspace) and the legacy Streamlit dashboard, all in Docker.

| | Target A — premium trade-up | Target B — Bazaro Plus membership |
|---|---|---|
| Question | Will a household buy a private-label product in the promoted category within 30 days of coupon exposure? | Will an eligible non-member join Bazaro Plus within 90 days? |
| Data | **Real** dunnhumby *The Complete Journey* transactions and campaigns | **SYNTHETIC** membership labels on the real dunnhumby households |
| Status | Prototype evaluated on an out-of-time test | Shows that the pipeline works; not evidence about real signups |

No public retail dataset records a membership programme, and the mentor confirmed that real
membership data will not be provided. Target B therefore uses a clearly labelled synthetic
layer built on the real households. The two targets are reported separately and never combined.

![System architecture](docs/architecture/architecture.png)

The diagram source is [architecture.excalidraw](docs/architecture/architecture.excalidraw).
Open it at [excalidraw.com](https://excalidraw.com) to edit it.

## Results

Version 2.0, rebuilt in Docker on 2026-11-22 with a half-open 30-day label window, a purged
split and synthetic-offer generator v2. v1.1 results are archived in `reports/archive/v1.1_2026-11-21/`.

**Target A** (real data, out-of-time test fold, 146,326 offers, base rate 6.6%)

| Model | PR-AUC ÷ base rate | Top-decile lift | ECE |
|---|--:|--:|--:|
| Brief target | ≥ 4× | ≥ 3× | ≤ 0.02 |
| Logistic regression, calibrated | 8.12× | 6.32× | 0.012 |
| **LightGBM, calibrated** | **8.40×** | **6.43×** | **0.003** |

The top decile of scores holds 64% of all conversions, at a 42% hit rate. A rolling-origin
check over three campaign waves keeps lift between 5.9× and 6.6×. Calibration needs recent
data: at the earliest origin the ECE is 0.0200, a hair above the 0.02 target. The official label is a
private-label (store-brand) purchase. Price-based definitions B and C were compared on the
validation fold only, and the choice of official definition awaits owner/mentor approval (D-23).

**Target B** (SYNTHETIC labels, test fold 2,483 rows, base rate 7.1%)

| Model | PR-AUC ÷ base rate | Top-decile lift | ECE |
|---|--:|--:|--:|
| Rule: rank by 90-day spend | 1.42× | 1.70× | n/a |
| Logistic regression, calibrated | 1.44× | 2.27× | 0.029 |
| **LightGBM, calibrated** | **1.78×** | **2.21×** | **0.010** |

Scores fell from v1 (2.52×, lift 3.55×) because generator v2 no longer uses real campaign
exposures, which the model could see as a feature. LightGBM still recovers the behavioural drivers
that the generator planted. That is the claim Target B supports, and nothing more.

## Uplift stretch goal

Propensity says who will buy, not whom a campaign changes. On X5 RetailHero, a separate real
randomised SMS campaign that is never joined to dunnhumby, an uplift model raised the SMS effect in
its top 30% to +8.1 points, against +3.3 on average. Ranking by propensity did no better than random.
Details: [UPLIFT_MODULE.md](docs/uplift/UPLIFT_MODULE.md).

## Run it

The project always runs in Docker, including on a laptop. You need Docker Desktop and the
model bundles in `artifacts/models/`. The bundles are gitignored, so rebuild them as described
below. Without them the web app still serves every analytics page and says that scoring is
unavailable.

```bash
docker compose up --build -d
```

- Web app: http://localhost:3000 — landing page, methodology and the analytics workspace
- API: http://localhost:8000/docs (local only)
- Legacy dashboard: http://localhost:8501 (Streamlit, kept until the web app is accepted as its replacement)

| Web route | What it shows |
|---|---|
| `/` | landing page with the evaluation evidence and a lazy 3D hero |
| `/methodology` | definitions, time handling, calibration, explanations and limits |
| `/app/overview` | both targets in separate, labelled panels; live API status |
| `/app/target-a` | Target A (REAL) model evidence: comparison, lift, PR curve, calibration, waves, premium sensitivity |
| `/app/campaign-planner` | historical top-share targeting scenario (not causal) |
| `/app/target-b` | Target B (SYNTHETIC) simulation design, results and integrity checks |
| `/app/explainability` | SHAP importance and how to read a contribution |
| `/app/scoring` | score a feature vector against the API (local Docker build only) |
| `/app/data-quality` | canonical tables, checks, missingness and data lineage |
| `/app/system` | API and model state, verified model versions |

If a port is taken, choose others:

```bash
BAZARO_PORT=8010 BAZARO_DASHBOARD_PORT=8502 BAZARO_WEB_PORT=3010 docker compose up --build -d
```

**Public website:** https://bazaro-propensity-engine-web.vercel.app (Vercel Hobby). It shows the
site shell and the methodology. Dataset-derived results are withheld pending the data owner's
permission, and live scoring is disabled. The same public build runs locally with
`docker compose --profile public-preview up -d --build web-public` on port 3001. See
[the deployment runbook](docs/frontend/DEPLOYMENT_RUNBOOK.md) and
[the post-deployment audit](docs/frontend/POST_DEPLOYMENT_AUDIT.md).

Stop everything:

```bash
docker compose down
```

## Reproduce from raw data

The dunnhumby data cannot be redistributed. Download it and place it as described in
[data/raw/README.md](data/raw/README.md). Then rebuild everything and run the tests **in Docker**
(the `tools` profile mounts your checkout; raw data is mounted read-only and never copied into an image):

```bash
docker compose --profile tools build
```

```bash
docker compose --profile tools run --rm pipeline
```

```bash
docker compose --profile tools run --rm tests
```

The pipeline command runs these eleven steps in order and stops at the first failure:

| Step | Command | Output |
|---|---|---|
| 1. Canonical database | `python -I scripts/build_canonical_db.py` | 12 tables, 23 integrity checks |
| 2. Target A labels | `python -I scripts/build_target_a_labels.py "<path to the dunnhumby CSV folder>"` | 408,404 labelled offers |
| 3. Target A features | `python -I scripts/build_features.py` | 62 point-in-time features, leakage audit |
| 4. Baselines | `python -I scripts/train_baselines.py` | dummy and logistic models |
| 5. LightGBM | `python -I scripts/train_gbm.py` | calibrated model bundle |
| 6. Explanations | `python -I scripts/explain_model.py` | figures, SHAP |
| 7. Rolling origin | `python -I scripts/rolling_origin_target_a.py` | results by campaign wave |
| 8. Premium definitions | `python -I scripts/premium_tier_sensitivity.py` | definitions A, B and C compared (validation fold only) |
| 9. Target B data | `python -I scripts/build_target_b.py` | synthetic membership and offers, labels, features, checks |
| 10. Target B models | `python -I scripts/train_target_b.py` | calibrated model bundle |
| 11. Web data export | `python -I scripts/export_web_data.py` | allowlisted aggregate JSON for the web app |

The optional uplift study needs the X5 files (see [data/raw/README.md](data/raw/README.md)); run `python -I scripts/build_x5_features.py`, then `python -I scripts/train_uplift.py`.

Each step can also be run on its own inside the same container, for example
`docker compose --profile tools run --rm pipeline python -I scripts/train_gbm.py`.

Then start the services and check them against locally loaded models:

```bash
docker compose up -d --build
```

```bash
docker compose --profile tools run --rm pipeline python -I scripts/smoke_test_api.py --url http://host.docker.internal:8000
```

The Python suite covers leakage, label boundaries, the purged split, premium classification, the
synthetic generator and its integrity checks, models, the API and its model manifest, the web
export's privacy rules, the API contract and every dashboard page. The web app has its own suites:

```bash
docker compose --profile tools run --rm web-tests   # ESLint, TypeScript, Vitest
```

```bash
docker compose --profile tools run --rm web-e2e     # Playwright, axe accessibility, responsive screenshots
```

## Rules this project keeps

- **Provenance is always visible.** Every Target B table, chart, report, API response, web page and dashboard view is marked SYNTHETIC.
- **No synthetic data outside Target B.** Target A, the EDA and all features use real data only.
- **No leakage.** A feature at cutoff day *C* uses only days before *C*. Tests and a real-data audit change every row on or after the cutoff and require identical features.
- **Honest evaluation.** Chronological splits where every training and validation label has matured before the next fold starts (purged for Target A, 90-day embargo gaps for Target B), calibration fitted on validation only, and segment and wave breakdowns reported. Every use of the Target A test fold is logged in its model card.
- **Propensity is not uplift.** Scores rank likely buyers. They do not measure what a coupon causes.
- **No licensed data in git or in images.** Raw data, the canonical database and model bundles are gitignored. Docker images hold code and aggregate reports only.

## Repository layout

| Path | Contents |
|---|---|
| `src/bazaro/` | package: `db` canonical layer, `labels`, `features`, `synthetic`, `models`, `evaluation`, `api`, `dashboard`, `webexport` |
| `apps/web/` | Next.js web app: landing page, methodology, analytics workspace, server-side API proxy |
| `scripts/` | pipeline steps, smoke test, diagram generator |
| `tests/` | unit, property, leakage, API and dashboard tests |
| `docs/` | model cards, data dictionary, schema, specs, decisions, governance |
| `reports/` | committed aggregate results, figures and data-quality report |
| `Dockerfile`, `Dockerfile.dashboard`, `Dockerfile.web`, `Dockerfile.pipeline`, `docker-compose.yml` | API, legacy dashboard, web app, and the tools image for the pipeline and tests |

## Documentation

- Model cards: [Target A](docs/model_card/MODEL_CARD_TARGET_A.md), [Target B](docs/model_card/MODEL_CARD_TARGET_B.md)
- Architecture: [ARCHITECTURE.md](docs/architecture/ARCHITECTURE.md), [canonical schema](docs/architecture/CANONICAL_SCHEMA.md), [ER diagram](docs/architecture/ER_DIAGRAM.md)
- Data: [data dictionary](docs/data_dictionary/DATA_DICTIONARY.md), [feature dictionary](docs/features/FEATURE_DICTIONARY.md), [synthetic Target B assumptions](docs/synthetic/TARGET_B_SYNTHETIC_ASSUMPTIONS.md)
- Labels: [Target A spec](docs/features/TARGET_A_LABEL_SPEC.md), [Target B spec](docs/features/TARGET_B_LABEL_SPEC.md)
- Serving: [API](docs/api/API.md), [web app architecture](docs/frontend/IMPLEMENTATION_ARCHITECTURE.md), [design system](docs/frontend/DESIGN_SYSTEM.md), [deployment runbook](docs/frontend/DEPLOYMENT_RUNBOOK.md), [legacy dashboard](docs/dashboard/DASHBOARD.md)
- Governance: [DPDP note](docs/governance/DPDP_GOVERNANCE_NOTE.md), [decision log](docs/project/DECISION_LOG.md), [progress](docs/project/PROJECT_PROGRESS.md)
- Uplift: [X5 RetailHero study](docs/uplift/UPLIFT_MODULE.md)
- Quality and presentation: [QA report](reports/qa/QA_REPORT.md), [final deck and demo script](docs/presentations/README.md)

## Limitations

- The data come from a US grocer with relative days and US dollars, so the pipeline transfers to Bazaro but the numbers do not.
- 97.6% of the Target A test fold is one TypeA campaign wave, so the results say little about other campaign types.
- Target B is simulated. Its metrics describe the simulation, not real customers.
- The API, web app and dashboard are local prototypes with no authentication. Public live scoring stays disabled until licence, artifact hosting and abuse controls are decided.

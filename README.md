<div align="center">

# Bazaro Propensity Engine

### Spend the promotion budget where it actually lands.

Bazaro scores every household on how likely it is to act on an offer, explains each score,
and shows a campaign planner where to draw the line. It is tested on real grocery data and is
honest about everything it cannot prove.

**8.4×** better than chance at finding buyers · **64%** of purchases in the top 10% of scores · probabilities that mean what they say (calibration error **0.003**)

[Live demo](https://bazaro-propensity-engine-web.vercel.app) · [Run it locally in one command](#see-it-in-one-command) · [Answers to hard questions](#answers-to-the-hard-questions) · [Methodology](docs/model_card/MODEL_CARD_TARGET_A.md)

</div>

---

## The problem

Blanket promotions treat every basket the same. Most of the coupon budget goes to people who
would never use it, or who would have bought anyway.

## What Bazaro does

It answers two separate questions for a grocer, with deliberately different evidence:

| | **Target A: premium trade-up** | **Target B: Bazaro Plus membership** |
|---|---|---|
| The question | Will this household buy a private-label product in the promoted category within **30 days** of seeing a coupon? | Will this eligible non-member join Bazaro Plus within **90 days**? |
| The data | **REAL**: dunnhumby *The Complete Journey*, 2,500 US households, two years of baskets and campaigns | **SYNTHETIC**: a clearly labelled simulated programme built on the same real households |
| What it proves | The model ranks real buyers well, on data it never saw | The pipeline learns a planted behaviour; it is not evidence about real signups |

The two targets are scored, reported and shown separately. They are never combined.

## The proof (Target A, real data, out-of-time test)

Tested on **146,326** later coupon offers the model never saw during training or calibration. The base rate is 6.6%.

| What we measured | Brief target | Bazaro (calibrated LightGBM) | In plain words |
|---|:-:|:-:|---|
| PR-AUC ÷ base rate | ≥ 4× | **8.40×** | It finds likely buyers 8.4× better than picking at random |
| Top-decile lift | ≥ 3× | **6.43×** | The 10% of offers it ranks highest convert 6.4× as often as average |
| Calibration error (ECE) | ≤ 0.02 | **0.003** | A score of 30% means roughly 30 in 100 households act |

- **Budget focus:** contacting only the top 10% of scored offers would have reached **64%** of all the purchases that happened, at a **42%** hit rate (against 6.6% on average).
- **Stable over time:** across three campaign waves, lift stays between **5.9× and 6.6×**.
- **Beats a strong baseline:** a calibrated logistic regression scores 8.12× / 6.32× / 0.012, so LightGBM wins on all three.

## Why it can be trusted

| Promise | How it is kept |
|---|---|
| 🧾 **Real vs simulated is always visible** | Every Target B table, chart, API response and page carries a SYNTHETIC label. Target A uses real data only. |
| ⏱️ **No peeking at the future** | A feature at cut-off day *C* uses only days before *C*. Tests change every row on or after *C* and require identical features. |
| 📏 **Fair, time-ordered testing** | Chronological, purged splits. Calibration and early stopping never see the test fold. Every use of the test fold is logged in the model card. |
| 🔍 **Every score explains itself** | TreeSHAP shows which recent behaviour moved each score up or down. |
| 🎯 **Propensity is not uplift** | Scores rank who is likely to act; they do not claim a coupon causes it. The uplift study below shows the difference. |
| 🔒 **No licensed data leaks** | Raw data, the database and model files are never in git or Docker images. The public site withholds every dataset-derived number. |

## How it works

```mermaid
flowchart LR
    A["🛒 Raw baskets<br/>real dunnhumby data"] --> B["✅ Validate<br/>12 tables, 23 checks"]
    B --> C["🧮 Point-in-time features<br/>62 per offer, leakage-audited"]
    C --> D["📈 Calibrated model<br/>LightGBM + isotonic"]
    D --> E["💬 Score + reasons<br/>FastAPI, TreeSHAP"]
    E --> F["🎯 Decide<br/>rank, then choose the cut-off"]
```

![System architecture](docs/architecture/architecture.png)

The browser talks only to the Next.js web app. Scoring requests go to the FastAPI service over a
private Docker network, and model files never leave the API container. (Diagram source:
[architecture.excalidraw](docs/architecture/architecture.excalidraw).)

## See it in one command

You need Docker Desktop.

```bash
docker compose up --build -d
```

| Open | What you get |
|---|---|
| http://localhost:3000 | The web app: landing page, methodology and analytics workspace |
| http://localhost:8000/docs | The scoring API (local only) |
| http://localhost:8501 | The legacy Streamlit dashboard, kept until the web app replaces it |

Live scoring needs the model bundles in `artifacts/models/`. They are gitignored, so build them
with the [pipeline](#reproduce-everything-from-raw-data). Without them every analytics page still
works and the app says that scoring is unavailable.

Ports taken? Pick others:

```bash
BAZARO_PORT=8010 BAZARO_DASHBOARD_PORT=8502 BAZARO_WEB_PORT=3010 docker compose up --build -d
```

Stop everything with `docker compose down`.

### A tour of the web app

| Route | What it shows |
|---|---|
| `/` | The story in five chapters (observe, validate, understand, estimate, decide) with an interactive 3D tour; a static picture on phones and with reduced motion |
| `/methodology` | Definitions, time handling, calibration, explanations and limits |
| `/app/overview` | Both targets side by side, in separate labelled panels, with live API status |
| `/app/target-a` | Target A (REAL) evidence: model comparison, lift, PR curve, calibration, waves |
| `/app/campaign-planner` | Move the cut-off and see how many historical purchases it would have reached (not causal) |
| `/app/target-b` | Target B (SYNTHETIC) simulation design, results and integrity checks |
| `/app/explainability` | What drives the scores, and how to read a contribution |
| `/app/scoring` | Score a household against the API (local Docker build only) |
| `/app/data-quality` | Canonical tables, checks, missing values and data lineage |
| `/app/system` | API and model state, verified model versions |

**Public demo:** https://bazaro-propensity-engine-web.vercel.app shows the site and the
methodology. Dataset-derived results are withheld until the data owner gives permission, and live
scoring is off. Run the same public build locally with
`docker compose --profile public-preview up -d --build web-public` (port 3001). See the
[deployment runbook](docs/frontend/DEPLOYMENT_RUNBOOK.md) and the
[post-deployment audit](docs/frontend/POST_DEPLOYMENT_AUDIT.md).

## Answers to the hard questions

**"Is this real data, or a demo?"**
Target A is real: dunnhumby's *The Complete Journey*, 2,500 US households over two years. Target B
is simulated, because no public retail dataset records a membership programme and real membership
data will not be provided. It is labelled SYNTHETIC everywhere and its results are never presented
as evidence about real customers.

**"Did you test on data the model already saw?"**
No. The test fold is later in time than training and validation. Training rows are purged if
their outcome was not known before the next fold starts. Calibration uses the validation fold
only. Every look at the test fold is logged in the [model card](docs/model_card/MODEL_CARD_TARGET_A.md).

**"Will targeting the top scores increase sales?"**
Not necessarily, and Bazaro does not claim it. A high score means *likely to buy*, and many of
those households would buy anyway. Measuring what a coupon *adds* needs a controlled experiment.
The [uplift study](#beyond-propensity-uplift) shows this on a real randomised campaign.

**"Can I trust a score of 30%?"**
Yes, on this data. Scores are calibrated on held-out data, and the test calibration error is
0.003. Calibration does depend on recent data: at the earliest rolling origin the error is 0.0200,
right at the 0.02 limit, so it should be refreshed on recent campaign waves before reuse.

**"Why are Target B's numbers so much lower?"**
On purpose. Generator v2 stopped leaking real campaign exposures into the simulation, so the task
became honest and harder (PR-AUC ÷ base rate 1.78×, lift 2.21×). The claim is narrow: the pipeline
recovers the behavioural drivers the simulation planted.

**"Will it work on our customers?"**
The pipeline transfers; the numbers do not. The data come from a US grocer (relative days, US
dollars), and 97.6% of the Target A test fold is one campaign type. Retrain and re-evaluate on your
own data first.

**"Is customer data safe?"**
No licensed data is committed or baked into images. The web app reads only an allowlisted
aggregate export. The public build is checked automatically for any data-derived value before it
ships. See the [DPDP governance note](docs/governance/DPDP_GOVERNANCE_NOTE.md).

**"What would it take to go to production?"**
Authentication, artifact hosting, abuse controls and a licence decision. Until then the API, web
app and dashboard are local prototypes and public live scoring stays off.

## Full results

Version 2.0, rebuilt in Docker on 2026-11-22 (half-open 30-day label window, purged split,
synthetic-offer generator v2). v1.1 results are archived in `reports/archive/v1.1_2026-11-21/`.

**Target A** (REAL, out-of-time test fold, 146,326 offers, base rate 6.6%)

| Model | PR-AUC ÷ base rate | Top-decile lift | ECE |
|---|--:|--:|--:|
| Brief target | ≥ 4× | ≥ 3× | ≤ 0.02 |
| Logistic regression, calibrated | 8.12× | 6.32× | 0.012 |
| **LightGBM, calibrated** | **8.40×** | **6.43×** | **0.003** |

The official label is a private-label (store-brand) purchase. Price-based definitions B and C were
compared on the validation fold only, and the choice of official definition awaits owner and mentor
approval (D-23).

**Target B** (SYNTHETIC labels, test fold 2,483 rows, base rate 7.1%)

| Model | PR-AUC ÷ base rate | Top-decile lift | ECE |
|---|--:|--:|--:|
| Rule: rank by 90-day spend | 1.42× | 1.70× | n/a |
| Logistic regression, calibrated | 1.44× | 2.27× | 0.029 |
| **LightGBM, calibrated** | **1.78×** | **2.21×** | **0.010** |

Scores fell from v1 (2.52×, lift 3.55×) because generator v2 no longer uses real campaign
exposures, which the model could see as a feature.

## Beyond propensity: uplift

Propensity says who will buy, not whom a campaign changes. On X5 RetailHero, a separate real
randomised SMS campaign that is never joined to dunnhumby, an uplift model found the people the SMS
actually moved: **+8.1 points** in its top 30%, against **+3.3** on average. Ranking by propensity
alone did no better than random. Details: [UPLIFT_MODULE.md](docs/uplift/UPLIFT_MODULE.md).

## Reproduce everything from raw data

The dunnhumby data cannot be redistributed. Download it and place it as described in
[data/raw/README.md](data/raw/README.md). Then rebuild and test everything **in Docker** (the
`tools` profile mounts your checkout; raw data is mounted read-only and never copied into an image):

```bash
docker compose --profile tools build
```

```bash
docker compose --profile tools run --rm pipeline
```

```bash
docker compose --profile tools run --rm tests
```

The pipeline runs eleven steps in order and stops at the first failure:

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

Run any single step inside the same container, for example
`docker compose --profile tools run --rm pipeline python -I scripts/train_gbm.py`. The optional
uplift study needs the X5 files (see [data/raw/README.md](data/raw/README.md)); run
`python -I scripts/build_x5_features.py`, then `python -I scripts/train_uplift.py`.

Then start the services and check them against the models you built:

```bash
docker compose up -d --build
```

```bash
docker compose --profile tools run --rm pipeline python -I scripts/smoke_test_api.py --url http://host.docker.internal:8000
```

### Tests

The Python suite covers leakage, label boundaries, the purged split, premium classification, the
synthetic generator and its integrity checks, models, the API and its model manifest, the web
export's privacy rules, the API contract and every dashboard page. The whole official verification
is one command: it builds every image from the current commit, refuses stale ones, and runs every
suite below plus the API fault scenarios and an audit that no image holds household rows, model
bundles or secrets:

```bash
bash scripts/docker/verify.sh   # on Windows, from Git Bash
```

The web app's suites on their own:

```bash
docker compose --profile tools run --rm web-tests   # ESLint, TypeScript, Vitest
```

```bash
docker compose --profile tools run --rm web-e2e     # Playwright, axe accessibility, responsive screenshots
```

## Limitations

- The data come from a US grocer with relative days and US dollars: the pipeline transfers to Bazaro, the numbers do not.
- 97.6% of the Target A test fold is one TypeA campaign wave, so the results say little about other campaign types.
- Target B is simulated. Its metrics describe the simulation, not real customers.
- The API, web app and dashboard are local prototypes with no authentication. Public live scoring stays disabled until licence, artifact hosting and abuse controls are decided.

## Repository layout

| Path | Contents |
|---|---|
| `src/bazaro/` | Python package: `db` canonical layer, `labels`, `features`, `synthetic`, `models`, `evaluation`, `api`, `dashboard`, `webexport` |
| `apps/web/` | Next.js web app: landing page, methodology, analytics workspace, server-side API proxy |
| `scripts/` | Pipeline steps, smoke test, diagram generator |
| `tests/` | Unit, property, leakage, API and dashboard tests |
| `docs/` | Model cards, data dictionary, schema, specs, decisions, governance |
| `reports/` | Committed aggregate results, figures and data-quality report |
| `Dockerfile`, `Dockerfile.dashboard`, `Dockerfile.web`, `Dockerfile.pipeline`, `docker-compose.yml` | API, legacy dashboard, web app, and the tools image for the pipeline and tests |

## Documentation

- **Model cards:** [Target A](docs/model_card/MODEL_CARD_TARGET_A.md), [Target B](docs/model_card/MODEL_CARD_TARGET_B.md)
- **Architecture:** [ARCHITECTURE.md](docs/architecture/ARCHITECTURE.md), [canonical schema](docs/architecture/CANONICAL_SCHEMA.md), [ER diagram](docs/architecture/ER_DIAGRAM.md)
- **Data:** [data dictionary](docs/data_dictionary/DATA_DICTIONARY.md), [feature dictionary](docs/features/FEATURE_DICTIONARY.md), [synthetic Target B assumptions](docs/synthetic/TARGET_B_SYNTHETIC_ASSUMPTIONS.md)
- **Labels:** [Target A spec](docs/features/TARGET_A_LABEL_SPEC.md), [Target B spec](docs/features/TARGET_B_LABEL_SPEC.md)
- **Serving:** [API](docs/api/API.md), [web app architecture](docs/frontend/IMPLEMENTATION_ARCHITECTURE.md), [design system](docs/frontend/DESIGN_SYSTEM.md), [deployment runbook](docs/frontend/DEPLOYMENT_RUNBOOK.md), [legacy dashboard](docs/dashboard/DASHBOARD.md)
- **Governance:** [DPDP note](docs/governance/DPDP_GOVERNANCE_NOTE.md), [decision log](docs/project/DECISION_LOG.md), [progress](docs/project/PROJECT_PROGRESS.md)
- **Uplift:** [X5 RetailHero study](docs/uplift/UPLIFT_MODULE.md)
- **Pitching:** [QA report](reports/qa/QA_REPORT.md), [final deck and demo script](docs/presentations/README.md)

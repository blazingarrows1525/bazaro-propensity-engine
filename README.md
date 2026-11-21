# Bazaro Premium Trade-Up & Membership Propensity Engine

Two propensity models for Bazaro, a grocer that wants more customers to trade up to premium
products and to join its Bazaro Plus membership. Both run behind a scoring API and a dashboard
in Docker.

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

**Target A** (real data, out-of-time test fold, 146,326 offers, base rate 6.7%)

| Model | PR-AUC ÷ base rate | Top-decile lift | ECE |
|---|--:|--:|--:|
| Brief target | ≥ 4× | ≥ 3× | ≤ 0.02 |
| Logistic regression, calibrated | 8.05× | 6.31× | 0.012 |
| **LightGBM, calibrated** | **8.34×** | **6.42×** | **0.003** |

The top decile of scores holds 64% of all conversions, at a 43% hit rate. A rolling-origin
check over three campaign waves keeps lift between 5.9× and 6.5×. Calibration needs recent
data: at the earliest origin the ECE is 0.023, just above the target. A price-based premium
definition also meets all three targets.

**Target B** (SYNTHETIC labels, test fold 2,537 rows, base rate 7.1%)

| Model | PR-AUC ÷ base rate | Top-decile lift | ECE |
|---|--:|--:|--:|
| Rule: rank by 90-day spend | 1.76× | 2.22× | n/a |
| Logistic regression, calibrated | 1.82× | 2.72× | 0.026 |
| **LightGBM, calibrated** | **2.52×** | **3.55×** | **0.016** |

LightGBM recovers the drivers that the generator planted. That is the claim Target B supports,
and nothing more.

## Uplift stretch goal

Propensity says who will buy, not whom a campaign changes. On X5 RetailHero, a separate real
randomised SMS campaign that is never joined to dunnhumby, an uplift model raised the SMS effect in
its top 30% to +8.1 points, against +3.3 on average. Ranking by propensity did no better than random.
Details: [UPLIFT_MODULE.md](docs/uplift/UPLIFT_MODULE.md).

## Run it

The project always runs in Docker, including on a laptop. You need Docker Desktop and the
model bundles in `artifacts/models/`. The bundles are gitignored, so rebuild them as described
below.

```bash
docker compose up --build -d
```

- Dashboard: http://localhost:8501
- API: http://localhost:8000/docs

If a port is taken, choose others:

```bash
BAZARO_PORT=8010 BAZARO_DASHBOARD_PORT=8502 docker compose up --build -d
```

Stop everything:

```bash
docker compose down
```

## Reproduce from raw data

The dunnhumby data cannot be redistributed. Download it and place it as described in
[data/raw/README.md](data/raw/README.md). Then run these steps in order, with Python 3.10 and
`pip install -r requirements.txt`:

| Step | Command | Output |
|---|---|---|
| 1. Canonical database | `python -I scripts/build_canonical_db.py` | 12 tables, 23 integrity checks |
| 2. Target A labels | `python -I scripts/build_target_a_labels.py "<path to the dunnhumby CSV folder>"` | 408,404 labelled offers |
| 3. Target A features | `python -I scripts/build_features.py` | 62 point-in-time features, leakage audit |
| 4. Baselines | `python -I scripts/train_baselines.py` | dummy and logistic models |
| 5. LightGBM | `python -I scripts/train_gbm.py` | calibrated model bundle |
| 6. Explanations | `python -I scripts/explain_model.py` | figures, SHAP |
| 7. Rolling origin | `python -I scripts/rolling_origin_target_a.py` | results by campaign wave |
| 8. Premium sensitivity | `python -I scripts/premium_tier_sensitivity.py` | private label against price tier |
| 9. Target B data | `python -I scripts/build_target_b.py` | synthetic membership, labels, features, checks |
| 10. Target B models | `python -I scripts/train_target_b.py` | calibrated model bundle |

The optional uplift study needs the X5 files (see [data/raw/README.md](data/raw/README.md)); run `python -I scripts/build_x5_features.py`, then `python -I scripts/train_uplift.py`.

Or run all ten main steps in order with one command, which stops at the first failure (about 7 minutes):

```bash
python -I scripts/run_pipeline.py
```

Then start the containers and check them:

```bash
python -I scripts/smoke_test_api.py --url http://localhost:8000
```

Run the tests with:

```bash
python -m pytest
```

There are 126 tests. They cover leakage, labels, the synthetic generator and its integrity
checks, models, the API and every dashboard page.

## Rules this project keeps

- **Provenance is always visible.** Every Target B table, chart, report, API response and dashboard view is marked SYNTHETIC.
- **No synthetic data outside Target B.** Target A, the EDA and all features use real data only.
- **No leakage.** A feature at cutoff day *C* uses only days before *C*. Tests and a real-data audit change every row on or after the cutoff and require identical features.
- **Honest evaluation.** Chronological splits with embargo gaps, a test fold scored once, calibration checked, and segment and wave breakdowns reported.
- **Propensity is not uplift.** Scores rank likely buyers. They do not measure what a coupon causes.
- **No licensed data in git or in images.** Raw data, the canonical database and model bundles are gitignored. Docker images hold code and aggregate reports only.

## Repository layout

| Path | Contents |
|---|---|
| `src/bazaro/` | package: `db` canonical layer, `labels`, `features`, `synthetic`, `models`, `evaluation`, `api`, `dashboard` |
| `scripts/` | pipeline steps, smoke test, diagram generator |
| `tests/` | unit, property, leakage, API and dashboard tests |
| `docs/` | model cards, data dictionary, schema, specs, decisions, governance |
| `reports/` | committed aggregate results, figures and data-quality report |
| `Dockerfile`, `Dockerfile.dashboard`, `docker-compose.yml` | the two services |

## Documentation

- Model cards: [Target A](docs/model_card/MODEL_CARD_TARGET_A.md), [Target B](docs/model_card/MODEL_CARD_TARGET_B.md)
- Architecture: [ARCHITECTURE.md](docs/architecture/ARCHITECTURE.md), [canonical schema](docs/architecture/CANONICAL_SCHEMA.md), [ER diagram](docs/architecture/ER_DIAGRAM.md)
- Data: [data dictionary](docs/data_dictionary/DATA_DICTIONARY.md), [feature dictionary](docs/features/FEATURE_DICTIONARY.md), [synthetic Target B assumptions](docs/synthetic/TARGET_B_SYNTHETIC_ASSUMPTIONS.md)
- Labels: [Target A spec](docs/features/TARGET_A_LABEL_SPEC.md), [Target B spec](docs/features/TARGET_B_LABEL_SPEC.md)
- Serving: [API](docs/api/API.md), [dashboard](docs/dashboard/DASHBOARD.md)
- Governance: [DPDP note](docs/governance/DPDP_GOVERNANCE_NOTE.md), [decision log](docs/project/DECISION_LOG.md), [progress](docs/project/PROJECT_PROGRESS.md)
- Uplift: [X5 RetailHero study](docs/uplift/UPLIFT_MODULE.md)
- Quality and presentation: [QA report](reports/qa/QA_REPORT.md), [final deck and demo script](docs/presentations/README.md)

## Limitations

- The data come from a US grocer with relative days and US dollars, so the pipeline transfers to Bazaro but the numbers do not.
- 97.6% of the Target A test fold is one TypeA campaign wave, so the results say little about other campaign types.
- Target B is simulated. Its metrics describe the simulation, not real customers.
- The API and dashboard are local prototypes with no authentication.

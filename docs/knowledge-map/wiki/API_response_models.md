# API response models

> 18 nodes · cohesion 0.14

## Key Concepts

- **api/app.py** (18 connections) — `src/bazaro/api/app.py`
- **scoring.py** (13 connections) — `src/bazaro/api/scoring.py`
- **load_model()** (11 connections) — `src/bazaro/api/scoring.py`
- **ScoringError** (6 connections) — `src/bazaro/api/scoring.py`
- **models/__init__.py** (5 connections) — `src/bazaro/models/__init__.py`
- **_metrics()** (2 connections) — `src/bazaro/api/scoring.py`
- **HealthResponse** (1 connections) — `src/bazaro/api/app.py`
- **ModelHealth** (1 connections) — `src/bazaro/api/app.py`
- **ModelMetadata** (1 connections) — `src/bazaro/api/app.py`
- **ModelTestMetrics** (1 connections) — `src/bazaro/api/app.py`
- **Bazaro scoring API (FastAPI). Endpoints GET /health service and model status…** (1 connections) — `src/bazaro/api/app.py`
- **Reason** (1 connections) — `src/bazaro/api/app.py`
- **ScoreRequest** (1 connections) — `src/bazaro/api/app.py`
- **ScoreResponse** (1 connections) — `src/bazaro/api/app.py`
- **ScoreResult** (1 connections) — `src/bazaro/api/app.py`
- **Scoring core for the API: load a calibrated LightGBM bundle, score records,…** (1 connections) — `src/bazaro/api/scoring.py`
- **Load one bundle. Raises FileNotFoundError, or manifest.ManifestMismatch when…** (1 connections) — `src/bazaro/api/scoring.py`
- **Input the model cannot score (unknown feature, wrong type). Mapped to HTTP 422.** (1 connections) — `src/bazaro/api/scoring.py`

## Relationships

- [API manifest tests](API_manifest_tests.md) (6 shared connections)
- [API endpoint tests](API_endpoint_tests.md) (3 shared connections)
- [Model manifest](Model_manifest.md) (3 shared connections)
- [ScoringModel class](ScoringModel_class.md) (3 shared connections)
- [Web export and legacy dashboard](Web_export_and_legacy_dashboard.md) (3 shared connections)
- [LightGBM model code](LightGBM_model_code.md) (2 shared connections)
- [API smoke test](API_smoke_test.md) (2 shared connections)
- [Initial risk register](Initial_risk_register.md) (1 shared connections)
- [Loop 0 audits and runbook](Loop_0_audits_and_runbook.md) (1 shared connections)
- [Web export privacy tests](Web_export_privacy_tests.md) (1 shared connections)

## Source Files

- `src/bazaro/api/app.py`
- `src/bazaro/api/scoring.py`
- `src/bazaro/models/__init__.py`

## Audit Trail

- EXTRACTED: 45 (98%)
- INFERRED: 1 (2%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*
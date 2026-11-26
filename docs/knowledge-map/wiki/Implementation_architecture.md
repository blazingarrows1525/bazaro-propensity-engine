# Implementation architecture

> 18 nodes · cohesion 0.11

## Key Concepts

- **Implementation Architecture** (34 connections) — `docs/frontend/IMPLEMENTATION_ARCHITECTURE.md`
- **test_api_contract.py** (5 connections) — `tests/web/test_api_contract.py`
- **features** (4 connections) — `apps/web/src/lib/data/index.ts`
- **target_a.json** (2 connections) — `apps/web/src/data/generated/target_a.json`
- **Runtime modes (local Docker vs analytics-only)** (2 connections) — `docs/frontend/IMPLEMENTATION_ARCHITECTURE.md`
- **web-public analytics-only preview service** (2 connections) — `docs/frontend/IMPLEMENTATION_ARCHITECTURE.md`
- **data_quality.json** (1 connections) — `apps/web/src/data/generated/data_quality.json`
- **explainability.json** (1 connections) — `apps/web/src/data/generated/explainability.json`
- **features.json** (1 connections) — `apps/web/src/data/generated/features.json`
- **index.json** (1 connections) — `apps/web/src/data/generated/index.json`
- **planner.json** (1 connections) — `apps/web/src/data/generated/planner.json`
- **target_b.json** (1 connections) — `apps/web/src/data/generated/target_b.json`
- **uplift.json** (1 connections) — `apps/web/src/data/generated/uplift.json`
- **openapi.snapshot.json** (1 connections) — `apps/web/src/types/openapi.snapshot.json`
- **The committed API contract for the frontend matches the live FastAPI app.** (1 connections) — `tests/web/test_api_contract.py`
- **test_committed_openapi_snapshot_matches_the_app()** (1 connections) — `tests/web/test_api_contract.py`
- **test_contract_has_only_the_three_endpoints()** (1 connections) — `tests/web/test_api_contract.py`
- **test_generated_typescript_is_current()** (1 connections) — `tests/web/test_api_contract.py`

## Relationships

- [Web export schema](Web_export_schema.md) (3 shared connections)
- [Frontend ADRs and architecture](Frontend_ADRs_and_architecture.md) (3 shared connections)
- [Design system and System page](Design_system_and_System_page.md) (2 shared connections)
- [Project README (introduction)](Project_README_introduction.md) (2 shared connections)
- [Release checklist, Loop 10 review](Release_checklist,_Loop_10_review.md) (2 shared connections)
- [App shell and file inventory](App_shell_and_file_inventory.md) (2 shared connections)
- [Web export and legacy dashboard](Web_export_and_legacy_dashboard.md) (2 shared connections)
- [Static export approach](Static_export_approach.md) (2 shared connections)
- [Data exposure audit](Data_exposure_audit.md) (1 shared connections)
- [README: labels, features and pipeline](README-_labels,_features_and_pipeline.md) (1 shared connections)
- [3D hero and WebGL probe](3D_hero_and_WebGL_probe.md) (1 shared connections)
- [Methodology and provenance UI](Methodology_and_provenance_UI.md) (1 shared connections)

## Source Files

- `apps/web/src/data/generated/data_quality.json`
- `apps/web/src/data/generated/explainability.json`
- `apps/web/src/data/generated/features.json`
- `apps/web/src/data/generated/index.json`
- `apps/web/src/data/generated/planner.json`
- `apps/web/src/data/generated/target_a.json`
- `apps/web/src/data/generated/target_b.json`
- `apps/web/src/data/generated/uplift.json`
- `apps/web/src/lib/data/index.ts`
- `apps/web/src/types/openapi.snapshot.json`
- `docs/frontend/IMPLEMENTATION_ARCHITECTURE.md`
- `tests/web/test_api_contract.py`

## Audit Trail

- EXTRACTED: 43 (98%)
- INFERRED: 1 (2%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*
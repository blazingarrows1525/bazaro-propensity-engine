# API manifest tests

> 21 nodes · cohesion 0.14

## Key Concepts

- **create_app()** (18 connections) — `src/bazaro/api/app.py`
- **test_manifest.py** (18 connections) — `tests/api/test_manifest.py`
- **_bundle()** (7 connections) — `tests/api/test_app.py`
- **test_real_target_a_model_agrees_with_direct_scoring()** (4 connections) — `tests/api/test_app.py`
- **test_without_manifest_the_version_is_unverified_not_guessed()** (4 connections) — `tests/api/test_manifest.py`
- **test_checksum_mismatch_refuses_to_load()** (3 connections) — `tests/api/test_manifest.py`
- **health()** (2 connections) — `src/bazaro/api/app.py`
- **client()** (2 connections) — `tests/api/test_app.py`
- **test_missing_model_degrades_health_and_returns_503()** (2 connections) — `tests/api/test_app.py`
- **models_with_manifest()** (2 connections) — `tests/api/test_manifest.py`
- **test_api_reports_manifest_versions_as_verified()** (2 connections) — `tests/api/test_manifest.py`
- **test_health_errors_never_expose_paths()** (2 connections) — `tests/api/test_manifest.py`
- **test_library_version_mismatch_refuses_to_load()** (2 connections) — `tests/api/test_manifest.py`
- **test_openapi_documents_typed_responses()** (2 connections) — `tests/api/test_manifest.py`
- **test_real_bundles_match_the_manifest_and_the_api_agrees()** (2 connections) — `tests/api/test_manifest.py`
- **list_models()** (1 connections) — `src/bazaro/api/app.py`
- **score()** (1 connections) — `src/bazaro/api/app.py`
- **Model manifest: versions come from the artifact manifest, never from a hard-…** (1 connections) — `tests/api/test_manifest.py`
- **test_committed_manifest_uses_the_declared_model_versions()** (1 connections) — `tests/api/test_manifest.py`
- **test_manifest_contains_no_paths()** (1 connections) — `tests/api/test_manifest.py`
- **test_manifest_records_version_checksum_and_libraries()** (1 connections) — `tests/api/test_manifest.py`

## Relationships

- [API endpoint tests](API_endpoint_tests.md) (7 shared connections)
- [API response models](API_response_models.md) (6 shared connections)
- [LightGBM model code](LightGBM_model_code.md) (2 shared connections)
- [Resilience and fault injection](Resilience_and_fault_injection.md) (2 shared connections)
- [API contract export](API_contract_export.md) (1 shared connections)
- [Web export and legacy dashboard](Web_export_and_legacy_dashboard.md) (1 shared connections)
- [Baseline models](Baseline_models.md) (1 shared connections)

## Source Files

- `src/bazaro/api/app.py`
- `tests/api/test_app.py`
- `tests/api/test_manifest.py`

## Audit Trail

- EXTRACTED: 44 (90%)
- INFERRED: 5 (10%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*
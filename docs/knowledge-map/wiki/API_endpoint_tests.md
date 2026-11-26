# API endpoint tests

> 15 nodes · cohesion 0.13

## Key Concepts

- **test_app.py** (22 connections) — `tests/api/test_app.py`
- **lifespan()** (4 connections) — `src/bazaro/api/app.py`
- **model_dir()** (3 connections) — `tests/api/test_app.py`
- **API tests. Tiny fixture models are trained in a temp folder, so the tests need…** (1 connections) — `tests/api/test_app.py`
- **test_bad_input_is_rejected_with_422()** (1 connections) — `tests/api/test_app.py`
- **test_batch_keeps_input_order()** (1 connections) — `tests/api/test_app.py`
- **test_contributions_add_up_to_the_raw_score()** (1 connections) — `tests/api/test_app.py`
- **test_health_reports_both_models()** (1 connections) — `tests/api/test_app.py`
- **test_missing_feature_is_scored_as_unknown_and_reported()** (1 connections) — `tests/api/test_app.py`
- **test_models_endpoint_lists_features_and_provenance()** (1 connections) — `tests/api/test_app.py`
- **test_score_returns_calibrated_probability_and_sorted_reasons()** (1 connections) — `tests/api/test_app.py`
- **test_target_b_response_carries_the_synthetic_disclaimer()** (1 connections) — `tests/api/test_app.py`
- **test_unknown_feature_is_named_in_the_error()** (1 connections) — `tests/api/test_app.py`
- **test_unknown_target_is_404()** (1 connections) — `tests/api/test_app.py`
- **test_unseen_category_is_scored_with_a_warning()** (1 connections) — `tests/api/test_app.py`

## Relationships

- [API manifest tests](API_manifest_tests.md) (7 shared connections)
- [API response models](API_response_models.md) (3 shared connections)
- [Model manifest](Model_manifest.md) (1 shared connections)
- [LightGBM model code](LightGBM_model_code.md) (1 shared connections)
- [Data exposure audit](Data_exposure_audit.md) (1 shared connections)

## Source Files

- `src/bazaro/api/app.py`
- `tests/api/test_app.py`

## Audit Trail

- EXTRACTED: 25 (93%)
- INFERRED: 2 (7%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*
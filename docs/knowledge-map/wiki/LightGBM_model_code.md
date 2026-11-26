# LightGBM model code

> 15 nodes · cohesion 0.22

## Key Concepts

- **to_lgbm_frame()** (15 connections) — `src/bazaro/models/gbm.py`
- **gbm.py** (11 connections) — `src/bazaro/models/gbm.py`
- **test_gbm.py** (11 connections) — `tests/models/test_gbm.py`
- **fit_lgbm()** (6 connections) — `src/bazaro/models/gbm.py`
- **test_fit_lgbm_early_stops_on_validation_and_outputs_probabilities()** (5 connections) — `tests/models/test_gbm.py`
- **test_fit_lgbm_is_deterministic_with_fixed_seed()** (5 connections) — `tests/models/test_gbm.py`
- **_matrix()** (4 connections) — `tests/models/test_gbm.py`
- **test_to_lgbm_frame_makes_categoricals_category_dtype_and_keeps_nan()** (4 connections) — `tests/models/test_gbm.py`
- **Day 13 — LightGBM for Target A on the same split/metrics as the baselines. Why…** (1 connections) — `src/bazaro/models/gbm.py`
- **Cast categorical columns to pandas 'category' (LightGBM native). NaN is left as…** (1 connections) — `src/bazaro/models/gbm.py`
- **Tests for the Day 13 LightGBM model (same split + metrics as the baselines).…** (1 connections) — `tests/models/test_gbm.py`
- **real_reports()** (1 connections) — `tests/models/test_gbm.py`
- **test_real_comparison_table_includes_baseline_and_gbm()** (1 connections) — `tests/models/test_gbm.py`
- **test_real_gbm_calibration_and_early_stopping_never_touch_test()** (1 connections) — `tests/models/test_gbm.py`
- **test_real_gbm_uses_same_split_as_baseline()** (1 connections) — `tests/models/test_gbm.py`

## Relationships

- [Baseline models](Baseline_models.md) (4 shared connections)
- [LightGBM training script](LightGBM_training_script.md) (3 shared connections)
- [Model metrics, Target B training](Model_metrics,_Target_B_training.md) (3 shared connections)
- [Evaluation curves and explanations](Evaluation_curves_and_explanations.md) (2 shared connections)
- [Premium definition sensitivity](Premium_definition_sensitivity.md) (2 shared connections)
- [Rolling-origin check](Rolling-origin_check.md) (2 shared connections)
- [API response models](API_response_models.md) (2 shared connections)
- [API manifest tests](API_manifest_tests.md) (2 shared connections)
- [API endpoint tests](API_endpoint_tests.md) (1 shared connections)
- [ScoringModel class](ScoringModel_class.md) (1 shared connections)

## Source Files

- `src/bazaro/models/gbm.py`
- `tests/models/test_gbm.py`

## Audit Trail

- EXTRACTED: 45 (100%)
- INFERRED: 0 (0%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*
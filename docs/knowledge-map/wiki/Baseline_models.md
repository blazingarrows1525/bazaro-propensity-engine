# Baseline models

> 18 nodes · cohesion 0.19

## Key Concepts

- **prepare_xy()** (15 connections) — `src/bazaro/models/baselines.py`
- **baselines.py** (14 connections) — `src/bazaro/models/baselines.py`
- **main()** (11 connections) — `scripts/train_baselines.py`
- **train_baselines.py** (10 connections) — `scripts/train_baselines.py`
- **make_logistic_pipeline()** (7 connections) — `src/bazaro/models/baselines.py`
- **_matrix()** (4 connections) — `tests/models/test_baselines.py`
- **test_dummy_pipeline_predicts_the_base_rate()** (4 connections) — `tests/models/test_baselines.py`
- **test_logistic_pipeline_handles_nan_and_categoricals_and_outputs_probabilities()** (4 connections) — `tests/models/test_baselines.py`
- **segment_metrics()** (3 connections) — `scripts/train_baselines.py`
- **write_markdown()** (3 connections) — `scripts/train_baselines.py`
- **make_dummy_pipeline()** (3 connections) — `src/bazaro/models/baselines.py`
- **test_prepare_xy_drops_keys_and_separates_categoricals()** (3 connections) — `tests/models/test_baselines.py`
- **log()** (2 connections) — `scripts/train_baselines.py`
- **_row()** (2 connections) — `scripts/train_baselines.py`
- **make_preprocessor()** (2 connections) — `src/bazaro/models/baselines.py`
- **Day 12 — baseline models for Target A on a chronological split (real data).…** (1 connections) — `scripts/train_baselines.py`
- **Baseline models for Target A (Day 12): a prior-rate dummy and a logistic…** (1 connections) — `src/bazaro/models/baselines.py`
- **Drop observation keys; return (X, numeric_cols, categorical_cols).** (1 connections) — `src/bazaro/models/baselines.py`

## Relationships

- [Model metrics, Target B training](Model_metrics,_Target_B_training.md) (11 shared connections)
- [LightGBM training script](LightGBM_training_script.md) (4 shared connections)
- [LightGBM model code](LightGBM_model_code.md) (4 shared connections)
- [Purged time split](Purged_time_split.md) (3 shared connections)
- [Rolling-origin check](Rolling-origin_check.md) (3 shared connections)
- [Evaluation curves and explanations](Evaluation_curves_and_explanations.md) (2 shared connections)
- [Premium definition sensitivity](Premium_definition_sensitivity.md) (2 shared connections)
- [Project README (introduction)](Project_README_introduction.md) (1 shared connections)
- [Point-in-time features](Point-in-time_features.md) (1 shared connections)
- [API manifest tests](API_manifest_tests.md) (1 shared connections)

## Source Files

- `scripts/train_baselines.py`
- `src/bazaro/models/baselines.py`
- `tests/models/test_baselines.py`

## Audit Trail

- EXTRACTED: 60 (98%)
- INFERRED: 1 (2%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*
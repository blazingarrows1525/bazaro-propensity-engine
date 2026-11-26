# Rolling-origin check

> 17 nodes · cohesion 0.19

## Key Concepts

- **rolling_origin_target_a.py** (15 connections) — `scripts/rolling_origin_target_a.py`
- **main()** (10 connections) — `scripts/rolling_origin_target_a.py`
- **rolling.py** (4 connections) — `src/bazaro/evaluation/rolling.py`
- **rolling_origin_folds()** (4 connections) — `src/bazaro/evaluation/rolling.py`
- **calibrated()** (3 connections) — `scripts/rolling_origin_target_a.py`
- **fit_lgbm_fixed()** (3 connections) — `scripts/rolling_origin_target_a.py`
- **fit_lr()** (3 connections) — `scripts/rolling_origin_target_a.py`
- **seg_metrics()** (3 connections) — `scripts/rolling_origin_target_a.py`
- **test_rolling_origin.py** (3 connections) — `tests/models/test_rolling_origin.py`
- **log()** (2 connections) — `scripts/rolling_origin_target_a.py`
- **plot()** (2 connections) — `scripts/rolling_origin_target_a.py`
- **write_md()** (2 connections) — `scripts/rolling_origin_target_a.py`
- **test_origins_must_increase()** (2 connections) — `tests/models/test_rolling_origin.py`
- **test_training_windows_close_before_each_origin()** (2 connections) — `tests/models/test_rolling_origin.py`
- **Target A rolling-origin check (real data): does the result hold across campaign…** (1 connections) — `scripts/rolling_origin_target_a.py`
- **Fit on all of X; calibrate with out-of-fold scores (grouped by campaign day)…** (1 connections) — `scripts/rolling_origin_target_a.py`
- **Rolling-origin (expanding window) folds on the observation cutoff day. At…** (1 connections) — `src/bazaro/evaluation/rolling.py`

## Relationships

- [Baseline models](Baseline_models.md) (3 shared connections)
- [LightGBM model code](LightGBM_model_code.md) (2 shared connections)
- [Model metrics, Target B training](Model_metrics,_Target_B_training.md) (2 shared connections)
- [Target A labels](Target_A_labels.md) (1 shared connections)
- [Project README (introduction)](Project_README_introduction.md) (1 shared connections)

## Source Files

- `scripts/rolling_origin_target_a.py`
- `src/bazaro/evaluation/rolling.py`
- `tests/models/test_rolling_origin.py`

## Audit Trail

- EXTRACTED: 35 (100%)
- INFERRED: 0 (0%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*
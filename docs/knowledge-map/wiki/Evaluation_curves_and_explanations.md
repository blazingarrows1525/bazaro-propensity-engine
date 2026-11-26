# Evaluation curves and explanations

> 15 nodes · cohesion 0.19

## Key Concepts

- **explain_model.py** (10 connections) — `scripts/explain_model.py`
- **main()** (9 connections) — `scripts/explain_model.py`
- **curves.py** (5 connections) — `src/bazaro/evaluation/curves.py`
- **decile_table()** (4 connections) — `src/bazaro/evaluation/curves.py`
- **reliability_table()** (4 connections) — `src/bazaro/evaluation/curves.py`
- **test_curves.py** (4 connections) — `tests/models/test_curves.py`
- **test_decile_table_has_ten_rows_cumulative_lift_and_top_row_matches_top_decile_lift()** (3 connections) — `tests/models/test_curves.py`
- **log()** (2 connections) — `scripts/explain_model.py`
- **write_markdown()** (2 connections) — `scripts/explain_model.py`
- **test_reliability_table_bins_predictions_and_reports_observed_rate()** (2 connections) — `tests/models/test_curves.py`
- **Day 14 — evaluation figures + SHAP explanations for the calibrated LightGBM…** (1 connections) — `scripts/explain_model.py`
- **Tables behind the evaluation figures: decile lift / capture and reliability…** (1 connections) — `src/bazaro/evaluation/curves.py`
- **Equal-width probability bins: mean predicted vs observed positive rate (same…** (1 connections) — `src/bazaro/evaluation/curves.py`
- **Rank by score (stable, descending), cut into `n_deciles` equal-count bins.…** (1 connections) — `src/bazaro/evaluation/curves.py`
- **Tests for the evaluation tables behind the Day 14 figures (decile lift,…** (1 connections) — `tests/models/test_curves.py`

## Relationships

- [Model metrics, Target B training](Model_metrics,_Target_B_training.md) (3 shared connections)
- [LightGBM model code](LightGBM_model_code.md) (2 shared connections)
- [Purged time split](Purged_time_split.md) (2 shared connections)
- [Baseline models](Baseline_models.md) (2 shared connections)
- [Project README (introduction)](Project_README_introduction.md) (1 shared connections)

## Source Files

- `scripts/explain_model.py`
- `src/bazaro/evaluation/curves.py`
- `tests/models/test_curves.py`

## Audit Trail

- EXTRACTED: 29 (97%)
- INFERRED: 1 (3%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*
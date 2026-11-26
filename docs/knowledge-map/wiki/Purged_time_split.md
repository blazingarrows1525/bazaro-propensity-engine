# Purged time split

> 17 nodes · cohesion 0.21

## Key Concepts

- **split.py** (16 connections) — `src/bazaro/evaluation/split.py`
- **time_split()** (12 connections) — `src/bazaro/evaluation/split.py`
- **test_purged_split.py** (9 connections) — `tests/models/test_purged_split.py`
- **purge_report()** (6 connections) — `src/bazaro/evaluation/split.py`
- **_frame()** (5 connections) — `tests/models/test_purged_split.py`
- **_purge_masks()** (4 connections) — `src/bazaro/evaluation/split.py`
- **test_purge_can_be_switched_off_for_comparison_only()** (3 connections) — `tests/models/test_purged_split.py`
- **test_purge_report_counts_every_row()** (3 connections) — `tests/models/test_purged_split.py`
- **test_rows_whose_window_is_still_open_are_purged()** (3 connections) — `tests/models/test_purged_split.py`
- **test_window_closing_exactly_at_the_next_fold_is_kept()** (3 connections) — `tests/models/test_purged_split.py`
- **_raw_folds()** (2 connections) — `src/bazaro/evaluation/split.py`
- **test_real_folds_are_mature()** (2 connections) — `tests/models/test_purged_split.py`
- **Chronological train / validation / test split on the observation cutoff day.…** (1 connections) — `src/bazaro/evaluation/split.py`
- **Chronological split. With `purge` (the default) rows whose outcome window is…** (1 connections) — `src/bazaro/evaluation/split.py`
- **Original, purged and retained rows per fold, with positives and outcome-window…** (1 connections) — `src/bazaro/evaluation/split.py`
- **Purged chronological split for Target A (P0-04). A Target A label covers…** (1 connections) — `tests/models/test_purged_split.py`
- **real()** (1 connections) — `tests/models/test_purged_split.py`

## Relationships

- [LightGBM training script](LightGBM_training_script.md) (4 shared connections)
- [Synthetic membership (Target B)](Synthetic_membership_Target_B.md) (3 shared connections)
- [Baseline models](Baseline_models.md) (3 shared connections)
- [Model metrics, Target B training](Model_metrics,_Target_B_training.md) (3 shared connections)
- [Evaluation curves and explanations](Evaluation_curves_and_explanations.md) (2 shared connections)
- [Premium definition sensitivity](Premium_definition_sensitivity.md) (2 shared connections)

## Source Files

- `src/bazaro/evaluation/split.py`
- `tests/models/test_purged_split.py`

## Audit Trail

- EXTRACTED: 45 (100%)
- INFERRED: 0 (0%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*
# Model metrics, Target B training

> 30 nodes · cohesion 0.11

## Key Concepts

- **test_baselines.py** (22 connections) — `tests/models/test_baselines.py`
- **train_target_b.py** (13 connections) — `scripts/train_target_b.py`
- **evaluate_scores()** (13 connections) — `src/bazaro/evaluation/metrics.py`
- **main()** (12 connections) — `scripts/train_target_b.py`
- **evaluation/metrics.py** (12 connections) — `src/bazaro/evaluation/metrics.py`
- **top_decile_lift()** (6 connections) — `src/bazaro/evaluation/metrics.py`
- **cluster_bootstrap()** (5 connections) — `scripts/train_target_b.py`
- **pr_auc()** (5 connections) — `src/bazaro/evaluation/metrics.py`
- **expected_calibration_error()** (4 connections) — `src/bazaro/evaluation/metrics.py`
- **write_md()** (3 connections) — `scripts/train_target_b.py`
- **test_time_split_is_chronological_and_disjoint()** (3 connections) — `tests/models/test_baselines.py`
- **_f()** (2 connections) — `scripts/train_target_b.py`
- **log()** (2 connections) — `scripts/train_target_b.py`
- **_frame()** (2 connections) — `tests/models/test_baselines.py`
- **test_ece_detects_overconfidence()** (2 connections) — `tests/models/test_baselines.py`
- **test_ece_zero_when_perfectly_calibrated_bins()** (2 connections) — `tests/models/test_baselines.py`
- **test_evaluate_scores_returns_all_brief_metrics_with_base_rate()** (2 connections) — `tests/models/test_baselines.py`
- **test_pr_auc_equals_sklearn_average_precision()** (2 connections) — `tests/models/test_baselines.py`
- **test_top_decile_lift_is_one_for_constant_scores_on_average()** (2 connections) — `tests/models/test_baselines.py`
- **test_top_decile_lift_is_top10pct_rate_over_base_rate()** (2 connections) — `tests/models/test_baselines.py`
- **Train and evaluate Target B (SYNTHETIC membership signup within 90 days).…** (1 connections) — `scripts/train_target_b.py`
- **Resample households (not rows): rows of one household move together.** (1 connections) — `scripts/train_target_b.py`
- **Evaluation metrics named in the brief (§6): PR-AUC, top-decile lift,…** (1 connections) — `src/bazaro/evaluation/metrics.py`
- **Tests for the time-based split, evaluation metrics and baseline pipelines. Tiny…** (1 connections) — `tests/models/test_baselines.py`
- **real_report()** (1 connections) — `tests/models/test_baselines.py`
- *... and 5 more nodes in this community*

## Relationships

- [Baseline models](Baseline_models.md) (11 shared connections)
- [LightGBM model code](LightGBM_model_code.md) (3 shared connections)
- [Purged time split](Purged_time_split.md) (3 shared connections)
- [Evaluation curves and explanations](Evaluation_curves_and_explanations.md) (3 shared connections)
- [LightGBM training script](LightGBM_training_script.md) (3 shared connections)
- [Model manifest](Model_manifest.md) (2 shared connections)
- [Synthetic membership (Target B)](Synthetic_membership_Target_B.md) (2 shared connections)
- [Premium definition sensitivity](Premium_definition_sensitivity.md) (2 shared connections)
- [Rolling-origin check](Rolling-origin_check.md) (2 shared connections)
- [Project README (introduction)](Project_README_introduction.md) (1 shared connections)

## Source Files

- `scripts/train_target_b.py`
- `src/bazaro/evaluation/metrics.py`
- `tests/models/test_baselines.py`

## Audit Trail

- EXTRACTED: 78 (99%)
- INFERRED: 1 (1%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*
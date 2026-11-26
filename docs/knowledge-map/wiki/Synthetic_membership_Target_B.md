# Synthetic membership (Target B)

> 76 nodes · cohesion 0.05

## Key Concepts

- **test_membership_generator.py** (28 connections) — `tests/synthetic/test_membership_generator.py`
- **main()** (15 connections) — `scripts/build_target_b.py`
- **membership.py** (15 connections) — `src/bazaro/synthetic/membership.py`
- **labels/target_b.py** (14 connections) — `src/bazaro/labels/target_b.py`
- **build_target_b.py** (13 connections) — `scripts/build_target_b.py`
- **Activity** (13 connections) — `src/bazaro/synthetic/membership.py`
- **eligible_mask()** (13 connections) — `src/bazaro/synthetic/membership.py`
- **simulate_programme()** (12 connections) — `src/bazaro/synthetic/membership.py`
- **validate_offers()** (10 connections) — `src/bazaro/labels/target_b.py`
- **build_target_b_labels()** (9 connections) — `src/bazaro/labels/target_b.py`
- **validate_target_b()** (8 connections) — `src/bazaro/labels/target_b.py`
- **scoring_days()** (7 connections) — `src/bazaro/labels/target_b.py`
- **join_logit()** (7 connections) — `src/bazaro/synthetic/membership.py`
- **build_activity()** (6 connections) — `src/bazaro/synthetic/membership.py`
- **leakage_audit()** (5 connections) — `scripts/build_target_b.py`
- **embargo_split()** (5 connections) — `src/bazaro/evaluation/split.py`
- **is_offer_day()** (5 connections) — `src/bazaro/synthetic/membership.py`
- **simulate_membership()** (5 connections) — `src/bazaro/synthetic/membership.py`
- **_tiny_activity()** (5 connections) — `tests/synthetic/test_membership_generator.py`
- **log()** (4 connections) — `scripts/build_target_b.py`
- **.window_sum()** (4 connections) — `src/bazaro/synthetic/membership.py`
- **test_embargo_split.py** (4 connections) — `tests/models/test_embargo_split.py`
- **test_ineligible_and_incomplete_rows_are_excluded()** (4 connections) — `tests/synthetic/test_membership_generator.py`
- **test_label_rules_on_boundaries()** (4 connections) — `tests/synthetic/test_membership_generator.py`
- **load()** (3 connections) — `scripts/build_target_b.py`
- *... and 51 more nodes in this community*

## Relationships

- [Purged time split](Purged_time_split.md) (3 shared connections)
- [Point-in-time features](Point-in-time_features.md) (3 shared connections)
- [Model metrics, Target B training](Model_metrics,_Target_B_training.md) (2 shared connections)
- [Data exposure audit](Data_exposure_audit.md) (1 shared connections)
- [Project README (introduction)](Project_README_introduction.md) (1 shared connections)
- [LightGBM training script](LightGBM_training_script.md) (1 shared connections)

## Source Files

- `scripts/build_target_b.py`
- `src/bazaro/evaluation/split.py`
- `src/bazaro/labels/target_b.py`
- `src/bazaro/synthetic/membership.py`
- `tests/models/test_embargo_split.py`
- `tests/synthetic/test_membership_generator.py`

## Audit Trail

- EXTRACTED: 153 (96%)
- INFERRED: 7 (4%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*
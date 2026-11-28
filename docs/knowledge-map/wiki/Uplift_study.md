# Uplift study

> 49 nodes · cohesion 0.07

## Key Concepts

- **test_uplift.py** (16 connections) — `tests/uplift/test_uplift.py`
- **main()** (11 connections) — `scripts/train_uplift.py`
- **train_uplift.py** (9 connections) — `scripts/train_uplift.py`
- **uplift/metrics.py** (8 connections) — `src/bazaro/uplift/metrics.py`
- **ClassTransformation** (7 connections) — `src/bazaro/uplift/models.py`
- **qini_auc()** (6 connections) — `src/bazaro/uplift/metrics.py`
- **uplift_at_k()** (6 connections) — `src/bazaro/uplift/metrics.py`
- **models.py** (6 connections) — `src/bazaro/uplift/models.py`
- **TwoModel** (6 connections) — `src/bazaro/uplift/models.py`
- **build_x5_features.py** (5 connections) — `scripts/build_x5_features.py`
- **features.py** (5 connections) — `src/bazaro/uplift/features.py`
- **aggregate_purchases()** (5 connections) — `src/bazaro/uplift/features.py`
- **qini_curve()** (5 connections) — `src/bazaro/uplift/metrics.py`
- **main()** (4 connections) — `scripts/build_x5_features.py`
- **bootstrap()** (4 connections) — `scripts/train_uplift.py`
- **evaluate()** (4 connections) — `scripts/train_uplift.py`
- **client_features()** (4 connections) — `src/bazaro/uplift/features.py`
- **_order()** (4 connections) — `src/bazaro/uplift/metrics.py`
- **uplift_by_decile()** (4 connections) — `src/bazaro/uplift/metrics.py`
- **_clf()** (4 connections) — `src/bazaro/uplift/models.py`
- **_simulated()** (4 connections) — `tests/uplift/test_uplift.py`
- **test_two_model_and_class_transformation_recover_the_uplift_direction()** (4 connections) — `tests/uplift/test_uplift.py`
- **_purchases()** (3 connections) — `tests/uplift/test_uplift.py`
- **test_recency_and_tenure_use_the_reference_date()** (3 connections) — `tests/uplift/test_uplift.py`
- **test_split_transaction_is_counted_once()** (3 connections) — `tests/uplift/test_uplift.py`
- *... and 24 more nodes in this community*

## Relationships

- [Project README (introduction)](Project_README_introduction.md) (2 shared connections)

## Source Files

- `scripts/build_x5_features.py`
- `scripts/train_uplift.py`
- `src/bazaro/uplift/features.py`
- `src/bazaro/uplift/metrics.py`
- `src/bazaro/uplift/models.py`
- `tests/uplift/test_uplift.py`

## Audit Trail

- EXTRACTED: 85 (94%)
- INFERRED: 5 (6%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*
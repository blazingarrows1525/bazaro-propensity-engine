# Canonical database

> 36 nodes · cohesion 0.07

## Key Concepts

- **canonical.py** (17 connections) — `src/bazaro/db/canonical.py`
- **validate_canonical()** (5 connections) — `src/bazaro/db/canonical.py`
- **test_canonical_coupons.py** (5 connections) — `tests/data/test_canonical_coupons.py`
- **build_bridge_coupon_product()** (4 connections) — `src/bazaro/db/canonical.py`
- **_check()** (4 connections) — `src/bazaro/db/canonical.py`
- **build_dim_coupon()** (3 connections) — `src/bazaro/db/canonical.py`
- **_ri()** (3 connections) — `src/bazaro/db/canonical.py`
- **build_dim_calendar()** (2 connections) — `src/bazaro/db/canonical.py`
- **build_dim_campaign()** (2 connections) — `src/bazaro/db/canonical.py`
- **build_dim_customer()** (2 connections) — `src/bazaro/db/canonical.py`
- **build_dim_product()** (2 connections) — `src/bazaro/db/canonical.py`
- **build_dim_store()** (2 connections) — `src/bazaro/db/canonical.py`
- **build_fact_campaign_exposure()** (2 connections) — `src/bazaro/db/canonical.py`
- **build_fact_coupon_redemption()** (2 connections) — `src/bazaro/db/canonical.py`
- **build_fact_transaction_line()** (2 connections) — `src/bazaro/db/canonical.py`
- **clean_promotion_chunk()** (2 connections) — `src/bazaro/db/canonical.py`
- **empty_fact_membership()** (2 connections) — `src/bazaro/db/canonical.py`
- **record()** (2 connections) — `src/bazaro/db/canonical.py`
- **test_bridge_drops_exact_duplicate_rows_only()** (2 connections) — `tests/data/test_canonical_coupons.py`
- **test_bridge_keeps_every_campaign_a_coupon_belongs_to()** (2 connections) — `tests/data/test_canonical_coupons.py`
- **test_dim_coupon_is_one_row_per_coupon_with_campaign_count()** (2 connections) — `tests/data/test_canonical_coupons.py`
- **Raw dunnhumby -> canonical tables (pure transforms) + validation. Design goals:…** (1 connections) — `src/bazaro/db/canonical.py`
- **Grain: basket_id x product line. Adds derived loyalty_price. Discount columns…** (1 connections) — `src/bazaro/db/canonical.py`
- **Grain: household x campaign — the Target A anchor.** (1 connections) — `src/bazaro/db/canonical.py`
- **Grain: coupon x product x campaign (which products each coupon covers, in each…** (1 connections) — `src/bazaro/db/canonical.py`
- *... and 11 more nodes in this community*

## Relationships

- No strong cross-community connections detected

## Source Files

- `src/bazaro/db/canonical.py`
- `tests/data/test_canonical_coupons.py`

## Audit Trail

- EXTRACTED: 42 (100%)
- INFERRED: 0 (0%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*
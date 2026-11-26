# Canonical database build

> 9 nodes · cohesion 0.33

## Key Concepts

- **build_canonical_db.py** (7 connections) — `scripts/build_canonical_db.py`
- **main()** (4 connections) — `scripts/build_canonical_db.py`
- **write_table()** (4 connections) — `scripts/build_canonical_db.py`
- **log()** (3 connections) — `scripts/build_canonical_db.py`
- **_write_markdown()** (2 connections) — `scripts/build_canonical_db.py`
- **db/__init__.py** (2 connections) — `src/bazaro/db/__init__.py`
- **Build the canonical Bazaro database from raw dunnhumby CSVs. Outputs (all…** (1 connections) — `scripts/build_canonical_db.py`
- **Write a DataFrame to both SQLite and parquet. Default row-wise insert (no…** (1 connections) — `scripts/build_canonical_db.py`
- **Canonical database build + cleaning for the Bazaro propensity engine.** (1 connections) — `src/bazaro/db/__init__.py`

## Relationships

- [Project README (introduction)](Project_README_introduction.md) (1 shared connections)

## Source Files

- `scripts/build_canonical_db.py`
- `src/bazaro/db/__init__.py`

## Audit Trail

- EXTRACTED: 13 (100%)
- INFERRED: 0 (0%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*
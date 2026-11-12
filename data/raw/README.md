# data/raw — immutable raw sources

**Never modify files in this directory.** Every transformation reads from `raw/` and writes
to `interim/` or `processed/`. Raw files are git-ignored (licence + size); provenance is
tracked in `docs/data_sourcing/DATASET_MANIFEST.csv`.

## uci_online_retail_ii/
- **Source:** UCI Machine Learning Repository, dataset 502 — Online Retail II.
- **Provider:** Daqing Chen. **DOI:** 10.24432/C5CG6D.
- **URL:** https://archive.ics.uci.edu/dataset/502 · download `https://archive.ics.uci.edu/static/public/502/online+retail+ii.zip`
- **Licence:** CC BY 4.0 (attribution required).
- **Acquired:** 2026-11-12. **zip sha256:** `572e36277c2390fbfde10664750731e0a86f55e33470d91919085f0408e67bfb`
- **xlsx sha256:** `bcbe73b35f5b7babf197fb0cb983a11f5d9ff929078d4aa53d171b1f2df2e980`
- **Contents:** `online_retail_II.xlsx` — 2 sheets (`Year 2009-2010`, `Year 2010-2011`), 1,067,371 rows total.
- **Role in project:** **fallback / pipeline bring-up base.** Supports transaction EDA only — it has **no category hierarchy, premium flag, coupons, or membership**, so it does **not** support Target A or Target B as supervised tasks. See `docs/data_sourcing/DATASET_SHORTLIST.md`.

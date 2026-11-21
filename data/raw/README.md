# data/raw — immutable raw sources

**Never modify files in this directory.** Every transformation reads from `raw/` and writes
to `interim/` or `processed/`. Raw files are git-ignored (licence + size); provenance is
tracked in `docs/data_sourcing/DATASET_MANIFEST.csv`.

## dunnhumby_complete_journey/ — PRIMARY dataset (Target A)
- **Source:** dunnhumby Source Files programme — "The Complete Journey" (© 2023). Official download.
- **Acquired:** 2026-11-12. **zip sha256:** `5e0a3d72fe8562fe0ab995f70fb58b74359e8ec4bbccd1521e2b137da0558f9a`.
- **Contents:** 8 CSVs + User Guide PDF. 2,500 households, 2.6M transaction lines, 582 stores, ~2 years (DAY 1–711).
- **Premium flag CONFIRMED:** `product.BRAND` = National/Private (13,816 private-label). 44 dept / 308 commodity / 2,383 sub-commodity hierarchy.
- **Role:** PRIMARY — supports Target A (premium trade-up after campaign exposure) + full canonical schema. **No membership table: Target B uses a clearly labelled synthetic layer on these households (D-14).**
- **Licence:** academic/classroom use (no explicit licence text on source page); **do not redistribute**; raw kept out of git.
- Full study: `docs/data_sourcing/DATA_STUDY_DUNNHUMBY.md`.

## uci_online_retail_ii/ — fallback / bring-up base
- **Source:** UCI Machine Learning Repository, dataset 502 — Online Retail II.
- **Provider:** Daqing Chen. **DOI:** 10.24432/C5CG6D.
- **URL:** https://archive.ics.uci.edu/dataset/502 · download `https://archive.ics.uci.edu/static/public/502/online+retail+ii.zip`
- **Licence:** CC BY 4.0 (attribution required).
- **Acquired:** 2026-11-12. **zip sha256:** `572e36277c2390fbfde10664750731e0a86f55e33470d91919085f0408e67bfb`
- **xlsx sha256:** `bcbe73b35f5b7babf197fb0cb983a11f5d9ff929078d4aa53d171b1f2df2e980`
- **Contents:** `online_retail_II.xlsx` — 2 sheets (`Year 2009-2010`, `Year 2010-2011`), 1,067,371 rows total.
- **Role in project:** **fallback / pipeline bring-up base.** Supports transaction EDA only — it has **no category hierarchy, premium flag, coupons, or membership**, so it does **not** support Target A or Target B as supervised tasks. See `docs/data_sourcing/DATASET_SHORTLIST.md`.

## x5_retailhero/ — uplift study (separate real dataset, stretch goal)
- **Source:** X5 RetailHero uplift competition data, as distributed by scikit-uplift's `fetch_x5`:
  `https://sklift.s3.eu-west-2.amazonaws.com/{uplift_train,clients,purchases}.csv.gz`
  (competition page: https://ods.ai/competitions/x5-retailhero-uplift-modeling).
- **Acquired:** 2026-11-21, with the owner's approval.
- **sha256:** uplift_train `0a218e864a1ec1dfe26e980a082b81d5f46d199c4a6ae32abbaa95265af1c2c7` ·
  clients `bfca1719b862735ae9816ed9bbba6924931c6a4dff761c481efe9addff458429` ·
  purchases `3d57519fa92b553fd1e947c120add475cc42e0c64c323a52cef5aebe8645c8e2`.
- **Contents:** 200,039 labelled clients (randomised SMS, 49.98% treated), 400,162 clients, 45,786,568 purchase lines before the campaign.
- **Role:** uplift only. Never joined to dunnhumby; not Bazaro data. Kept out of git.
- Study: `docs/uplift/UPLIFT_MODULE.md`.


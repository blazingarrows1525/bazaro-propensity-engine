# BLOCKER REGISTER

> Active P0/P1 blockers only. Resolved items moved to the bottom with resolution notes.

| ID | Blocker | Raised | Owner action needed | Workaround in use | Status |
|---|---|---|---|---|---|
| B-01 | **Kaggle CLI not installed** → cannot programmatically download Kaggle datasets (dunnhumby, Instacart, Favorita competition, many retail sets). | 2026-11-12 | If a Kaggle dataset is chosen: user installs `pip install kaggle`, creates an API token at kaggle.com/settings, accepts the dataset/competition rules. I will not handle the token. | Evaluate Kaggle candidates' *fit* via public pages; prefer open sources (e.g. UCI) for actual acquisition. | **Open** |

<!-- Resolved blockers below -->

| ID | Blocker | Resolution | Resolved |
|---|---|---|---|
| B-02 | Target B had no real membership data and synthetic was prohibited (D-13). | Mentor confirmed no real data will come and approved a clearly labelled synthetic layer (D-14). Target B built. | 2026-11-21 |
| B-03 | Canonical coupon bridge kept one campaign per (coupon, product) and dropped 7,238 coupon-campaign links; `dim_coupon` stored one campaign per coupon although 171 coupons are in 2 to 6 campaigns. | Bridge keyed on (coupon, product, campaign); `dim_coupon` now stores `n_campaigns`; 3 new canonical checks; canonical rebuilt; Target A features, baselines, LightGBM, SHAP, rolling-origin and premium sensitivity rerun. Metrics moved in the third decimal only. The fixed bridge reproduces the official labels exactly. | 2026-11-21 |

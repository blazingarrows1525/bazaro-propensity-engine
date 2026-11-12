# BLOCKER REGISTER

> Active P0/P1 blockers only. Resolved items moved to the bottom with resolution notes.

| ID | Blocker | Raised | Owner action needed | Workaround in use | Status |
|---|---|---|---|---|---|
| B-01 | **Kaggle CLI not installed** → cannot programmatically download Kaggle datasets (dunnhumby, Instacart, Favorita competition, many retail sets). | 2026-11-12 | If a Kaggle dataset is chosen: user installs `pip install kaggle`, creates an API token at kaggle.com/settings, accepts the dataset/competition rules. I will not handle the token. | Evaluate Kaggle candidates' *fit* via public pages; prefer open sources (e.g. UCI) for actual acquisition. | **Open** |
| B-02 | **Target B (membership signup) has NO real public dataset, and synthetic is prohibited (owner policy D-13).** Target B cannot be built until a real mentor membership dataset is provided. | 2026-11-12 | **Mentor must provide a real anonymised membership dataset** (signup date, eligibility, status) — see `MENTOR_DATASET_REQUEST.md`. Owner to send it. | None — Target B held; NOT simulated. Target A proceeds on real data. | **Open — BLOCKING Target B; mentor request mandatory** |

<!-- Resolved blockers below -->

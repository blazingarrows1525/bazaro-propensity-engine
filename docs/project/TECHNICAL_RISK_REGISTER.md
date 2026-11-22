# Technical risk register (2026-11-21)

This replaces the planning-era risks in `RISK_REGISTER.md` for technical matters; that file stays as
the history of the planning phase. Likelihood and impact: H, M or L.

| ID | Risk | L | I | Evidence | Mitigation | Backlog |
|---|---|:-:|:-:|---|---|---|
| T-01 | Unpurged Target A split: training and calibration labels not yet observable at the next fold's start | H (present) | M | 510 train and 202 valid rows [EXEC] | purged split; report the counts | P0-04 |
| T-02 | Window length is 31 days, described as 30 | H (present) | M | 581 positives depend on day C+30 [EXEC] | half-open `[C, C+30)` | P0-03 |
| T-03 | "Premium" label is a private-label proxy | H (present) | H | mentor #21; private label sits at the 31st price percentile | definitions A, B and C; approval needed | P0-01, P0-02 |
| T-04 | Synthetic generator implies real campaigns promoted membership | H (present) | H | user guide p.4–5; `membership.py` line 58 | synthetic offer process | P0-05 |
| T-05 | Test-fold reuse overstated as "scored once" | H (present) | M | model card line 58 | usage log; decisions only on validation and rolling origins | P0-06 |
| T-06 | Docker-first only partly met | H (present) | M | pipeline and tests run on the host | pipeline and test profile | P0-07 |
| T-07 | Pickled model bundles depend on exact library versions | M | M | `requirements-api.txt` pins | pin the pipeline image to the same versions; record them in the release checklist | P0-07, P1-09 |
| T-08 | One-wave dominance: 97.6% TypeA in test | H | M | split report | keep the disclosure; no TypeB/C claims | — |
| T-09 | Target A has no uncertainty intervals | H | L | no CI code for Target A | household-cluster bootstrap | P1-01 |
| T-10 | Household-level real rows committed (private repository) | M | M | two sample CSVs | aggregate or redact before any sharing | P1-10 |
| T-11 | No CI, so regressions are caught only by manual runs | M | M | empty `.github/workflows` | fixture-only CI | P1-08 |
| T-12 | Deck lives only as a private artifact, not in the repository | H | L | file search | export PPTX and PDF (owner action) | P1-05 |
| T-13 | Raw checksums recorded but never re-verified | M | L | no verify step | `verify_sources.py` in the pipeline | P1-07 |
| T-14 | Commits carry placeholder authors | H | L | `git log` shows "Your Name" and "Bazaro Project" | owner decision: set git identity for future commits; history rewrite optional | — |
| T-15 | A Target A rebuild invalidates deck and README numbers | H (after P0) | M | deck quotes v1.1 numbers | regenerate deck figures after P0 and keep the v1.1 archive | P0-06, P1-05 |

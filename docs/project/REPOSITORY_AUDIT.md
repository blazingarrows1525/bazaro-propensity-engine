# Repository audit — read-only (2026-11-21)

> Produced under Part 19 of the framework-mapped execution prompt. No code, data, model or report was
> changed. Every finding carries an evidence tag:
> **[EXEC]** verified by running code or commands in this checkout · **[CODE]** verified by reading the
> named file · **[SRC]** reported by the dataset's own documentation · **[MENTOR]** mentor instruction ·
> **[REC]** engineering recommendation · **[ASSUME]** assumption needing approval · **[UNKNOWN]** not verified.

## A. Executive status

**Maturity.** The pipeline runs end to end. A clean rebuild from raw data reproduced every committed
metric today [EXEC], all 136 tests pass [EXEC], and the API and dashboard run in Docker [EXEC]. The core
design is sound: point-in-time features, explicit provenance, and real and synthetic results kept apart.

**Already strong**
- The canonical layer passes 23 integrity checks, and the coupon bridge keeps every coupon-campaign link [EXEC].
- Point-in-time features are proven leakage-safe, by unit tests and by a real-data audit that changes every future row [EXEC].
- The Target B synthetic layer gives every household an explicit record. Nobody joins twice, every label has full follow-up, and 13 integrity checks each have a deliberate-failure test [EXEC].
- The rolling-origin check uses the strict maturity rule, cutoff + 31 ≤ origin [CODE: `scripts/rolling_origin_target_a.py`].
- Provenance reaches the API responses and dashboard panels [EXEC: smoke test, dashboard tests].

**Not yet defensible**
1. **The Target A main split is not purged.** 510 training rows (181 positives) and 202 validation rows (5 positives) still had open outcome windows at the next fold's first scoring day [EXEC].
2. **The Target A window is 31 days, not 30.** It is `[C, C+30]` inclusive. Code and spec agree with each other, but not with "within 30 days". 581 positives (1.87%) exist only because of a purchase on day C+30 [EXEC].
3. **The premium definition is still a proxy pair.** Private label is the official label. The price-tier sensitivity covers all brands, has no pack-size normalisation, and treats unpriced products as non-premium instead of unknown. "Premium private-label" is not implemented [CODE, EXEC].
4. **The Target B generator treats real coupon campaigns as a Bazaro Plus mailer.** The user guide describes product-coupon campaigns only [SRC p.4–5; CODE].
5. **Docker-first is met for the services but not for the pipeline or tests.** Both run on the host's Python [CODE: README, `scripts/run_pipeline.py`].
6. **Two documentation claims are inaccurate.** The model card says the Target A test fold was "scored exactly once", and the README claims "embargo gaps" for Target A [CODE].

**Three most important risks**
1. A reviewer finds the unpurged split, or the 31-day window, and doubts every Target A number.
2. A reviewer treats the private-label label as "premium", against the mentor's instruction.
3. A reviewer reads the Target B campaign-as-mailer term as a fabricated real-world link.

## B. Git and environment state [EXEC]

| Item | Value |
|---|---|
| Branch at start | `master`, clean, 0 commits ahead or behind `origin/master` |
| Remote | `https://github.com/blazingarrows1525/bazaro-propensity-engine` (private) |
| Latest commits | `e52e377` uplift · `4a5592b` Day 20–21 QA and deck · `af623a2` Day 19 docs |
| Audit branch | `feature/mentor-feedback-refinement`, created for this work; nothing committed |
| Local-only data (gitignored) | `data/raw/` (dunnhumby, UCI, X5), `data/processed/`, `data/synthetic/`, `artifacts/models/` — all present |
| Untracked | `.github/workflows/`, an empty folder |
| Docker | engine 29.9.2 running; `bazaro-api` and `bazaro-dashboard` containers healthy |
| Tests | `python -m pytest`: 136 collected, 136 passed |

## C. Component inventory

| Component | Status | Evidence |
|---|---|---|
| Canonical DB build and validation | IMPLEMENTED_AND_TESTED | `src/bazaro/db/canonical.py`; `tests/data/test_canonical_coupons.py`; `reports/data_quality/cleaning_report.json` shows 23/23 checks [EXEC] |
| Target A labels | IMPLEMENTED_AND_TESTED · CONFLICTING (window length) | `src/bazaro/labels/target_a.py` lines 68 and 83–88: `searchsorted(..., we, side="right")` makes the window inclusive [CODE]; `tests/data/test_target_a_labels.py` |
| Point-in-time features (Target A) | IMPLEMENTED_AND_TESTED | `src/bazaro/features/point_in_time.py`; `reports/features/leakage_audit.json` [EXEC] |
| Premium classification | PARTIALLY_IMPLEMENTED | `src/bazaro/features/premium_tier.py` line 42: `.fillna(False)` makes unpriced products non-premium; all-brand ranking; pack price only [CODE] |
| Target A split | IMPLEMENTED · DEFECT | `src/bazaro/evaluation/split.py`: `time_split` cuts on cutoff day only, with no purge [CODE, EXEC] |
| Rolling-origin check | IMPLEMENTED_AND_TESTED | `src/bazaro/evaluation/rolling.py`; `tests/models/test_rolling_origin.py` |
| Baselines, LightGBM, isotonic calibration | IMPLEMENTED_AND_TESTED · DEFECT (calibration fold includes immature rows) | `scripts/train_baselines.py`, `scripts/train_gbm.py`, `src/bazaro/models/` |
| Metrics | PARTIALLY_IMPLEMENTED | `src/bazaro/evaluation/metrics.py`: PR-AUC, lift, ECE (10 equal-width bins), ROC-AUC. No Brier, precision, recall, F1 or precision@N [CODE] |
| SHAP explanations | IMPLEMENTED_AND_TESTED | `scripts/explain_model.py` (rerun today). Feature-family importance missing |
| Target B generator | IMPLEMENTED_AND_TESTED · CONFLICTING (campaign-as-mailer) | `src/bazaro/synthetic/membership.py` lines 58 and 166; `docs/synthetic/TARGET_B_SYNTHETIC_ASSUMPTIONS.md` line 79 |
| Target B labels and validation | IMPLEMENTED_AND_TESTED | `src/bazaro/labels/target_b.py`: 13 checks with deliberate-failure tests in `tests/synthetic/` |
| Target B models | IMPLEMENTED_AND_TESTED | `scripts/train_target_b.py`: embargoed split, household-cluster bootstrap |
| Target B multi-seed sensitivity | MISSING | no script or report |
| X5 uplift (optional) | IMPLEMENTED_AND_TESTED | `src/bazaro/uplift/`, `tests/uplift/`, `docs/uplift/UPLIFT_MODULE.md` |
| API | IMPLEMENTED_AND_TESTED | `src/bazaro/api/`; `tests/api/`; `reports/qa/smoke_test.txt` |
| Dashboard | IMPLEMENTED_AND_TESTED · PARTIAL | five pages; no data-quality and provenance page and no scenario-economics calculator [CODE: `src/bazaro/dashboard/data.py`] |
| Docker services | IMPLEMENTED_AND_TESTED | `Dockerfile`, `Dockerfile.dashboard`, `docker-compose.yml` [EXEC today] |
| Pipeline and tests in Docker | MISSING | no pipeline or test image or compose profile |
| CI | MISSING | `.github/workflows/` is empty and untracked |
| Release checklist | MISSING | no `docs/releases/` |
| Source manifest and checksums | PARTIALLY_IMPLEMENTED | `docs/data_sourcing/DATASET_MANIFEST.csv` lacks X5. Checksums are recorded but never re-verified by the pipeline [CODE] |
| Excalidraw diagrams | PARTIALLY_IMPLEMENTED | 2 of the 7 required: architecture and evaluation timeline. The ER diagram is Mermaid |
| Exported deck in the repository | MISSING | the deck exists as a private claude.ai artifact; no `.pptx` or `.pdf` is in the repository [EXEC: file search] |
| DPDP note | IMPLEMENTED | `docs/governance/DPDP_GOVERNANCE_NOTE.md` |
| Documentation consistency | CONFLICTING_OR_STALE | see section E |

## D. Technical findings, answering the prompt's audit questions

### Data and schema
1. **PKs unique?** Yes, by 23 automated checks including the bridge composite key [EXEC].
2. **FKs validated?** Yes: transaction to product, customer and store; exposure to customer and campaign; bridge to product, campaign and coupon; redemption to coupon; promotion to product and store [CODE: `validate_canonical`].
3. **Bridge keeps all coupon-product-campaign links?** Yes since B-03: 119,384 rows, which is the raw 124,548 minus 5,164 exact duplicates [EXEC].
4. **Raw data immutable and checksummed?** It is immutable by convention, and checksums are recorded in `data/raw/README.md` and the manifest. Nothing re-verifies them automatically [CODE].
5. **Grains documented?** Yes: `docs/architecture/CANONICAL_SCHEMA.md` and `DATA_DICTIONARY.md` [CODE].
6. **Unknown product classes represented?** No. Unpriced products become `is_premium_tier = 0` [CODE].
7. **Quality report hiding invalid rows?** No. Positive `retail_disc` and zero-quantity rows are reported as observations and kept [CODE].

### Target A
8. **Label close to the business question?** As close as the source allows. The label is a real purchase in the category after campaign receipt [CODE].
9. **Exposure level.** Campaign-level. The guide says TypeA households got 16 coupons from a pool and which 16 is "not identifiable" [SRC p.5]. This is stated in the model card and data study [CODE].
10. **30-day boundaries consistent?** Internally yes, but the window is 31 day indices, `[C, C+30]` inclusive, against "within 30 days" [EXEC].
11–12. **One purchase labelling several exposures?** Possible, but small and unquantified in the docs. 0.4% of observations overlap the previous window for the same household and category, and 143 positives (0.5%) could be double-credited [EXEC].
13. **Premium definition defensible and point-in-time safe?** It is point-in-time safe: prices come from days 1–223, before the first cutoff at 224 [CODE]. It is not yet defensible as "premium private-label", because definition C is missing [CODE].
14. **Pack sizes comparable?** No. Pack price only. A simple parser reads number and unit for 60.4% of all products and 72.6% of private-label products [EXEC].
15. **Folds purged?** **No.** 510 training rows from cutoff 477 have outcomes running to day 507, past the first validation day of 504. 202 validation rows from cutoff 575 run to day 605, past the first test day of 587. Isotonic calibration was fitted on those validation rows [EXEC].
16. **Rolling origin uses matured labels only?** Yes, cutoff + 31 ≤ origin [CODE].
17–19. **Wave metrics, new versus habitual, TypeA dominance?** All reported. The test fold is 97.6% TypeA, and this is stated [EXEC, CODE].

### Target B
20–24. **Explicit records, single join, cancel after signup, no member re-entry, full follow-up?** All enforced and tested [EXEC].
25. **Features pre-scoring only?** Yes: unit test and real-data audit at 3 cutoffs [EXEC].
26. **Real campaign used as a membership promotion?** **Yes, without support.** `recent_campaign_exposure` (+0.60 log-odds) is described as "a mailer that promotes Bazaro Plus" [CODE]. The source campaigns are product-coupon campaigns [SRC].
27. **Synthetic results labelled?** Yes, in reports, the API, the dashboard and the deck [EXEC].
28. **Repeated household rows handled?** Yes, by a household-cluster bootstrap and a one-row-per-household view [CODE].
29–30. **Seed reproducible? Other seeds?** The primary seed reproduces exactly [EXEC]. No sensitivity across other seeds exists yet.

### Model and evaluation
31. **Identical splits for every model?** Yes [CODE].
32. **Calibration on permissible data?** Mostly: validation only, but it includes 202 rows whose labels mature after the test start [EXEC].
33. **Test fold untouched?** **No, and the docs overstate this.** The test fold was scored for v1, again after the B-03 retrain (v1.1), and by the premium sensitivity check, and the rolling-origin check evaluates on the test period. No model, threshold or definition was chosen from those test numbers [CODE: scripts], but "scored exactly once" (model card line 58) is no longer accurate.
34. **ECE binning documented?** Yes: 10 equal-width bins (`metrics.py`, model card) [CODE].
35. **Base rates and positives reported?** Yes [CODE].
36. **CIs suitable for repeated households?** Target B yes. Target A has no CIs at all.
37. **SHAP described as attribution?** Partly. The model card says "neither is causal", but no explicit "SHAP is attribution" line exists [CODE].
38. **Ablation needed?** Yes. Drivers are claimed from SHAP and gain only.

### Applications and delivery
39. **API uses training schema and order?** Yes: features come from `model.feature_name_`, unknown names are rejected and missing ones reported [CODE, EXEC].
40–41. **Provenance in the API and dashboard?** Yes [EXEC].
42. **Planner wording.** Partly safe. It says "Expected purchases" with a "+5,297 vs random" delta, which reads as incremental even though an info box warns otherwise [CODE: `src/bazaro/dashboard/app.py`].
43. **All local paths in Docker?** Services yes; pipeline and tests no [CODE].
44. **Docker excludes raw data and secrets?** Yes. The image contents were listed: code plus aggregate reports only [EXEC].
45. **Artifacts reproducible?** Yes: the clean rebuild reproduced all metrics [EXEC].
46. **Exported deck in the repository?** **No** [EXEC].

## E. Stale or conflicting documentation

| File | Problem | Evidence |
|---|---|---|
| `README.md` line 119 | says 126 tests; actual is 136 | [EXEC] |
| `README.md` line 127 | claims "embargo gaps"; true for Target B only | [CODE] |
| `docs/model_card/MODEL_CARD_TARGET_A.md` line 58 | "test fold was scored exactly once"; inaccurate since v1.1 | [CODE] |
| `docs/data_sourcing/DATASET_FEASIBILITY_VERDICT.md` lines 49–51 | still "NO synthetic, mentor data mandatory and blocking"; superseded by D-14 without a note | [CODE] |
| `docs/project/OWNER_BRIEFING.md` line 40 | "no synthetic" rule; superseded | [CODE] |
| `docs/project/RISK_REGISTER.md` | planning-era risks; not updated since mentor guidance | [CODE] |
| `docs/features/TARGET_A_LABEL_SPEC.md` line 35 | `[exposure_day, exposure_day + 30]` inclusive, while the title says "≤30 days" | [CODE] |
| `docs/synthetic/TARGET_B_SYNTHETIC_ASSUMPTIONS.md` line 79 | campaign-as-mailer interpretation | [CODE, SRC] |

## F. Privacy observations
- The committed `reports/features/target_a_features_sample.csv` and `reports/synthetic/target_b_membership_sample_SYNTHETIC.csv` contain household-level rows keyed by real dunnhumby household IDs [CODE]. The repository is private, so this is acceptable for now, but the prompt's §10 prefers aggregates. [REC] Replace them with aggregates or drop them before any wider sharing.
- The dashboard's scoring page shows real sample households locally. Screenshots in the deck show aggregates only [EXEC].

## G. Schedule assumption
The repository records a 21-day plan, which `PROJECT_PROGRESS.md` marks complete. No final review date is recorded anywhere. [ASSUME] The backlog in `IMPLEMENTATION_BACKLOG.md` is sequenced by dependency with effort estimates; the owner should supply the review date so that it can be dated.

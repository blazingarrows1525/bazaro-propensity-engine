# Implementation backlog (2026-11-21)

Derived from `REPOSITORY_AUDIT.md`. Effort is in focused hours. The order is by dependency. No due
dates are set, because the final review date is not recorded anywhere [ASSUME]: the owner should
supply it. All work happens on `feature/mentor-feedback-refinement`, and nothing is committed or
pushed without the owner's authorisation.

## Ranked: the 10 highest-value improvements

| Rank | ID | Improvement | Why it ranks here |
|--:|---|---|---|
| 1 | P0-04 | Purged chronological split for Target A | A methodological defect in the headline numbers |
| 2 | P0-03 | Target A window: half-open `[C, C+30)` | "30 days" must mean 30 days; it touches every label |
| 3 | P0-01 / P0-02 | Premium definitions A, B and C with pack-size normalisation and UNKNOWN | Explicit mentor instruction (#21) |
| 4 | P0-05 | Replace the campaign-as-mailer driver in the Target B generator | An unsupported real-world claim |
| 5 | P0-06 | Accurate test-fold disclosure plus stale-doc fixes | Two inaccurate claims in the README and model card |
| 6 | P0-07 | Docker profiles for the pipeline and tests | Mentor instruction #29 |
| 7 | P1-01 | Brier, precision, recall, F1, precision@N, and bootstrap CIs for Target A | Required metrics missing |
| 8 | P1-02 | Feature-family ablation and SHAP family importance | Claimed drivers need evidence |
| 9 | P1-03 | Target B multi-seed and scenario sensitivity | Shows simulator stability |
| 10 | P1-05 / P1-06 | Exported deck in the repository; the 5 missing Excalidraw diagrams | Required deliverables |

## P0 — methodological correctness

```text
ID: P0-03
Priority: P0
Framework: TRACE
Problem: The Target A window is [C, C+30] inclusive, 31 day indices, while specs and slides say "within 30 days".
Business/technical requirement: Brief: purchase within 30 days of exposure. Prompt §5.2: one consistent convention.
Current evidence: target_a.py lines 68 and 83-88 (searchsorted side="right" on window_end); spec line 35; 581 of 31,129 positives (1.87%) depend on day C+30 only [EXEC].
Proposed change: Half-open [C, C+30). Keep window_end = C+30 as exclusive and use side="left". Censoring becomes window_end - 1 <= max_day. Update the spec, tests and model card.
Files to inspect/change: src/bazaro/labels/target_a.py; tests/data/test_target_a_labels.py; docs/features/TARGET_A_LABEL_SPEC.md; scripts/rolling_origin_target_a.py (horizon becomes 30).
Dependencies: none. Do it first, because every later rebuild depends on it.
Acceptance criteria: the five boundary tests below pass; the spec, code, window_end and censoring all describe [C, C+30); rebuilt labels have 30,548 positives (the half-open count measured in the audit).
Tests/commands: python -m pytest tests/data/test_target_a_labels.py; then python -I scripts/run_pipeline.py --from 2 (or its Docker equivalent after P0-07).
Expected artefacts: rebuilt labels, features, models and reports; an archived copy of the v1.1 reports for comparison.
Risk/rollback: all Target A metrics move slightly. The previous version stays in git history and under reports/archive/.
Effort estimate: 2 h, plus 10 min rebuild.
Status: done 2026-11-22 (D-20); tests in tests/data/test_target_a_labels.py
```

```text
ID: P0-04
Priority: P0
Framework: TRACE + CREATE
Problem: time_split cuts on cutoff day only. 510 train rows (cutoff 477, outcomes to day 507) and 202 valid rows (cutoff 575, outcomes to day 605) were immature at the next fold's start. Calibration used those valid rows.
Business/technical requirement: mentor #24; prompt §5.4.
Current evidence: audit counts [EXEC]; split.py; rolling-origin already uses cutoff + 31 <= origin.
Proposed change: purged_time_split(df, train_end, valid_start, test_start, horizon) that keeps a training row only if its outcome window closes before valid_start, and a valid row only if it closes before test_start. Purged rows are reported, not silently dropped. Reuse embargo logic like Target B's.
Files to inspect/change: src/bazaro/evaluation/split.py; scripts/train_baselines.py; scripts/train_gbm.py; scripts/explain_model.py; scripts/premium_tier_sensitivity.py; tests/models/.
Dependencies: P0-03 (the horizon must match the window convention).
Acceptance criteria: a test asserting max(train outcome end) < min(valid cutoff) and max(valid outcome end) < min(test cutoff); split report lists original, purged and retained counts, positives, base rates, campaigns and outcome-end ranges per fold; test-fold metrics are reported beside v1.1 with the protocol change stated.
Tests/commands: python -m pytest tests/models; rerun steps 4-8.
Expected artefacts: updated split report and model card section 5.
Risk/rollback: about 0.2% of rows are purged, so small metric changes are expected; no fallback to the old rule.
Effort estimate: 3 h.
Status: done 2026-11-22 (D-22); tests in tests/models/test_purged_split.py
```

```text
ID: P0-01
Priority: P0
Framework: RHODES
Problem: Only definition A (private label) and an all-brand price tier exist. There is no premium private-label, no pack-size normalisation, and unpriced products are treated as non-premium.
Business/technical requirement: mentor #21; prompt §4.
Current evidence: premium_tier.py line 42 (.fillna(False)); a simple parser reads 60.4% of products (72.6% of private label); 618 sub-commodities have at least 5 private-label products [EXEC].
Proposed change: a size parser to oz-equivalent mass, fl-oz volume and count, with explicit UNKNOWN; unit price where comparable, falling back to pack price within the sub-commodity and recording the method used. Fields: is_private_label, is_premium_price_tier_all_brands, is_premium_private_label, premium_classification_status (CLASSIFIED / UNKNOWN_PRICE / UNKNOWN_SIZE / GROUP_TOO_SMALL), premium_definition_version, price_reference_period_end, price_comparability_method.
Files to inspect/change: src/bazaro/features/premium_tier.py; new tests/features/test_size_parser.py; docs/features/FEATURE_DICTIONARY.md.
Dependencies: none. It can run in parallel with P0-03 and P0-04.
Acceptance criteria: parser tests for "16 OZ", ".5 OZ", "1/2 GAL", "1 GA", "12 CT", "CTN" (UNKNOWN); a test that modifying sales after day 223 leaves every flag unchanged; a coverage report by department.
Effort estimate: 5 h.
Status: done 2026-11-22 (D-23); official definition awaits owner/mentor approval
```

```text
ID: P0-02
Priority: P0
Framework: RHODES + CLEAR
Problem: The operational premium definition must be chosen for business validity, not metrics.
Current evidence: the sensitivity report shows private label at the 31st price percentile.
Proposed change: a comparison report for A, B and C at top 20, 25, 33 and 40%: coverage, unknown share, overlap, label rows, base rate and new-versus-habitual coverage. Models are evaluated on validation and rolling origins only, never on the test fold.
Dependencies: P0-01, P0-03, P0-04.
Acceptance criteria: one recommended definition with a written rationale. **Owner or mentor approval is needed before the official label changes.** That is the one blocking decision in this backlog.
Effort estimate: 4 h.
Status: done 2026-11-22; validation fold only, reports/evaluation/premium_tier_sensitivity.md
```

```text
ID: P0-05
Priority: P0
Framework: FOCUS
Problem: The generator adds +0.60 log-odds for a real dunnhumby campaign start in the last 21 days, described as a "mailer that promotes Bazaro Plus". The user guide (p.4-5) describes product-coupon campaigns only.
Proposed change (recommended): replace it with an explicit synthetic membership-offer process. Offers are sent on a fixed simulated cadence to a random share of eligible non-members, stored as their own event table (is_synthetic = 1), and reported in the lifecycle dictionary. Alternative: drop the term and keep real coupon-campaign receipt only as a disclosed behavioural engagement measure.
Files to inspect/change: src/bazaro/synthetic/membership.py; src/bazaro/labels/target_b.py (validation of offer events); docs/synthetic/TARGET_B_SYNTHETIC_ASSUMPTIONS.md; tests/synthetic/.
Dependencies: none.
Acceptance criteria: no real campaign variable is described as membership marketing anywhere; offer events pass integrity tests (real customer, inside the programme, only to eligible non-members); a fixed-seed rerun reproduces; the 13 existing checks still pass; Target B reports are regenerated.
Effort estimate: 4 h.
Status: done 2026-11-22 (D-21); 20/20 integrity checks
```

```text
ID: P0-06
Priority: P0
Problem: The model card says the test fold was "scored exactly once", and the README claims embargo gaps for Target A. Three planning docs still say "no synthetic".
Proposed change: a factual test-fold usage log (v1, v1.1, premium sensitivity, rolling origin 587; no decision taken on test numbers) in the model card; correct the README; add "superseded by D-14" notes to DATASET_FEASIBILITY_VERDICT.md and OWNER_BRIEFING.md; refresh RISK_REGISTER.md; fix the test count.
Dependencies: after P0-03 and P0-04 so the text reflects the final protocol.
Acceptance criteria: a grep for "scored exactly once", "126 tests" and unflagged "NO synthetic" returns nothing.
Effort estimate: 1.5 h.
Status: done 2026-11-22; deck slides still to refresh
```

```text
ID: P0-07
Priority: P0
Problem: The API and dashboard run in Docker, but the pipeline and tests run on host Python.
Proposed change: Dockerfile.pipeline using the full requirements.txt pinned to the trained versions; compose services `pipeline` and `tests` under a `tools` profile, mounting ./data (raw read-only), ./artifacts and ./reports. README commands: docker compose --profile tools run --rm pipeline, docker compose --profile tools run --rm tests, docker compose up -d api dashboard.
Acceptance criteria: on this machine, the pipeline and the full test suite run inside the container with the same results as on the host; raw data is mounted, not copied; the image contains no data.
Effort estimate: 3 h, plus a 10 min pipeline run.
Status: done 2026-11-22 (D-24); pipeline rebuilt in Docker
```

## P1 — high-value quality

| ID | Item | Acceptance | Effort |
|---|---|---|--:|
| P1-01 | Brier, precision, recall and F1 at a stated threshold, precision@N and recall@N, and household-cluster bootstrap CIs for Target A | metrics module tests; CIs in the model card | 3 h |
| P1-02 | Feature-family ablation (drop each of cust, cc, comm, hist, camp, demo), SHAP family importance, and a "SHAP is attribution, not causation" note | ablation table from validation and rolling origins | 3 h |
| P1-03 | Target B sensitivity across 5 seeds and 2 parameter scenarios, never pooled | variation table for signups, base rate and metrics | 2 h |
| P1-04 | Dashboard: a data-quality and provenance page; a scenario-economics calculator using editable owner inputs only; planner delta renamed "vs random selection (not incremental)" | dashboard tests extended | 3 h |
| P1-05 | Export the deck as PPTX and PDF into `docs/presentations/` | files present; **owner action**: Share › Export on the artifact | 0.5 h |
| P1-06 | Excalidraw diagrams: ER model, ingestion and quality flow, Target A label timeline, Target B lifecycle, API and dashboard flow, using the existing generator pattern | `.excalidraw` and PNG for each | 4 h |
| P1-07 | Mark superseded decisions; add X5 to the manifest; a script that re-verifies raw checksums | `scripts/verify_sources.py` passes | 1.5 h |
| P1-08 | CI: GitHub Actions running fixture-only tests (no licensed data) and Docker build checks | workflow green on the private repo | 2 h |
| P1-09 | `docs/releases/RELEASE_CHECKLIST.md` with versions, checksums, split dates and verification | file complete | 1 h |
| P1-10 | Replace the committed household-level samples with aggregates or redacted examples | no real household rows in git | 1 h |
| P1-11 | Error analysis: false positives and negatives by segment, activity and category | report section | 2 h |

## P2 — optional
More boosting algorithms; wider hyperparameter search; uplift extensions; a feature store; cloud
deployment; authentication; scheduled retraining. None should displace P0 or P1.

## First P0 task: P0-03, precise acceptance tests

Fixture: one household, one commodity, a private-label product, and a campaign with exposure day 100
(window `[100, 130)`), `max_day` 200.

| Test | Purchase day(s) | Expected `label` |
|---|---|--:|
| purchase on the exposure day | 100 | 1 |
| purchase on day +29 | 129 | 1 |
| purchase on day +30 | 130 | 0 |
| purchase the day before exposure | 99 | 0, with `prior_premium_in_commodity` = 1 |
| incomplete follow-up | 110, with `max_day` = 128 | row excluded (last window day 129 is unobserved) |
| complete at the edge | 110, with `max_day` = 129 | row kept, label 1 |
| `window_end` | — | `window_end - window_start == 30`, documented as exclusive |

On real data, after the rebuild: 30,548 positives (measured in the audit), 0 censored rows, and the
leakage audit still invariant.

# Mentor feedback traceability (2026-11-21, read-only audit)

Every instruction from the mentor's written response appears once. Status values: **implemented**,
**already satisfied**, **partially satisfied**, **blocked**, **not applicable**. Backlog IDs refer to
`IMPLEMENTATION_BACKLOG.md`.

| # | Mentor instruction | Repository component | Current state | Required change | Evidence / test | Status |
|--:|---|---|---|---|---|---|
| 1 | Proceed with dunnhumby for Target A | canonical layer, Target A pipeline | built on dunnhumby | — | `reports/data_quality/cleaning_report.md` | already satisfied |
| 2 | Proceed with clearly labelled synthetic membership for Target B | `src/bazaro/synthetic/`, D-14 | built and labelled | — | `docs/synthetic/TARGET_B_SYNTHETIC_ASSUMPTIONS.md` | implemented |
| 3 | Real membership data will not be provided | decision log D-14 | recorded | update stale docs that still say "mentor data mandatory" | `DATASET_FEASIBILITY_VERDICT.md` lines 49–51 are stale | implemented (superseded note added 2026-11-22) |
| 4 | Missing records are not non-joiners | `_signup_by_household` raises on a missing record | enforced | — | `tests/synthetic/` `every_household_has_a_record` | implemented |
| 5 | Use real household IDs and history as the foundation | generator on `dim_customer` IDs | enforced | — | `membership_customers_exist` check | implemented |
| 6 | Add synthetic eligibility, status, signup and cancellation | membership table | present | document the full lifecycle fields (eligibility status over time, membership end) | data dictionary in the assumptions doc | implemented (P0-05, 2026-11-22) |
| 7 | Regular scoring dates; only eligible non-members | every 28 days from day 120 | enforced | — | `population_is_eligible`, `no_current_members_in_population` | implemented |
| 8 | Positive = signup in the next 90 days | `[s, s+90)` | enforced | — | `test_label_rules_on_boundaries` | implemented |
| 9 | Only rows with a full 90-day follow-up | `scoring_days()`, `complete_follow_up` check | enforced | — | `test_scoring_days_have_complete_follow_up` | implemented |
| 10 | No repeat joining | one record per household; rows stop after joining | enforced | — | `one_record_per_household`, `test_household_has_no_rows_after_joining` | implemented |
| 11 | Believable signup: few pre-scoring measures, time variation, randomness | generator | present, but uses real coupon campaigns as a membership mailer | replace with an explicit synthetic offer process or remove the term | `membership.py` lines 58 and 166; user guide p.4–5 | implemented (P0-05, 2026-11-22) |
| 12 | Do not duplicate households to inflate scores | one row per household per date | enforced | — | `no_duplicate_rows` check | implemented |
| 13 | Fixed seed; commit generator, assumptions, dictionary, tests | committed | done | — | rerun is byte-identical [EXEC] | implemented |
| 14 | Provenance visible everywhere | reports, API, dashboard, deck | done | — | smoke test, `test_target_b_page_is_labelled_synthetic` | implemented |
| 15 | Separate Target A and B tables and panels | reports, dashboard, deck | done | — | dashboard pages | implemented |
| 16 | Target B metrics show pipeline learning only | model card, banners | stated | — | `MODEL_CARD_TARGET_B.md` | implemented |
| 17 | Test for impossible dates, broken links, overlaps, members in population, incomplete follow-up, future information | 13 checks + leakage audit | done | — | `tests/synthetic/` (deliberate-failure tests) | implemented |
| 18 | Use a chronological split and compare Target B with a simple baseline | embargoed split; spend rule, logistic, LightGBM | done | — | `reports/evaluation/target_b_report.md` | implemented |
| 19 | Explain all assumptions behind Target B results | assumptions doc | present | revise for the campaign-driver change | assumptions doc §3 | implemented (P0-05, 2026-11-22) |
| 20 | US grocer is fine | — | — | — | — | already satisfied |
| 21 | Private label is not premium: find a workaround | `premium_tier.py`, sensitivity report | all-brand price tier only, pack price, unknown treated as 0 | add premium private-label (definition C), pack-size normalisation, UNKNOWN class, and owner/mentor choice | `premium_tier.py` line 42; parser coverage 60.4% [EXEC] | implemented (P0-01, P0-02); official definition awaits approval (D-23) |
| 22 | Uplift is a stretch goal only | X5 study | done, kept separate | — | `docs/uplift/UPLIFT_MODULE.md` | implemented |
| 23 | Keep the final out-of-time test; add rolling origin at 2–3 earlier cutoffs | `rolling_origin_target_a.py` | done (origins 412, 504, 587) | — | `reports/evaluation/rolling_origin_target_a.md` | implemented |
| 24 | Each training label's 30-day window must finish before the next scoring period | rolling origin: yes; main split: **no** | 510 train and 202 valid rows immature | purged split (P0-04) | [EXEC] counts in the audit | implemented (P0-04, 2026-11-22) |
| 25 | Report by campaign wave and new versus habitual buyers | rolling-origin report, dashboard planner | done | — | rolling report segment table | implemented |
| 26 | State that a ~98% TypeA test gives little evidence on other types | model card, deck, dashboard | stated | — | model card §2 | implemented |
| 27 | Compare LightGBM with logistic; calibration and lift across periods | rolling report and figure 06 | done | add CIs for Target A (P1) | `06_rolling_origin.png` | implemented |
| 28 | DPDP note: no template, keep it proportionate | `DPDP_GOVERNANCE_NOTE.md` | done | — | — | implemented |
| 29 | Run on localhost, always in Docker; commit the Dockerfile | services in Docker | pipeline and tests still run on host Python | Docker pipeline/test profile (P0-07) | `docker-compose.yml` has 2 services | implemented (P0-07, 2026-11-22) |
| 30 | Light, restrained deck; diagrams in Excalidraw | 12-slide deck (artifact), 2 Excalidraw diagrams | deck not exported into the repository; 5 of 7 diagrams missing | export the deck (owner action); add diagrams (P1-05, P1-06) | file search [EXEC] | partially satisfied |

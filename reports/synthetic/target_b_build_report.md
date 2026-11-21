# Target B build report (SYNTHETIC membership)

> **SYNTHETIC membership and SYNTHETIC Target B labels, generated on REAL dunnhumby households and transactions. Results show whether the pipeline learns the simulated process; they are not evidence about real membership signups.**

| Layer | Provenance |
|---|---|
| transactions | real (dunnhumby) |
| campaign exposures | real (dunnhumby) |
| household ids | real (dunnhumby) |
| membership events | SYNTHETIC |
| target b labels | SYNTHETIC |
| features | real behaviour, as-of scoring day |

Generator v1.0.0, seed 20261121. Assumptions: `docs/synthetic/TARGET_B_SYNTHETIC_ASSUMPTIONS.md`.

## Synthetic membership

| Status at day 711 | Households |
|---|--:|
| never_joined | 1,398 |
| active | 703 |
| cancelled | 393 |
| never_eligible | 6 |

Joined share: 43.8%.

| Programme period | Signups |
|---|--:|
| days 120-209 | 327 |
| days 210-299 | 198 |
| days 300-389 | 136 |
| days 390-479 | 184 |
| days 480-569 | 104 |
| days 570-659 | 97 |
| days 660-711 | 50 |

### Does behaviour drive signup? (join rate by quartile)

| Quartile | by spend | by baskets |
|---|--:|--:|
| Q1 (low) | 19.5% | 19.2% |
| Q2 | 33.1% | 33.9% |
| Q3 | 51.7% | 48.5% |
| Q4 (high) | 71.0% | 73.8% |

## Labels (signup within 90 days of the scoring day)

| Scoring day | Eligible non-members | Positives | Rate |
|--:|--:|--:|--:|
| 120 | 2,075 | 307 | 14.8% |
| 148 | 2,096 | 263 | 12.6% |
| 176 | 2,000 | 228 | 11.4% |
| 204 | 1,861 | 197 | 10.6% |
| 232 | 1,772 | 160 | 9.0% |
| 260 | 1,722 | 133 | 7.7% |
| 288 | 1,679 | 127 | 7.6% |
| 316 | 1,609 | 130 | 8.1% |
| 344 | 1,587 | 190 | 12.0% |
| 372 | 1,537 | 186 | 12.1% |
| 400 | 1,499 | 176 | 11.7% |
| 428 | 1,436 | 132 | 9.2% |
| 456 | 1,394 | 100 | 7.2% |
| 484 | 1,388 | 100 | 7.2% |
| 512 | 1,366 | 103 | 7.5% |
| 540 | 1,314 | 95 | 7.2% |
| 568 | 1,283 | 91 | 7.1% |
| 596 | 1,254 | 89 | 7.1% |

## Chronological split with embargo gaps

| Fold | Scoring days | Rows | Positives | Base rate | Households | Positive households |
|---|---|--:|--:|--:|--:|--:|
| train | 120, 148, 176, 204, 232, 260, 288, 316 | 14,814 | 1,545 | 10.4% | 2,430 | 684 |
| valid | 428, 456 | 2,830 | 232 | 8.2% | 1,503 | 164 |
| test | 568, 596 | 2,537 | 180 | 7.1% | 1,337 | 119 |

Rows dropped in the embargo gaps: 8,691.

## Integrity checks

| Check | Passed | Violations |
|---|---|--:|
| membership_customers_exist | yes | 0 |
| every_household_has_a_record | yes | 0 |
| one_record_per_household | yes | 0 |
| signup_inside_program | yes | 0 |
| cancel_after_signup | yes | 0 |
| status_consistent_with_dates | yes | 0 |
| label_customers_exist | yes | 0 |
| no_duplicate_rows | yes | 0 |
| complete_follow_up | yes | 0 |
| scoring_after_launch | yes | 0 |
| no_current_members_in_population | yes | 0 |
| label_matches_signup | yes | 0 |
| population_is_eligible | yes | 0 |

## Leakage audit (real data, every row at or after the cutoff changed or duplicated)

| Cutoff | Rows | Features unchanged |
|--:|--:|---|
| 148 | 2,096 | yes |
| 344 | 1,587 | yes |
| 568 | 1,283 | yes |

Features: 37 (real behaviour, as-of the scoring day).

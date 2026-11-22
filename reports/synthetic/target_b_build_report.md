# Target B build report (SYNTHETIC membership)

> **SYNTHETIC membership and SYNTHETIC Target B labels, generated on REAL dunnhumby households and transactions. Results show whether the pipeline learns the simulated process; they are not evidence about real membership signups.**

| Layer | Provenance |
|---|---|
| transactions | real (dunnhumby) |
| household ids | real (dunnhumby) |
| campaign exposures | real (dunnhumby); features only, not used by the generator |
| membership offers | SYNTHETIC |
| membership events | SYNTHETIC |
| target b labels | SYNTHETIC |
| features | real behaviour, as-of scoring day |

Generator v2.0.0, seed 20261121. Assumptions: `docs/synthetic/TARGET_B_SYNTHETIC_ASSUMPTIONS.md`.

## Synthetic membership

| Status at day 711 | Households |
|---|--:|
| never_joined | 1,365 |
| active | 721 |
| cancelled | 408 |
| never_eligible | 6 |

Joined share: 45.2%.

| Programme period | Signups |
|---|--:|
| days 120-209 | 349 |
| days 210-299 | 208 |
| days 300-389 | 139 |
| days 390-479 | 190 |
| days 480-569 | 95 |
| days 570-659 | 95 |
| days 660-711 | 53 |

### Does behaviour drive signup? (join rate by quartile)

| Quartile | by spend | by baskets |
|---|--:|--:|
| Q1 (low) | 21.3% | 20.3% |
| Q2 | 35.7% | 37.0% |
| Q3 | 53.0% | 50.2% |
| Q4 (high) | 70.7% | 73.1% |

## Labels (signup within 90 days of the scoring day)

| Scoring day | Eligible non-members | Positives | Rate |
|--:|--:|--:|--:|
| 120 | 2,075 | 327 | 15.8% |
| 148 | 2,090 | 282 | 13.5% |
| 176 | 1,981 | 236 | 11.9% |
| 204 | 1,841 | 206 | 11.2% |
| 232 | 1,748 | 169 | 9.7% |
| 260 | 1,700 | 139 | 8.2% |
| 288 | 1,649 | 128 | 7.8% |
| 316 | 1,577 | 129 | 8.2% |
| 344 | 1,556 | 179 | 11.5% |
| 372 | 1,506 | 189 | 12.6% |
| 400 | 1,468 | 183 | 12.5% |
| 428 | 1,405 | 130 | 9.2% |
| 456 | 1,363 | 99 | 7.3% |
| 484 | 1,351 | 94 | 7.0% |
| 512 | 1,332 | 96 | 7.2% |
| 540 | 1,284 | 89 | 6.9% |
| 568 | 1,255 | 88 | 7.0% |
| 596 | 1,228 | 88 | 7.2% |

## Chronological split with embargo gaps

| Fold | Scoring days | Rows | Positives | Base rate | Households | Positive households |
|---|---|--:|--:|--:|--:|--:|
| train | 120, 148, 176, 204, 232, 260, 288, 316 | 14,661 | 1,616 | 11.0% | 2,430 | 717 |
| valid | 428, 456 | 2,768 | 229 | 8.3% | 1,471 | 162 |
| test | 568, 596 | 2,483 | 176 | 7.1% | 1,307 | 116 |

Rows dropped in the embargo gaps: 8,497.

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
| offer_customers_exist | yes | 0 |
| offer_days_on_cadence | yes | 0 |
| offers_inside_program | yes | 0 |
| no_duplicate_offers | yes | 0 |
| offers_marked_synthetic | yes | 0 |
| no_offer_after_signup | yes | 0 |
| offer_recipients_eligible | yes | 0 |

## Leakage audit (real data, every row at or after the cutoff changed or duplicated)

| Cutoff | Rows | Features unchanged |
|--:|--:|---|
| 148 | 2,090 | yes |
| 344 | 1,556 | yes |
| 568 | 1,255 | yes |

Features: 37 (real behaviour, as-of the scoring day).

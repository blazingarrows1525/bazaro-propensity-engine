# Deliverables audit against the mentor's brief (2026-12-22)

Every line of the brief ([PROJECT_REQUIREMENTS.md](PROJECT_REQUIREMENTS.md), taken from
`references/RetailPropensity_01.pdf`) checked against what is in the repository and on the live site today.
"Covered" means there is a file or a page to open, not a plan.

## Result

| | Count |
|---|---:|
| Covered before this audit | 18 |
| Gap found and closed in this change | 5 |
| Closed after this audit | 1 |
| Still open, needs work or a decision | 2 |
| Optional in the brief, not done | 2 |

## Covered

| The brief asks for | Where it is |
|---|---|
| Target A: premium purchase in the category within 30 days of a coupon | `src/bazaro/features/`, [label spec](../features/TARGET_A_LABEL_SPEC.md), live at `/app/target-a` |
| Target B: membership signup within 90 days | SYNTHETIC by the mentor's decision (D-14), live at `/app/target-b` |
| Schema, relationships, ER diagram | [ER_DIAGRAM.md](../architecture/ER_DIAGRAM.md), [ARCHITECTURE.md](../architecture/ARCHITECTURE.md) |
| Every column tagged with a privacy class and a handling rule | [data dictionary](../data_dictionary/), 61 columns |
| Data sources: licence, size, time span, gaps, mapping | [data sourcing](../data_sourcing/) |
| Data validation and quality report | `reports/data_quality/cleaning_report.md`, 23 of 23 checks pass, live at `/app/data-quality` |
| Point-in-time features | 62 features, leakage audit at three cut-offs ([FEATURE_DICTIONARY.md](../features/FEATURE_DICTIONARY.md)) |
| Baseline, then gradient boosting on a time-based split | dummy, logistic regression, LightGBM, rolling-origin check |
| Top-decile lift of at least 3× | 6.43× |
| PR-AUC of at least 4× the base rate | 8.40× |
| Calibration error of at most 0.02 | 0.003 |
| Model card | [Target A](../model_card/MODEL_CARD_TARGET_A.md), [Target B](../model_card/) |
| Dockerfile | `Dockerfile`, `docker-compose.yml` |
| Live, explainable scoring service | `POST https://bazaro-propensity-engine-web.vercel.app/api/score/target_a` and `/target_b`, reasons with every score |
| Live campaign dashboard | https://bazaro-propensity-engine-web.vercel.app/app/campaign-planner |
| Choose the top N of a ranked list | the planner's cut-off, 1 to 100% |
| 10 to 12 slide deck | 12 slides ([presentations](../presentations/)) |
| Repository with regular commits | https://github.com/blazingarrows1525/bazaro-propensity-engine |

## Gaps closed in this change

| Gap | Why it mattered | What was added |
|---|---|---|
| No view of the **expected incremental margin against today's blanket campaign** | It is half of the brief's one-sentence goal. The planner said "no margin estimate" | "What could it be worth?" on the campaign planner: the measured curve combined with four values the reader sets, against contacting everyone, with the best cut-off. It is called *scenario-estimated* everywhere, because the data holds no costs and no experiment (D-31) |
| **Top N "for each offer"** was only possible for all offers together | The brief's goal says "for each offer", and inside one category the ranking behaves differently: the best tenth is 1.36× the average for milk, which most households buy anyway, and 4.83× for beef | "Which offer?" on the planner: 27 categories, each ranking its own households, and "The best list for each offer" under the reader's four values. `scripts/evaluate_offers.py` scores the published test fold with the published model and stops if any published metric moves (D-32) |
| **Month-start peaks** never analysed | The brief names them as retail reality the data must show | Days 1 to 5 of a month sell 9.3% more than an average day, days 25 to 31 5.1% less (Welch's t-test, p = 5 × 10⁻¹³). On the EDA page, and figure 18 in [EDA_FINDINGS.md](../analysis/EDA_FINDINGS.md) |
| **EDA not on the website** | 17 charts existed only as files in the repository | An interactive EDA dashboard at `/app/data-exploration`: 13 charts, one department filter, a 3D week, heatmaps, every value also in a table |
| The **live API was not findable** | `PROJECT_PROGRESS.md` still said "no public URL", and no page named the addresses | "Call it yourself" on `/app/system`: the three addresses, a request to copy and a button that sends it. The progress file is corrected |

## Closed after this audit

| Item | What was done |
|---|---|
| **Power BI report** (internship timeline, week 7, 28 to 31 December) | Closed on 2026-12-22. Five pages in [reports/powerbi](../../reports/powerbi/README.md), saved as a text project: sales and shopping patterns, campaigns and own-brand uptake, Target A, the campaign planner with the best list for each of 27 offers, and Target B, labelled SYNTHETIC on every visual. Built from the committed aggregates only. Checked in Power BI Desktop: every visual shows data, and all 6,095 table rows and 342 headline values match the JSON files |

## Still open

| Item | State | Needs |
|---|---|---|
| **Official premium definition** (D-23) | Private label is the working definition; two price-based alternatives are compared | A decision by the owner or the mentor |
| **Slides and PDFs show the old interface** | `docs/presentations/`, `BAZARO_FINAL_PROJECT_REPORT.pdf` and the frontend guide carry screenshots from November. Their numbers are still right | New screenshots once the redesign is published; the files were handed over, so only on the owner's word |

Also for the owner: two sample files keyed by household were removed from the repository on 2026-11-29, but remain
readable in older public commits. Removing them means rewriting published history.

## Optional in the brief, not done

Experiment tracking and drift monitoring (the brief lists MLOps as "DIY, explore options"). Calibration is checked
at three origins in time, which is the part of drift that this fixed dataset can show.

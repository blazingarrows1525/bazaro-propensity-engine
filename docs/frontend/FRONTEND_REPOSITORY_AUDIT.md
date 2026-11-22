# Frontend repository audit (Loop 0, read-only)

Date: 2026-11-22. Scope: everything the planned Next.js frontend will depend on. No application code
was changed for this audit.

## 1. Git state

| Check | Result |
|---|---|
| Current branch | `feature/mentor-feedback-refinement` |
| Local HEAD | `904cc185ffef6ed0eb637d3ccf9d575225705c41` |
| `origin/master` after `git fetch` | `904cc185ffef6ed0eb637d3ccf9d575225705c41` (also the only remote branch) |
| Ahead / behind `origin/master` | 0 / 0. The local checkout has every remote push. |
| Working tree | 66 uncommitted changes: the mentor-feedback P0 work (v2.0 labels, purged split, premium v2, generator v2, Docker tools profile, docs). Not yet authorised for commit. |
| Tracked files | 182 at HEAD (more once the P0 work is committed) |
| Commit author metadata | `Your Name <your-email@example.com>` on HEAD: a placeholder identity. Needs the owner's real identity configured before the next commit. |
| CI | `.github/workflows/` exists and is empty. No CI runs. |

**Branching consequence.** The master prompt asks for a `feature/nextjs-frontend` branch. Creating it
now would carry the 66 uncommitted P0 changes into it. The clean order is: owner reviews and commits
the P0 work on `feature/mentor-feedback-refinement`, then the frontend branch starts from that commit.

## 2. FastAPI contract (verified against `src/bazaro/api/`)

| Endpoint | Behaviour |
|---|---|
| `GET /health` | `{"status": "ok" \| "degraded", "models": {target: {"loaded", "version", "provenance", "error"?}}}`. Always HTTP 200, even when degraded. |
| `GET /models` | Per **loaded** target: `version, question, provenance, disclaimer, model_card, features[], categorical_features{name: levels[]}, test_metrics{n, base_rate, pr_auc, pr_auc_over_base_rate, roc_auc, top_decile_lift, ece}`. A missing model is simply absent. |
| `POST /score/{target}` | Body `{"records": [{feature: number\|string\|bool\|null}], "top_k": 0..20}`; 1 to 1,000 records (Pydantic). Response `{target, model_version, provenance, disclaimer, n, results[]}`; each result has `probability` (isotonic-calibrated), `raw_log_odds`, `base_log_odds`, `reasons[{feature, value, contribution_log_odds, direction}]`, `missing_features[]`, `warnings[]`. |
| Errors | 404 unknown target, 503 model not loaded, 422 unknown feature or non-numeric value in a numeric column (from `ScoringError`) and Pydantic validation errors. |

Properties that shape the frontend:

- The API scores **feature vectors**. There is no customer lookup, feature store or raw-data access.
- Missing features are scored as missing (NaN) and listed in `missing_features`. Unseen categories are
  scored as unknown and reported in `warnings`. Nothing is silently filled.
- Reasons are TreeSHAP contributions in the **raw** log-odds space; the probability is calibrated.
  Contributions are not additive probability percentages.
- No authentication, no CORS middleware, no rate limit, OpenAPI docs exposed at `/docs`.
- `/health` error text includes the container's model path (`/app/artifacts/models`). Harmless locally;
  it should be generic before any public exposure.

### Finding F-01 (P0): stale model versions in the API

`MODEL_SPECS` still says Target A `1.1` and Target B `1.0`. The bundles loaded today are the v2.0
retrain (label definition v2, purged split) and the generator-v2 Target B model. Measured on the
running container: `/health` reports `"version": "1.1"` and `"1.0"`. A System-health page would
therefore display wrong versions. Fix in the backend (one dictionary), with a test, before the
frontend shows versions.

## 3. Streamlit dashboard (`src/bazaro/dashboard/`)

Five pages: Overview; Target A model quality; Target A campaign planner; Target B membership
(SYNTHETIC); Score households. Reads eight committed JSON reports through `data.load_reports()` and
calls the API through `api_client` (`BAZARO_API_URL=http://api:8000` in Docker).

Useful logic to keep (as backend or export logic, not re-implemented loosely in the browser):

- `budget_plan(deciles, share)`: top-share targeting from the test-fold decile table, with the
  partly-taken decile at its own rate, compared against random targeting at the base rate.
- `rolling_frame` / `segment_frame`: rolling-origin rows per origin, model and segment.
- Fixed provenance labels and the SYNTHETIC banner text in one place (`PROVENANCE`, `SYNTHETIC_BANNER`).

Scoring page today: Target A starts from a **real row** of `target_a_features_sample.csv` (its
selector shows the real household key, category and campaign); Target B uses five hand-entered
inputs. Both behaviours are acceptable locally and **not acceptable in a public deployment** (see §6).

The Target A page was updated today for the premium-comparison v2 report format; the dashboard test
suite passes (168 tests in Docker).

## 4. Docker and runtime (measured today)

| Item | Finding |
|---|---|
| `Dockerfile` (API) | `python:3.10-slim-bookworm`, non-root uid 10001, healthcheck on `/health`, copies `src/` and `reports/evaluation/` only. **Model bundles are not in the image**; Compose mounts `./artifacts/models` read-only. Image 684 MB. |
| `Dockerfile.dashboard` | Non-root, copies reports and the 50-row Target A sample. Image 772 MB. |
| `Dockerfile.pipeline` | `tools` profile for pipeline and tests; runs as root (documented). Image 1.43 GB. |
| `docker-compose.yml` | Services `api`, `dashboard`, plus `pipeline` and `tests` under the `tools` profile. Host ports via `BAZARO_PORT` and `BAZARO_DASHBOARD_PORT`. |
| API memory | 109 MiB idle with both models loaded; 124 MiB after three 1,000-row scoring calls. |
| API latency | 3 × 1,000-row Target A batches in 3.1 s on this laptop (Docker Desktop, WSL2). |
| Served model size | `lightgbm_calibrated.joblib` 420 KB, `target_b_lightgbm_calibrated.joblib` 116 KB. |
| Host port 8000 | Taken on this machine by an unrelated local service. The Bazaro stack runs today on `BAZARO_PORT=8010`, `BAZARO_DASHBOARD_PORT=8502`. The web service must keep its host port configurable for the same reason. |

## 5. Report inventory and what can be made public

| Report | Content | Public-safe as-is? |
|---|---|---|
| `evaluation/gbm_report.json`, `baseline_report.json` | Split sizes, purge counts, metrics per model and segment, regularisation sweep, gain shares | Yes (aggregate) |
| `evaluation/model_evaluation.json` | Test metrics, 10-row decile and reliability tables, global SHAP shares, figure list | Mostly. `shap.local_examples` holds **one real observation each** (`observation_id`, category, label, feature values). Exclude, or keep only feature names and contributions. |
| `evaluation/rolling_origin_target_a.json` | Per origin, model and segment metrics | Yes |
| `evaluation/premium_tier_sensitivity.json` | Definition counts, unknown shares, validation metrics | Yes |
| `evaluation/target_a_label_stats.json` | Label counts and rates | Yes |
| `evaluation/target_b_report.json` | SYNTHETIC: folds, results with bootstrap CIs, gain shares | Yes, with SYNTHETIC labelling |
| `synthetic/target_b_build_report.json` | SYNTHETIC: generator settings, status counts, label rates, 20 checks | Yes, with SYNTHETIC labelling |
| `features/feature_report.json` | Per-feature dtype, null rate, mean, std, min, p50, max, univariate AUC | Yes (aggregate). Can seed an **aggregate-median demo vector** for the scoring playground. |
| `data_quality/cleaning_report.json` | Table counts, 23 checks; relative paths only (`data/processed/...`) | Yes |
| `uplift/uplift_report.json` | X5 study (separate retailer) | Yes, only in a separate "external study" section |
| `features/target_a_features_sample.csv` | **50 real rows** with real household keys and feature values | **No.** Licensed-derived row-level data. Local only. |
| `synthetic/target_b_membership_sample_SYNTHETIC.csv` | 50 synthetic membership rows keyed by **real** household keys | **No** for public builds (real keys). |
| `artifacts/models/*.joblib` | Models derived from licensed data | **No**: never in Git or a public image; hosting needs an explicit licence decision. |

Licence position recorded in `docs/data_sourcing/DATA_STUDY_DUNNHUMBY.md`: dunnhumby provides the data
for academic/classroom use with no explicit licence text; the project treats it as academic use with
redistribution not permitted. Hosting a model derived from it on a public service is therefore an
owner/mentor decision, not a technical one.

Other checks:

- Secrets: no secret-like values found in tracked files (`git grep` for key/token/password patterns).
- Absolute local paths: one, in `docs/project/ENVIRONMENT_AND_CAPABILITIES.md` (the working-directory
  path, which includes the Windows user name). It should not be copied into any frontend asset.
- `reports/profiling/*.json` are gitignored (they contain a local directory path).

## 6. Blockers to cloud scoring

1. **Model artifacts.** Bundles are gitignored and mounted locally; a clean cloud build has none, so the
   API starts `degraded` and scoring returns 503. Any provisioning route (private bucket with checksum,
   provider volume, private image) first needs the licence decision above.
2. **No access control.** Unauthenticated scoring of up to 1,000 rows per call. A public deployment
   needs a server-only token between the Next.js BFF and the API, a small per-call record cap, and rate
   limiting.
3. **Row-level samples.** The current playground's real-row starting point cannot ship publicly. The
   public build needs the aggregate-median demo vector instead.
4. **Stale versions** (F-01).
5. **Pickle trust.** Bundles are joblib pickles; they must only ever be loaded from a trusted, checksummed source.

## 7. Items from the master prompt's issue list, re-checked

| # | Issue | Status today |
|---|---|---|
| 1 | README test count | README no longer states a count. `reports/qa/pytest_summary.txt` still says **126 passed** (stale). Today's Docker run: **168 passed**. The summary file needs regenerating with the next QA run. |
| 2 | Deck not exported | Still true: the 12-slide deck lives in a private Claude artifact (updated today with v2 numbers). No `.pptx`/`.pdf` in the repository. |
| 3 | Model bundles gitignored | Confirmed (§4). |
| 4 | API image without bundles → degraded/503 | Confirmed by code; startup records the error per target. |
| 5 | No authentication | Confirmed. |
| 6 | No typed report contract | Confirmed: Streamlit reads raw JSON with ad hoc keys (one page broke today when a report changed format). |
| 7 | 50-row sample is licensed-derived | Confirmed; real household keys present. |
| 8 | Placeholder Git author | Confirmed on HEAD. |
| 9 | Keep Streamlit | Agreed; it stays until parity is accepted. |
| 10 | Secrets or local paths tracked | No secrets; one local path in a doc (§5). |

## 8. Visual references

The master prompt refers to two style-list photos and a prompt-framework infographic. Only the
prompt's written transcription of the style list was available for this audit; the images themselves
were not attached. `VISUAL_DIRECTION.md` works from that transcription.

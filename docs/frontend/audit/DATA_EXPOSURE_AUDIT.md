# Data exposure audit (Phases 6 and 7)

Question: can any raw dunnhumby data, household identifier, row-level record, model bundle, secret
or machine path reach a browser, the public deployment or this audit's deliverables? Checked on
2026-11-26.

## Result

**No exposure was found in any build output, deployment or deliverable.** One standing risk is in
the private repository itself (R-01, owner decision).

## Layers checked

| Layer | Control | Evidence |
|---|---|---|
| Export (Python → JSON) | `src/bazaro/webexport.py` writes only allowlisted aggregate fields; `tests/web/` privacy tests reject identifiers, rows, paths and model filenames | Python suite passes (234 passed, 14 skipped on a clean checkout without data or models) |
| Local web image | Docker build context is `apps/web` only; the web container mounts nothing from `data/`, `reports/` or `artifacts/` | `docker-compose.yml`, `Dockerfile.web` |
| Public build | `next.config.ts` aliases all 8 export documents and the SHAP figure to stubs unless `BAZARO_DATA_PUBLICATION` is exactly `full` | `deployment.test.ts` (exact-value check) |
| Public build output | `scripts/scan-public-build.mjs` checks 788 markers (export values, check names, headline figures, `api:8000`, `BAZARO_API_*`, `.joblib`, `.parquet`, `household_key`, real images) and fails the build on any hit | OK on the Docker image, the simulated CI build and both Vercel builds (2026-11-23). Negative test: a full build scanned as public → 774 hits, exit 1 |
| Production HTML and JS | all 10 routes and all 45 JS chunks searched for headline values and private markers | 2026-11-23 audit: none |
| Production paths | `/.env`, `/.git/config`, `/package.json`, `/next.config.ts`, `/src/data/generated/target_a.json`, both sample CSVs, the manifest and the SHAP figure | **all 404** (2026-11-26) |
| Browser responses (local build) | the BFF drops `model_card` (a repository path) and strips path-like text from errors | `server.test.ts` |
| Screenshots and PDFs from this audit | captured from the **public** build, or local-build pages that show only aggregates; no household-level data exists in the app to capture | reviewed before commit |

## Fixture coverage of the scanner (brief §10.1)

| Case | How it is covered |
|---|---|
| Variable absent | `deployment.test.ts`: withheld |
| Unexpected value (`FULL`, `yes`, `true`, `1`, `" full"`) | `deployment.test.ts`: withheld |
| Explicit public / explicit full build | Docker `web-public` and `web`; CI builds both |
| Export value in the output | negative test: 774 hits, exit 1 |
| Model filename, `household_key`, API origin in browser output | scanner `PRIVATE` markers |
| SHAP figure or any real image | scanner image rule: any `shap_beeswarm` file or a PNG > 1 KB in `.next/static/media` fails |

The scanner collects its tokens from **every** JSON file in `src/data/generated/`, so a value nested
anywhere is covered. Suppose someone adds a new export document and forgets to alias it in
`EXPORT_DOCS` (`next.config.ts`): its values would enter the public build, and the scan would then
fail on them. The forgotten alias is caught by the build itself.

## R-01: two tracked samples keyed by real household IDs

**Resolved 2026-11-29 (owner's decision):** both files were removed from git tracking and are
git-ignored. Local copies stay for the dashboard and the local checks; the pipeline writes them again.
They remain in older commits' history: purging it would change every commit ID, so that was not done.
Guard: `tests/test_docker_context.py` "the household-keyed samples are git-ignored". The record below
is kept as it was.

`reports/features/target_a_features_sample.csv` (real) and
`reports/synthetic/target_b_membership_sample_SYNTHETIC.csv` (synthetic labels on real household
keys) are committed to the **private** repository.

- They never reach a build: the web build context excludes them, and the scanner would flag them.
- **Since Loop 7 (2026-11-27) no image carries them.** The dashboard image used to copy both, through `COPY reports/synthetic/` and an explicit copy of the Target A sample.
  - It now copies only the aggregate `target_b_build_report.json`.
  - The root `.dockerignore` ends with `**/*.csv`.
  - The dashboard reads the Target A sample through a read-only bind mount (`docker-compose.yml`).

  `scripts/docker/audit_images.sh` finds no household-level rows in any of the seven images, and `tests/test_docker_context.py` guards the three rules.
- Vercel clones the whole repository before building. `sourceFilesOutsideRootDirectory` is `false`
  for the project, but that setting does not stop the clone.

Safe removal plan for the owner. Nothing below has been run.

1. Replace what reads them first (`git grep -n "features_sample\|membership_sample"`, run
   2026-11-26):
   - the legacy Streamlit dashboard loads the real-row sample (`src/bazaro/dashboard/data.py`);
     since Loop 7 it reads it through a read-only bind mount (`docker-compose.yml`, checked by
     `scripts/docker/preflight.sh`) instead of an image copy;
   - `scripts/smoke_test_api.py` and `tests/api/test_app.py` score from it;
   - `tests/web/test_export_web_data.py` uses it to prove the export never contains it;
   - `scripts/build_features.py` and `scripts/build_target_b.py` write them.

   These need a synthetic fixture or a local-only path before the files can go. The Next.js app
   itself does not read either file.
2. Remove them from the tip with `git rm --cached`, add both paths to `.gitignore`, regenerate
   locally when needed, and update the docs that link to them. This is reversible and does not
   rewrite history.
3. Only if the owner wants them out of **history** too: back up the repository and rewrite it with
   `git filter-repo`. That rewrites shared `master` and needs every clone to re-clone, so it
   requires explicit owner approval.

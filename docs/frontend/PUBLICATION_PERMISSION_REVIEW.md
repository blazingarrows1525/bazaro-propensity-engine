# Publication permission review: dataset-derived results

Reviewed 2026-11-23. This is a record of what the terms say and what the build does about it. It
is not legal advice and does not conclude whether any use is permitted.

## Decision

The public website does not include results derived from the licensed datasets. These
**dataset-derived results are withheld by default** until the data owner gives written permission
to publish them. This follows the release prompt: "If permission to publish particular derived
outputs is uncertain, deploy the site shell … but hide or omit the uncertain dataset-derived output
until written permission is available."

## Owner's decision, 2026-11-29

For the internship submission, the owner decided to show the aggregate dataset-derived results on the
public production site. **No written permission from dunnhumby or X5 is on file**; the owner takes this
decision knowing the uncertainty recorded below. Scope and safeguards:

- **Published:** the aggregate export the local build already shows (metrics, lift and capture tables,
  charts, the SHAP figure, data-quality checks, the X5 uplift study, and Target B labelled SYNTHETIC).
  The same aggregates were already visible in the public repository (README headline figures and
  `apps/web/src/data/generated/`).
- **Added on 2026-12-22**, when the owner had the redesign published: the totals behind the data page (`eda.json`).
  Sales, baskets and households by week, weekday, hour, department, category and customer group; what shares a basket;
  who got campaigns and spending before the first one. No total rests on fewer than 10 households.
- **Not published:** row-level data, household IDs and the model bundles. The two 50-row samples
  keyed by real household IDs were removed from the repository the same day (R-01). Live scoring was
  added later that day by a second decision (next section).
- **How:** `BAZARO_DATA_PUBLICATION=full` in the Vercel project's Production environment only. Preview
  deployments and the `web-public` image keep the fail-closed default (withheld), and so does the code.
- **Checked before release:** the full-data public build was built and run locally: every route
  renders, no API request, no console error, the results and charts show, Target B keeps its
  SYNTHETIC label, scoring stays disabled (503), and axe finds no serious or critical issue. That run
  found one defect, fixed test-first: the overview's model-status panel polled `/api/health` in a
  public deployment.
- **To withdraw:** remove the variable from Production and redeploy; the site returns to withheld.

## Live scoring on the production site: owner's decision, 2026-11-29

Later the same day the owner asked for live scoring on the public demo, so that anyone can score a
feature vector. **No written permission to host a model derived from the dunnhumby data is on file**;
the terms do not address it (table below), and the owner takes the decision knowing that.

- **What is hosted:** the two scoring models (Target A, REAL; Target B, SYNTHETIC) as an export of
  their trees, isotonic calibration and API metadata (`scripts/export_web_model.py`). It holds no
  training rows, household IDs or features of any real household.
- **How it ships:** the export is gzipped and encrypted with AES-256-GCM
  (`apps/web/scripts/encrypt-models.mjs`) into `apps/web/src/data/model/models.enc.json`, the only form
  of the models in the repository. The 32-byte key is in the Vercel project's Production environment
  as `BAZARO_MODEL_KEY` (sensitive) and in the owner's git-ignored `artifacts/web/model.key`. It is
  never in the repository, an image or the browser.
- **Where it runs:** on the server, behind the website's existing routes (`/api/health`, `/api/models`,
  `/api/score/{target}`) and their limits: fixed target allowlist, 64 KB body, 1–5 records per
  request, at most 10 reasons, never cached. The browser receives scores and explanations, never the
  model. Only a build with `BAZARO_DATA_PUBLICATION=full` and `NEXT_PUBLIC_BAZARO_DEPLOYMENT=live`
  bundles the sealed file (`next.config.ts`). Every other build, Vercel previews and the local Docker
  one included, gets a stub without it, and the scan of withheld builds fails if its ciphertext appears.
  A live build without the key reports "analytics only" and scores nothing.
- **Same answers as the API:** `apps/web/src/lib/api/embedded-scorer.ts` ports the API's scoring to
  TypeScript (LightGBM's split and missing-value rules, isotonic calibration, TreeSHAP). Before release:
  - fixture models covering every missing-value rule and a categorical split (committed test): equal
    to the API within 1e-9;
  - **the real models on real rows:** 400 sampled rows per target plus 57 edge cases (every feature
    missing, half missing, an unseen category), 857 records in all. Largest absolute difference
    3.3e-16 across probability, raw and base log-odds and every TreeSHAP contribution; the same reasons
    in the same order, the same missing features and warnings;
  - the live build against the local build with FastAPI, request for request through the website's
    API: 17 of 17 responses identical (health, model metadata, scores, every error path);
  - the scoring end-to-end tests written for the FastAPI build, run against the live build: 41 of 41
    passed. The sealed model is in one server chunk only; no browser-facing file contains it.
- **What anyone can do with it:** score any feature vector, up to five per request. Many queries
  reveal how the models behave; showing that is the purpose of the demo. There is no authentication
  and no per-user rate limit (F-09). The Vercel Hobby plan's usage limits bound the cost: heavy abuse
  could exhaust them and pause the site until the next period.
- **To withdraw:** delete `BAZARO_MODEL_KEY` from Production, or unset
  `NEXT_PUBLIC_BAZARO_DEPLOYMENT`, and redeploy. The site keeps the results and stops scoring.

### Release check (whenever the models or the scorer change)

```bash
# 1. export the verified models (plain JSON, git-ignored)
docker compose --profile tools run --rm --no-deps tests python -I scripts/export_web_model.py artifacts/web/models.json
# 2. score 400 real rows per target, plus edge cases, with the API's own code (git-ignored output)
docker compose --profile tools run --rm --no-deps tests python -I scripts/make_parity_cases.py 400
# 3. replay them through the website's scorer: must pass
docker compose --profile tools run --rm --no-deps \
  -v "$PWD/artifacts/web:/parity-models:ro" -v "$PWD/.superpowers/parity:/parity:ro" \
  -e PARITY_DIR=/parity -e PARITY_MODELS=/parity-models/models.json \
  web-tests npx vitest run src/lib/api/embedded-scorer.parity.test.ts
# 4. seal the export with the existing key (artifacts/web/model.key; a new one is made if it is missing)
docker compose --profile tools run --rm --no-deps -v "$PWD/artifacts/web:/models" \
  -v "$PWD/apps/web/src:/app/src" -v "$PWD/apps/web/scripts:/app/scripts:ro" \
  web-tests node scripts/encrypt-models.mjs /models/models.json /models/model.key src/data/model/models.enc.json
```
On Windows Git Bash, prefix the commands with `MSYS_NO_PATHCONV=1` and use `$(pwd -W)` for `$PWD`.

## Sources reviewed

| Source | URL | What it says (summarised) |
|---|---|---|
| dunnhumby website terms and conditions | https://www.dunnhumby.com/terms-and-conditions/ | Downloadable content may be used solely for research, personal or non-commercial purposes. Content may not be shown in public, adapted or changed without dunnhumby's prior written permission. |
| *The Complete Journey* download | dunnhumby source-files page | No separate dataset licence was found beyond the site terms. |
| X5 RetailHero uplift dataset | competition dataset used for the external uplift study | No licence statement was found. |

## What the terms do and do not cover

| Use | Status under the terms as read |
|---|---|
| Downloading and analysing the data for this research or training project | Appears covered: research, personal, non-commercial use |
| Training models on it locally | Not addressed explicitly; treated as part of the research use |
| **Publishing aggregate results derived from it on a public website** (metrics, lift tables, charts, counts) | **Not addressed.** "Show in public, adapt or change" without written permission could be read to cover it. Treated as **uncertain** |
| Redistributing raw or row-level data, household IDs or samples | Not permitted without permission; never done |
| Hosting a model derived from the data publicly (live scoring) | Not addressed. **Enabled on the production site** by the owner's decision of 2026-11-29 (above), sealed and server-side only |
| X5 uplift results | No licence found. **Withheld** with the dunnhumby results |
| Target B results | SYNTHETIC, but simulated on top of real dunnhumby households and features. **Withheld** too |

## How the build enforces it (fail-closed)

- `BAZARO_DATA_PUBLICATION` is a build-time setting. Only the exact value `full` includes the
  aggregate export, and only the local Docker `web` service sets it. Leaving it unset, as on Vercel,
  means withheld.
- In a withheld build, `next.config.ts` aliases every `src/data/generated/*.json` document and the
  SHAP figure to empty stubs. The derived values are therefore not in the compiled output at all;
  they are not just hidden in the UI.
- Every workspace page, the landing page and the methodology page render a "Results withheld"
  notice and describe what the local build shows. They contain no numbers.
- `npm run build:public` runs `scripts/scan-public-build.mjs` after `next build`. It collects
  distinctive values from the export (large counts, precise decimals, check names, headline
  figures) and fails the build if any appear in `.next/` or `public/`. It also fails on API, model
  and secret markers in browser-facing files, and on any real image. A negative test is in the
  release evidence: scanning a full-data build as withheld found 774 hits and exited 1.
- `src/lib/deployment.test.ts` checks that only the exact value `full` publishes data.

## How to publish the results later

1. Get written permission from dunnhumby, and from X5 if the uplift section is wanted, that
   explicitly covers publishing aggregate derived results on a public website. Keep it with the
   project records.
2. Record the permission, its date and its scope in this file.
3. Set `BAZARO_DATA_PUBLICATION=full` for the Vercel project's Production environment and redeploy.
   The scan skips itself for full builds.
4. Live scoring is a separate decision; the owner took it on 2026-11-29 (above, and runbook §3).

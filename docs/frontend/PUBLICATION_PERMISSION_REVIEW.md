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
- **Not published:** row-level data, household IDs, model files and live scoring. The two 50-row
  samples keyed by real household IDs were removed from the repository the same day (R-01).
- **How:** `BAZARO_DATA_PUBLICATION=full` in the Vercel project's Production environment only. Preview
  deployments and the `web-public` image keep the fail-closed default (withheld), and so does the code.
- **Checked before release:** the full-data public build was built and run locally: every route
  renders, no API request, no console error, the results and charts show, Target B keeps its
  SYNTHETIC label, scoring stays disabled (503), and axe finds no serious or critical issue. That run
  found one defect, fixed test-first: the overview's model-status panel polled `/api/health` in a
  public deployment.
- **To withdraw:** remove the variable from Production and redeploy; the site returns to withheld.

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
| Hosting a model derived from the data publicly (live scoring) | Not addressed; not authorised by the owner either. **Disabled** |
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
4. Live scoring stays disabled regardless. It needs a separate decision (runbook §3).

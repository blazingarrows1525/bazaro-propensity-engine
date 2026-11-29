# Deployment runbook

Three builds come from one codebase, fixed at build time (`src/lib/deployment.ts`):

| Build | `BAZARO_DATA_PUBLICATION` | `NEXT_PUBLIC_BAZARO_DEPLOYMENT` | Contents |
|---|---|---|---|
| Local Docker `web` | `full` | `local` | full aggregate export, live scoring through the local API |
| Live site (Vercel Production, since 2026-11-29) | `full` | `live` | full aggregate export; live scoring by the web service itself with a sealed copy of the models, opened with `BAZARO_MODEL_KEY` (§3) |
| Public preview (`web-public`, Vercel previews) | unset → withheld | unset → public | site shell and methodology; dataset-derived results withheld; no API calls |

The decisions behind the public build are in `DEPLOYMENT_DECISIONS.md` and
`PUBLICATION_PERMISSION_REVIEW.md`. Provider comparison: `DEPLOYMENT_COMPARISON.md`.

## 1. Local Docker (official)

```bash
docker compose up -d --build                       # api + dashboard + web
docker compose ps                                  # all three healthy
```

| Service | URL | Notes |
|---|---|---|
| web | http://localhost:${BAZARO_WEB_PORT:-3000} | landing, methodology, workspace |
| api | http://localhost:${BAZARO_PORT:-8000}/docs | local only |
| dashboard | http://localhost:${BAZARO_DASHBOARD_PORT:-8501} | legacy Streamlit, kept until parity is accepted |

Ports clash? Set them, e.g. `BAZARO_PORT=8010 BAZARO_WEB_PORT=3010 docker compose up -d`.
The web container reaches the API at `http://api:8000` on the Compose network whatever the host ports.

Model bundles: `artifacts/models/*.joblib` (gitignored) are mounted read-only into `api` only, and
checked against `artifacts/models/MANIFEST.json`. Without them the web app still serves every
analytics page; scoring and system pages show the degraded state. The dashboard reads the committed
50-row Target A sample (real household keys) through a read-only bind mount, so no image contains
household rows.

**Official verification, one command:**

```bash
bash scripts/docker/verify.sh                # build, check provenance, start the stack, run every suite
bash scripts/docker/verify.sh --lighthouse   # plus the Lighthouse lab runs (3 per page)
bash scripts/docker/verify.sh --check-only   # only: was every image built from this commit?
```

It runs these steps in order, each with its real exit code:
0. A preflight (`scripts/docker/preflight.sh`): the model bundles named in the manifest are present, the bind-mounted sample is a real file, and the running stack's ports match this shell's. If not, it stops with exit 2 before anything is built or started.
1. Build every image, labelled with the commit it is built from (`org.opencontainers.image.revision`, set from `BAZARO_REVISION`).
2. Refuse any image built from another commit.
3. Start `api`, `dashboard`, `web` and `web-public`.
4. Run `web-tests` (lint, strict types, Vitest), `tests` (pytest), `web-e2e` (retries off), `scripts/docker/resilience.sh` (the four API fault scenarios), `scripts/docker/audit_selftest.sh` (the image audit must find exactly what is planted in two canary images) and `scripts/docker/audit_images.sh` (no household rows, raw data, model bundles or secrets in any image).

The e2e step rewrites the 20 tracked screenshots in `docs/frontend/screenshots/` (mounted into `web-e2e`), so a run leaves them modified; commit them when the UI changed, or `git checkout -- docs/frontend/screenshots` otherwise.

On Windows, run these from Git Bash. Logs go to `reports/verification/<UTC time>/` (gitignored). Uncommitted changes in a build context label the images `<commit>-dirty`; an official run comes from a clean tree.

The suites on their own:

```bash
docker compose --profile tools run --rm tests        # Python (pipeline, API, export, contract)
docker compose --profile tools run --rm web-tests    # lint, type check, Vitest
docker compose --profile tools run --rm web-e2e      # Playwright + axe + responsive screenshots
```

`e2e/public.spec.ts` needs only `web-public` (no models), so CI runs it on every pull request
(`.github/workflows/ci.yml`). Fault injection (API down, missing model, checksum mismatch) runs with
`scripts/docker/resilience.sh`; the scenarios are described in `audit/RESILIENCE_TEST_REPORT.md`.

**Visual QA screenshots (Loop 8).** A named set of screenshots of the running stack, in the web-e2e
image, with file names that pair with the Loop 0 baseline. It needs images built from this checkout
(run `verify.sh` first). A set is never overwritten.

```bash
bash scripts/frontend/visual_capture.sh pre                   # every page × 3 widths × 2 builds, states, 3D hero, probe.json
bash scripts/frontend/visual_capture.sh hero-only --grep hero # only the captures whose title matches
bash scripts/frontend/visual_compare.sh baseline loop8/pre    # side-by-side pairs by file name
```

Sets go to `docs/frontend/visual-upgrade/screenshots/loop8/<set>/` with contact sheets in `sheets/`;
comparisons go to `loop8/compare/<A>-vs-<B>/`. The 3D scene is drawn with software WebGL there, so
motion and frame pacing are judged on a real GPU instead.

## 2. Public build

Locally, the same build Vercel makes:

```bash
docker compose --profile public-preview up -d --build web-public   # http://localhost:${BAZARO_WEB_PUBLIC_PORT:-3001}
cd apps/web && npm run build:public                                 # next build + fail-closed output scan
```

It contains no dataset-derived values, no model bundle, no row-level data and no secrets, and it
makes no API request. The build fails if the scan finds any export value or private marker in the
output.

**Vercel (Hobby, personal scope).** The project settings are in `DEPLOYMENT_DECISIONS.md`: root
directory `apps/web`, build command `npm run build:public`, `BAZARO_HTTPS=true`, and no API origin
or token. Since 2026-11-29 the Production environment also sets `BAZARO_DATA_PUBLICATION=full`
(the owner's decision, `PUBLICATION_PERMISSION_REVIEW.md`); previews stay withheld. Pull requests get preview deployments, which are protected by Vercel
Authentication. Merging to `master` deploys production at https://bazaro-propensity-engine-web.vercel.app. To roll back, promote the previous production deployment in the Vercel dashboard, or
revert the merge commit. The Graphify knowledge map is a separate static site on GitHub Pages
(https://blazingarrows1525.github.io/bazaro-propensity-engine/): `.github/workflows/pages.yml` rebuilds it with
`scripts/diagrams/build_graphify_site.py` whenever `docs/knowledge-map/` or the builder changes on `master`, and the
website's `/graphify` page links to it. Since 2026-11-29 the project deploys from the clean repository
`blazingarrows1525/bazaro-propensity-engine`; PRs #1–#11 are in the private, archived
`bazaro-propensity-engine-archive`. Each release, its live checks and its rollback target are recorded in
`POST_DEPLOYMENT_AUDIT.md` (latest: the Signal Studio release, 2026-11-29).

## 3. Public live scoring (since 2026-11-29)

The production site scores without a FastAPI service: its server routes run a sealed copy of both
models (`src/lib/api/embedded.ts`) and answer exactly as the API does. The owner's decision, its
safeguards and the release evidence are in `PUBLICATION_PERMISSION_REVIEW.md` ("Live scoring").

| Vercel Production variable | Value | Purpose |
|---|---|---|
| `BAZARO_DATA_PUBLICATION` | `full` | the aggregate results (build time) |
| `NEXT_PUBLIC_BAZARO_DEPLOYMENT` | `live` | scoring pages on; the sealed model is bundled (build time) |
| `BAZARO_MODEL_KEY` | the text of `artifacts/web/model.key` (sensitive) | opens the sealed model (run time) |

Preview deployments get none of these, so they stay withheld and scoring-free.

- **Try it locally first:** `BAZARO_MODEL_KEY="$(cat artifacts/web/model.key)" docker compose --profile live-preview up -d --build web-live`
  serves the production configuration on `BAZARO_WEB_LIVE_PORT` (default 3002).
- **When the models change:** run the release check in the publication review (export, real-row
  parity, seal), commit the new `models.enc.json`, and deploy. Keep the same key unless rotating.
- **Rotating the key:** move `artifacts/web/model.key` aside, seal again (a new key is written),
  commit, set the new key in Vercel, redeploy. Until both are deployed the site reports "degraded"
  and scores nothing; it never serves a wrong model.
- **Turning scoring off:** delete `BAZARO_MODEL_KEY` (scoring reports "analytics only") or unset
  `NEXT_PUBLIC_BAZARO_DEPLOYMENT` (scoring pages disabled, model not bundled), then redeploy.

Not in place, and needed before anything beyond a demo: authentication, per-user rate limiting (F-09),
written permission to host the models (O-3). Hosting the FastAPI service itself was the earlier
plan: a private, checksummed artifact store verified against `MANIFEST.json`, API-side token
authentication, `/docs` disabled publicly. Render Free (512 MB, 0.1 CPU, 15-minute spin-down) fits
its measured 124 MiB but cold-starts in about a minute; Selfhost.dev runs the whole Compose stack
from about $14 per month after the $5 credit.

## 4. Rollback

Every image is built from a commit; `docker compose down && git checkout <previous> && docker compose up -d --build`.
For models, restore the previous bundles together with their `MANIFEST.json` entry: a bundle that
does not match the manifest is refused, so a half-rolled-back model cannot be served silently.

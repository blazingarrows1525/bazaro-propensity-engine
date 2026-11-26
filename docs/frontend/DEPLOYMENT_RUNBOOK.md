# Deployment runbook

Two builds come from one codebase, fixed at build time (`src/lib/deployment.ts`):

| Build | `BAZARO_DATA_PUBLICATION` | `NEXT_PUBLIC_BAZARO_DEPLOYMENT` | Contents |
|---|---|---|---|
| Local Docker `web` | `full` | `local` | full aggregate export, live scoring through the local API |
| Public (Vercel, `web-public`) | unset → withheld | unset → public | site shell and methodology; dataset-derived results withheld; no API calls |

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
analytics page; scoring and system pages show the degraded state.

Tests:

```bash
docker compose --profile tools run --rm tests        # Python (pipeline, API, export, contract)
docker compose --profile tools run --rm web-tests    # lint, type check, Vitest
docker compose --profile tools run --rm web-e2e      # Playwright + axe + responsive screenshots
```

`e2e/public.spec.ts` needs only `web-public` (no models), so CI runs it on every pull request
(`.github/workflows/ci.yml`). Fault injection (API down, missing model, checksum mismatch) is
described in `audit/RESILIENCE_TEST_REPORT.md`.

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
directory `apps/web`, build command `npm run build:public`, `BAZARO_HTTPS=true`, and no API origin,
token or publication variable. Pull requests get preview deployments, which are protected by Vercel
Authentication. Merging to `master` deploys production at https://bazaro-propensity-engine-web.vercel.app. To roll back, promote the previous production deployment in the Vercel dashboard, or
revert the merge commit.

## 3. Public live scoring (blocked)

Out of scope until all of these hold: licence permission to host a model derived from dunnhumby
data (O-3); a private, checksummed artifact store the API fetches at start-up and verifies against
`MANIFEST.json`; API-side token authentication with a server-only `BAZARO_API_ACCESS_TOKEN` sent by
the BFF; rate limiting; `/docs` disabled publicly; and generic error paths (already in place).
Render Free (512 MB, 0.1 CPU, 15-minute spin-down, ephemeral disk) fits the measured 124 MiB
footprint but cold-starts in about a minute; Selfhost.dev runs the whole Compose stack from about
$14 per month after the $5 credit.

## 4. Rollback

Every image is built from a commit; `docker compose down && git checkout <previous> && docker compose up -d --build`.
For models, restore the previous bundles together with their `MANIFEST.json` entry: a bundle that
does not match the manifest is refused, so a half-rolled-back model cannot be served silently.

# Deployment runbook

**v1 delivery target: local Docker.** No public deployment exists, and none is started by this
repository. Provider terms and prices: `DEPLOYMENT_COMPARISON.md` (read 2026-11-22; re-check).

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

## 2. Public analytics-only preview (prepared, not deployed)

The same image with no `BAZARO_API_ORIGIN`:

```bash
docker compose --profile public-preview up -d web-public      # http://localhost:${BAZARO_WEB_PUBLIC_PORT:-3001}
```

It contains the Next.js app, the allowlisted aggregate export and one aggregate figure. It contains
no model bundle, no row-level data, no reports folder and no secrets, and it calls no API.

Before deploying it anywhere, the owner must decide:

1. **O-2** whether the use qualifies as "personal or non-commercial" under the Vercel Hobby terms
   (they also allow Vercel to train on Hobby content unless opted out).
2. That the aggregate numbers may be published (they derive from academic-use dunnhumby data).

If both are yes, a Vercel project would use root directory `apps/web`, the default `npm ci` and
`next build`, and **no** environment variables (`NEXT_PUBLIC_SITE_URL` only if a domain is chosen;
it enables indexing of `/` and `/methodology`). Any Node host can instead run the Docker image.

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

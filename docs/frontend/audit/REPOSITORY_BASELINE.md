# Repository baseline (Phase 0)

Recorded 2026-11-26, before any change in this audit. Values come from commands run in this
session. Secrets and environment values are not printed.

## Git

| Item | Value |
|---|---|
| Working directory | the repository root of the local checkout |
| Remote | `origin` → `https://github.com/blazingarrows1525/bazaro-propensity-engine.git` (no credentials embedded) |
| Repository visibility | **PRIVATE** (`gh repo view`) |
| Default branch | `master` |
| Baseline commit | `08238bfe6b8c2bce7dd1460a9e7983fcd545e958`, "Merge pull request #3: post-deployment audit" (2026-11-23) |
| Branch found at start | `docs/post-deployment-audit`, already merged, working tree clean (`git status`, `git diff --stat` both empty) |
| Audit branch | `audit/frontend-reverse-engineering`, created from `origin/master` at the baseline commit |
| Other local branches | `master`, `feature/nextjs-frontend`, `feature/mentor-feedback-refinement`, `backup/nextjs-frontend-pre-author-20261123013336` |
| Uncommitted user work | none |

Recent history on `origin/master`, newest first:

```
08238bf Merge pull request #3: post-deployment audit
a27b8b8 docs(frontend): post-deployment audit and live URL
8c5c742 Merge pull request #2: Next.js frontend with fail-closed public build
51caf81 docs(frontend): Vercel builds with Node 26 from engines
83f565f docs(frontend): record the Vercel project as created
4fe6eb2 feat(web): fail-closed public build for an analytics-only Vercel deployment
8fb0165 docs(web): frontend architecture, ADRs, design system, runbook and audit
92acc1f test(web): add Playwright end-to-end, accessibility and responsive suite
35b4e10 build(docker): add Next.js web image and compose services
4feccb2 feat(web): Next.js app with design system, analytics workspace, BFF and 3D landing
d7e13b1 feat(web): add allowlisted aggregate report export with privacy tests
1c42e0f fix(api): authoritative model versions from a checksummed artifact manifest
```

## Data, artefacts and ignores

| Check | Finding |
|---|---|
| `.gitignore` | ignores `.env*` (except `.env.example`), keys, `data/raw|interim|processed|external|synthetic/**`, `*.parquet`, `*.pkl`, `*.joblib`, `*.onnx`, `artifacts/models/**` (except `MANIFEST.json`), Lighthouse raw JSON |
| Tracked data files | `reports/features/target_a_features_sample.csv` (50 rows, real household keys) and `reports/synthetic/target_b_membership_sample_SYNTHETIC.csv` (50 rows, synthetic labels keyed by real household keys) are **still tracked** |
| Model bundles | not tracked; mounted read-only into the `api` container only (`./artifacts/models:/app/artifacts/models:ro`) |
| Web build context | `apps/web` only (`docker-compose.yml`, `x-web-build.context`), so `data/`, `reports/` and `artifacts/` cannot enter the web image |
| `apps/web/.dockerignore` | excludes `node_modules`, `.next`, test output and `.env*` |
| Public export directory | `apps/web/src/data/generated/*.json` plus one figure. In withheld builds every one is aliased to a stub (`next.config.ts`) and `scripts/scan-public-build.mjs` checks the output |
| `apps/web/public/` | contains only `.gitkeep` |

## Trust boundaries

1. **Private repository**: code, the aggregate export and the two tracked 50-row samples.
2. **Local Docker stack**: `api` (FastAPI and model bundles), `web` (full data, live scoring through
   the server-side BFF), `dashboard` (Streamlit), and `web-public` (the public build).
3. **Public Vercel deployment**: https://bazaro-propensity-engine-web.vercel.app, built from
   `apps/web` with the defaults (data withheld, scoring disabled, no API origin).

The public deployment has no network path to the API and no model files. The private repository
is cloned by Vercel at build time, which is a known residual risk recorded in
`docs/frontend/DEPLOYMENT_DECISIONS.md`.

## Runtime at baseline

| Service | Image | State |
|---|---|---|
| Docker Engine | 29.9.3, Compose v5.7.1 | started for this audit (it was not running) |
| `api` | `bazaro-api:1.0` | healthy, host port 8010 |
| `dashboard` | `bazaro-dashboard:1.0` | healthy, host port 8502 |
| `web` | `bazaro-web:1.0` (full / local) | healthy, host port 3010 |
| `web-public` | `bazaro-web-public:1.0` (withheld / public) | healthy, host port 3011 |

Host ports 3000 and 8000 belong to other local applications and are not used.

Toolchain inside the images: Node 26.13.1, npm 11.20.0, Next.js 16.4.6, React 19.3.1,
TypeScript 6.0.3, Playwright 1.65.1.

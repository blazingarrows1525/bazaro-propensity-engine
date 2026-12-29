# Frontend architecture (proposal for review)

Status: proposal. Nothing is scaffolded until the owner reviews this and the decisions O-1 to O-5 in
`RESEARCH_AND_TECH_DECISIONS.md` §9.

## 1. Principles

1. FastAPI stays the only model authority: features, categories, predictions, calibration, TreeSHAP
   reasons, versions and provenance all come from it. TypeScript never re-implements model logic.
2. Every number on screen comes from a committed report or a live API response. Nothing is mocked in
   an accepted build.
3. Target A is labelled REAL, Target B SYNTHETIC, and X5 an external study, in text and not by colour
   alone. No blended metric exists.
4. Analytics must work without the API; only scoring and system health need it.

## 2. Topology

```text
Browser
  │
  ▼
web  (Next.js 16, apps/web, :3000)          host port BAZARO_WEB_PORT, default 3000
  │   Server Components read the static aggregate export (no network)
  │   Route Handlers /api/health, /api/models, /api/score/[target]  (fixed paths only)
  ▼
api  (FastAPI, existing, :8000 inside the network)   reached as http://api:8000
  │
  ▼
artifacts/models (read-only mount)   reports/evaluation (in the image)

dashboard (Streamlit, existing, :8501)  kept; moved under a `legacy-dashboard` profile only after parity
```

- `Dockerfile.web`: multi-stage, Node LTS, `next build` with `output: "standalone"`, non-root user,
  healthcheck on a tiny `/api/healthz` route that does not call the API.
- `docker-compose.yml` gains a `web` service (`depends_on: api: service_healthy`,
  `BAZARO_API_ORIGIN=http://api:8000`). `api`, `dashboard`, `pipeline` and `tests` are unchanged.
- Front-end tests run through a Compose service too (`web-tests` under the `tools` profile), so the
  mentor's Docker-only rule covers them.

## 3. Aggregate data: static allowlisted export (Approach A)

Decision: **Approach A**, not new FastAPI endpoints.

Why: the analytics pages then load with no backend at all, which is exactly what an analytics-only
public demo and a sleeping Render API need; the reports are already committed and versioned with the
code; and it adds no public API surface.

Design:

- `scripts/export_web_data.py` (Python, runs as the last pipeline step and in the `tools` container)
  reads the committed reports and writes `apps/web/src/data/*.json` (bundled at build time, not served
  as a raw folder). It uses the **existing Python helpers** (`budget_plan`, `rolling_frame`,
  `segment_frame`) so no logic is duplicated: the campaign-planner curve is precomputed at 1 % steps.
- Explicit field allowlist per output file. Every file carries `schema_version`,
  `report_generated_at` (or `"Not supplied"`), `data_source`, `provenance`, `model_version`,
  `evaluation_period`.
- Rejected fields: `customer_id`, `household_key`, `observation_id`, `campaign_id` row values, any
  feature row, absolute paths. `shap.local_examples` keeps feature names and contributions only, without
  raw values or IDs (owner may relax this for local builds).
- A pytest test fails the build if any forbidden key or a path-like string appears in the export.
- Zod schemas in `apps/web/src/lib/schemas/` validate the export at build time; a malformed report fails
  `next build` instead of rendering `NaN`.

## 4. Backend-for-frontend

| Route | Upstream | Notes |
|---|---|---|
| `GET /api/health` | `GET /health` | 3 s timeout; maps network errors to `unreachable`, slow first response to `waking`; revalidate 15 s |
| `GET /api/models` | `GET /models` | Strips `model_card` paths if the repository is private; revalidate 60 s |
| `POST /api/score/[target]` | `POST /score/{target}` | `target` ∈ {`target_a`, `target_b`} only; Zod-validated body; **1–5 records** (the API allows 1,000); `top_k` ≤ 10; 64 KB body cap; 10 s timeout; never cached; provenance and disclaimer passed through unchanged |

- Upstream origin from server-only `BAZARO_API_ORIGIN`; optional `BAZARO_API_ACCESS_TOKEN` sent as a
  header once the API checks it (needed only for public scoring, decision O-4).
- Error translation: 404/422/503 become typed, user-readable states; tracebacks and upstream paths are
  never forwarded.
- When `BAZARO_API_ORIGIN` is unset (analytics-only public build), these routes return a fixed
  `scoring_unavailable_in_this_build` state and the UI says so.
- Types come from FastAPI's `/openapi.json`: a script generates `src/types/api.gen.ts`, and a test
  compares it with the live document so the contract cannot drift silently. Note: `/models` and
  `/health` currently return untyped dicts, so they appear loosely in OpenAPI. Adding Pydantic response
  models to them is a small backend change (P0-F3).

## 5. Routes and information architecture

Updated on 2026-12-22 for the second round of the redesign: seven menu entries instead of ten, findings as headlines
with one large 3D chart each, tables and rules folded below. No address changed.

Public (marketing layout):

| Route | Purpose |
|---|---|
| `/` | Landing page: hero with a 3D shop, the two targets with provenance, the story in five steps (observe, validate, understand, estimate, decide) with real report numbers, architecture preview, CTA, footer |
| `/methodology` | "The method", one page for the landing page and the workspace, shown inside the workspace's menu. Ten short answers, each with its exact rule folded below: definitions, windows, censoring, purged split, calibration, metrics, explainability, propensity vs uplift, US-data transfer limits, Target B provenance, and the X5 study in its own "external study" section |

Workspace (`/app`, shell with sidebar, header with breadcrumbs, demo label and API status):

| Menu entry | Route | Main content |
|---|---|---|
| Overview | `/app/overview` | One panel per target with separate provenance: a finding, a 3D chart and the goals of the brief; API/model status, data period, propensity-is-not-uplift note |
| Shopping data (EDA) | `/app/data-exploration` | Twelve KPIs on a shop shelf, then eight questions of the data, each a finding with a large 3D chart; 13 more plots folded below; one department filter for all of them (coupon response is for the whole store only) |
| Own-brand model | `/app/target-a` | Goals of the brief, the ranked list, campaign waves, habit or new, what it listens to, premium definitions. Folded: objective, grain, test facts, KPI row, model comparison, decile lift and capture, reliability, segments, campaign waves, rolling origin, premium-definition comparison (validation only), TypeA-concentration panel |
| Plan a campaign | `/app/campaign-planner` | Target-share slider over the precomputed curve: offers selected, observed purchases, hit rate, lift, share of positives, random comparator; fixed caveat "Historical propensity scenario — not a causal estimate of coupon impact." Since 2026-12-22 also one offer at a time (27 categories: ten exported steps each, turned into a curve by the same rule as `budget_plan`, which a test holds equal) and a scenario-estimated margin under values the reader sets (D-31, D-32) |
| Try a score | `/app/scoring` | Scoring playground (§6) |
| Membership model | `/app/target-b` | SYNTHETIC banner first; who joins, when they join and four models as striped 3D charts; generator assumptions, eligibility, scoring days, 90-day horizon, status distribution, signup rate by scoring day, models with bootstrap intervals, recovered drivers, 20 integrity checks, limitations |
| How it works: What drives a score | `/app/explainability` | Global SHAP shares, beeswarm figure, contribution semantics (raw log-odds, not probability points; not causal), one sanitised local example |
| How it works: Data checks | `/app/data-quality` | Source identity, table counts, 23 checks, missingness, lineage diagram (real → canonical → Target A; real households → SYNTHETIC Target B; X5 separate) |
| How it works: System | `/app/system` | Environment, API health, per-target loaded/degraded state, model versions, report build time, retry guidance |
| How it works: The method | `/methodology` | The same page as above |

Not built, on purpose: a separate cross-target "model performance" page. Target A and Target B already
carry full model comparisons on their own pages; a combined page invites ranking a real model against a
simulated one. The overview shows both side by side in separate, labelled panels instead.

## 6. Scoring playground ("Try a score")

- Target switch with provenance text. Loads `/api/models`; builds the form from the model's actual
  feature list and categorical levels, grouped by family prefix (`cust_`, `cc_`, `comm_`, `camp_`,
  `hist_`, `demo_`) with labels from `docs/features/FEATURE_DICTIONARY.md`.
- Starting input: **"Demo feature vector — aggregate medians, not a real household"**, built from the
  per-feature medians in `reports/features/feature_report.json`; categorical fields start empty (scored
  as unknown, and the API's warning is shown). Reset restores it.
- Every field can be cleared; a cleared field is sent as missing and the API's `missing_features` list
  is shown. Nothing is filled in silently.
- Result: calibrated probability, model version, provenance, disclaimer, top reasons as "model
  contributions (raw log-odds)", warnings. Target B results carry the SYNTHETIC banner inside the result
  card so a screenshot cannot lose it.
- No customer-ID search. The real 50-row sample stays out of every web build.

## 7. Security stance

- Local Docker: as today, no auth; ports bound on the laptop.
- Public analytics-only build: no API connection at all.
- Public scoring (only after O-3 and O-4): API not publicly reachable except through the BFF token;
  per-call record cap in the BFF; rate limit per IP in the BFF; generic error texts; `/docs` disabled on
  the public API.
- Headers: `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `frame-ancestors` via CSP;
  a CSP tested against Next.js scripts and WebGL; HSTS only on HTTPS hosts.

## 8. Model artifact route (only if O-3 allows hosting)

Private storage → API fetches the two bundles at start-up → verifies SHA256 against a committed
manifest (`artifacts/models/MANIFEST.json`: file, sha256, scikit-learn and LightGBM versions, model
version) → refuses to load on mismatch and reports `degraded` → frontend shows the degraded state.
Rollback: point the manifest at the previous bundle.

## 9. Backlog

### P0 — correctness, provenance, Docker

| ID | Item |
|---|---|
| P0-F1 | Owner decisions O-1 to O-5 |
| P0-F2 | Fix stale model versions in `MODEL_SPECS` (F-01), with a test |
| P0-F3 | Pydantic response models for `/health` and `/models`; generic `/health` error text |
| P0-F4 | `scripts/export_web_data.py` with allowlist, forbidden-key test, pipeline step |
| P0-F5 | Scaffold `apps/web` (Next 16.4.6, React 19.3.1, TS strict, Tailwind 4, shadcn/Radix), lint, typecheck |
| P0-F6 | `Dockerfile.web`, Compose `web` service and `web-tests`; existing services unchanged |
| P0-F7 | App shell and the eight workspace routes with real data, loading/error/degraded/empty states |
| P0-F8 | BFF and scoring playground against the live API |
| P0-F9 | Keyboard, axe and responsive checks on the key pages |

### P1 — product experience

Landing page with the lazy 3D hero and fallbacks; Excalidraw frontend-architecture and deployment
diagrams; Playwright end-to-end suite and screenshots at seven widths; Lighthouse lab runs; deployment of
the analytics-only demo if approved; README, ARCHITECTURE, DASHBOARD (legacy note), DECISION_LOG,
PROJECT_PROGRESS updates; regenerate `reports/qa/pytest_summary.txt`.

### P2 — optional

Public live scoring (after O-3/O-4); margin scenario calculator with explicit inputs; dark theme;
CSV export of aggregate tables; GitHub Actions CI for both test suites; retiring Streamlit to a profile
after owner acceptance.

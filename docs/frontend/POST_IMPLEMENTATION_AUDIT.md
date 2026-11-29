# Post-implementation audit (Loop 10)

Date: 2026-11-23. Branch `feature/nextjs-frontend`, based on `origin/master` `65d34c2`. Written
as an independent review of the finished work: each question below is answered from evidence
collected in Docker, not from intent.

## 1. Evidence collected

| Check | Command / source | Result |
|---|---|---|
| Python suite | `docker compose --profile tools run --rm tests` | 248 passed |
| Web lint, types, unit tests | `docker compose --profile tools run --rm web-tests` | ESLint clean, TypeScript strict clean, Vitest 98 passed |
| End-to-end | `docker compose --profile tools run --rm web-e2e` | Playwright 55 passed, 0 failed, 0 flaky |
| Accessibility | axe (WCAG 2.2 A/AA rules) on 10 routes, inside the e2e run | no serious or critical violations |
| Responsive | overflow check on 10 routes × 8 widths (1440–320 px) | no page-level horizontal overflow |
| Lighthouse (lab) | `reports/frontend/LIGHTHOUSE_SUMMARY.md` | LCP < 1 s and CLS 0 on all pages; accessibility 100 |
| API smoke test | `scripts/smoke_test_api.py` against the running API | API = local scoring (max difference 0) for 50 + 50 rows |
| Degraded API | API container with no model files + web pointed at it | health "degraded", "model file not found", score 503, analytics 200 |
| Unreachable API | API container stopped | health "unreachable"; analytics unaffected |
| Web image contents | `find` in `bazaro-web:1.0` | no `.joblib`, `.parquet`, `.pkl`, sample CSVs or `.env`; runs as `node`; 48 MB app, 412 MB image |
| Secrets in bundles | `grep` in `.next/static` | neither `api:8000` nor `BAZARO_API_ORIGIN` appears |
| Markdown links | script over README + 50 docs | 0 broken |
| Memory | `docker stats` | web 62 MiB, API 109–124 MiB |

## 2. Review questions

| Question | Answer and evidence |
|---|---|
| Does the web app duplicate model logic that belongs in FastAPI? | No. Scores, calibration and reasons come only from the API; the planner curve is computed by the Python `budget_plan`; the illustrative explanation is produced by the API's own `ScoringModel` in the exporter. |
| Any unsupported claim about real customer data? | No customer lookup exists; the demo vector is labelled "aggregate medians, not a real household"; an e2e test asserts the landing page never says "12 million" or "600 stores". |
| Is Target B's synthetic status unmistakable everywhere? | Yes: title, breadcrumb, nav, banner above the first metric, every KPI note, table captions, charts' badge, inside every Target B score. Unit and e2e tests assert the banner position and its presence in results. |
| Does the planner imply causality? | No. Fixed caveat "Historical propensity scenario — not a causal estimate of coupon impact"; no margin calculator; a Python test asserts the planner export never says "incremental". |
| Can the public build expose private model or licensed information? | The web image is built from `apps/web` only; it contains no bundles or samples (checked). The export validator rejects identifiers, rows, paths and model file names, with injection tests. The analytics-only build makes no API calls. |
| Does it work when artifacts are missing or reloaded? | Missing: degraded state shown truthfully (checked live). Replaced without a matching manifest entry: the API refuses the bundle (unit test). |
| Any endpoint public without protection? | Nothing is deployed. Locally the API has no auth (documented). The BFF caps requests to 5 records, 64 KB, `top_k` ≤ 10, fixed targets, 10 s timeout, never cached. Public live scoring stays disabled (D-28). |
| Does the 3D scene add value or is it decoration? | It is a single, original illustration of the product idea (basket → outcome window → signals) on the landing page only. It is optional: SVG fallback first, never behind text, never on workspace routes (e2e asserts no `WebGLRenderer` in workspace bundles). |
| Does it work without WebGL / with reduced motion? | Yes: e2e runs with WebGL disabled and with reduced motion; both keep the fallback with no errors. Pages are server-rendered, so content and links are present before JavaScript runs. |
| Keyboard, screen reader, mobile, contrast? | Skip link, `aria-current`, drawer focus trap and focus return, labelled form fields with error summary, chart summaries and data tables, contrast pairs enforced by a unit test; axe clean on 10 routes. Manual screen-reader testing with NVDA/VoiceOver was **not** done. |
| Are the charts truthful? | Every chart is drawn from the validated export, has a title, definition, source, provenance and a data table; axes start at zero except two rolling-origin charts whose domain is stated on the axis. |
| Loading, error, empty states complete? | Skeletons with reserved height, not-configured, unreachable, waking, degraded, model-unavailable, invalid-input and upstream-error states, each tested. An unused `EmptyState` component was removed. |
| Duplicate dependencies or components? | One UI primitive family (Radix), one chart library (Recharts), one animation library (Motion), no Drei. |
| Dead or obsolete files? | None found in `apps/web`; generated files (`src/data/generated`, `src/types/api.gen.ts`) are checked by currency tests. |
| Is the Streamlit transition documented? | Yes: `docs/dashboard/DASHBOARD.md` marks it legacy; it still runs (healthy) beside the web app. |
| Are the deployment instructions reproducible? | Local Docker steps were run as written (with port overrides on this machine). Public deployment is prepared, not executed. |
| Does the README reflect the latest tests and features? | Yes: web routes, ports, test commands, eleven pipeline steps; current counts are in `reports/qa/`. |

## 3. Issues found during the audit and how they were resolved

| Issue | Found by | Resolution |
|---|---|---|
| Stale API model versions (1.1 / 1.0) | start audit | checksummed manifest; API reports 2.0 verified |
| Composite primary key broke the export schema | `next build` (Zod) | exporter joins composite keys |
| Wordmark accessible name did not contain its visible text | axe | name now equals the visible text |
| Planner slider had no accessible name | axe + e2e | name moved to the slider thumb |
| Drawer did not return focus to its button | e2e | `returnFocus` on the sheet |
| COOP header logged errors over plain HTTP | e2e console check | COOP only on HTTPS builds |
| Phone overflow (inline code paths, a button, grid columns, the status row) | e2e at 320–430 px | wrapping rules and explicit `minmax(0,1fr)` columns |
| Layout shift 0.11 on workspace pages | Lighthouse | header layout that cannot wrap on status change; reserved status-panel height |
| Target A blocking time 1.33 s on mobile | Lighthouse | charts mount only near the viewport (0.53 s) |
| API contract snapshot depended on test order | full pytest run | union members sorted when the snapshot is generated |
| Feature definitions said "NaN" | e2e value check | export reads "missing" |

## 4. Open items

See `REMAINING_IMPROVEMENTS.md` (prioritised) and the owner decisions in `RELEASE_CHECKLIST.md`.

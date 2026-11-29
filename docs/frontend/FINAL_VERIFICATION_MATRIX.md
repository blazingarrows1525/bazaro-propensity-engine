# Final verification matrix

Every row below was produced on 2026-11-26 by running the command on the final code of branch
`audit/frontend-reverse-engineering` (based on `master` `9397d71`), in Docker unless stated. The run
logs are summarised in `POST_FIX_INDEPENDENT_AUDIT.md`. **NOT RUN** marks anything not executed.

## Commands and results

| # | Check | Command (from the repo root) | Result |
|---|---|---|---|
| 1 | Lint | `docker compose --profile tools run --rm web-tests` (`npm run check`) | clean |
| 2 | TypeScript strict | same (`next typegen && tsc --noEmit`) | clean |
| 3 | Unit tests | same (Vitest) | **124 passed** (12 files) |
| 4 | Full-data build | Docker `web` image build | success |
| 5 | Public build + scan | Docker `web-public` image build (`npm run build:public`) | **OK — 788 markers, none found** |
| 6 | Scanner negative test | full-data build scanned as public (clean Linux container) | **exit 1, 6,118 hits** (fails as intended) |
| 7 | E2E (local + public, a11y, 10 widths, text 200 %, regressions, resilience "healthy") | `docker compose --profile tools --profile public-preview run --rm web-e2e` | **90 passed**, 3 skipped (scenario-only), 0 failed |
| 8 | Fault scenarios | `e2e/resilience.spec.ts` with `SCENARIO=api-down \| model-missing \| checksum-mismatch`, plus a slow-start poll | **all passed** (`audit/RESILIENCE_TEST_REPORT.md`) |
| 9 | Python suite | `docker compose --profile tools run --rm tests` | **248 passed** |
| 10 | Services | `docker compose ps` after `up --wait` | api, dashboard, web, web-public **healthy** |
| 11 | Streamlit still runs | `dashboard` service healthy | yes |
| 12 | Dependency audit | `npm audit` in the web test image | **0 vulnerabilities** (670 packages) |
| 13 | Lighthouse (lab) | Lighthouse 13.6.0 in Docker, 9 pages | Perf 90–100, A11y 100, LCP ≤ 0.91 s, CLS 0 (`audit/PERFORMANCE_AUDIT.md`) |
| 14 | Route JS sizes | Playwright measurement, 2 builds × 2 widths × 10 routes | `reports/frontend/route_js_2026-11-26.tsv` |
| 15 | CI simulation, web job | clean export of the tree, `node:26.13.1` container: lint, typecheck, test, full build, public build + scan, `npm audit --omit=dev --audit-level=high` | all green |
| 16 | CI simulation, python job | clean export, `bazaro-pipeline:1.0`, no data or models present | **234 passed, 14 skipped** |
| 17 | CI on GitHub | `.github/workflows/ci.yml` | **NOT RUN**: the branch has not been pushed (needs owner approval) |
| 18 | PDF guide | `python -I scripts/build_docs_pdf.py` | 17 pages; every page rendered to PNG and inspected; layout defects fixed and re-inspected |
| 19 | PDF demo | same | 4 pages; inspected |
| 20 | Change-set review | `git diff`, untracked files, secret and path grep | no secrets, no machine paths, no data or model files |
| 21 | Manual screen-reader pass | NVDA, VoiceOver | **NOT RUN** (cannot be automated; F-01) |
| 22 | Container image scan | Trivy or Docker Scout | **NOT RUN** (not installed; F-08) |

## Acceptance criteria (brief §19)

### P0 — must pass

| Criterion | Evidence | Status |
|---|---|---|
| No confirmed P0 frontend or data-exposure bug open | `audit/INITIAL_RISK_REGISTER.md`, `BUG_FIX_REGISTER.md`: no P0 found | ✅ |
| All routes render; direct navigation works | rows 7 and 10; deep-link and back/forward test | ✅ |
| Target A and B separate and correctly labelled | e2e provenance tests (both builds); separate panels; SYNTHETIC above the first metric | ✅ |
| Public build fail-closed by default | rows 5, 6; `deployment.test.ts` | ✅ |
| No raw data, IDs, model bundle or secret in public output | rows 5, 6, 20; production path probes (`audit/DATA_EXPOSURE_AUDIT.md`) | ✅ |
| API/BFF validation and timeout paths work | unit (route, BFF, upstream injection) + row 8 | ✅ |
| API down or missing model → no fake score | row 8 (api-down, model-missing, checksum-mismatch) | ✅ |
| All critical interactions work | e2e: navigation, drawer, planner, scoring, offline, stale response | ✅ |
| Docker build and runtime work | rows 4, 5, 10 | ✅ |
| Final suites pass or have documented blockers | rows 1–16 pass; 17, 21, 22 documented | ✅ |
| PDF guide exists, opens, visually inspected | row 18 | ✅ |
| Demo script follows the actual UI | labels checked against components and e2e selectors; row 19 | ✅ |

### P1 — strongly expected

| Criterion | Evidence | Status |
|---|---|---|
| WCAG 2.2 AA automated: no serious or critical | axe on 10 routes × 2 builds | ✅ |
| Keyboard navigation on core pages | focus-indicator, skip-link, drawer, slider, form tests | ✅ |
| Manual screen-reader test documented | documented as **not done**, with a script (`audit/ACCESSIBILITY_AUDIT.md` §5) | ✅ (documented) |
| Responsive 320–1920 px | 10 widths × 10 routes | ✅ |
| Lighthouse and bundle metrics documented | rows 13, 14 | ✅ |
| CI runs safe tests on PRs | workflow added and simulated; first GitHub run pending a push | ⚠️ pending owner push |
| Security and dependency audit recorded | `audit/SECURITY_AUDIT.md`, `audit/DEPENDENCY_AUDIT.md` | ✅ |
| Failure injection completed | row 8 + `audit/RESILIENCE_TEST_REPORT.md` (19 cases) | ✅ |
| Post-fix independent audit | `POST_FIX_INDEPENDENT_AUDIT.md` | ✅ |

### P2 — optional

| Criterion | Status |
|---|---|
| Additional motion or visual polish | not needed; no visual defect found at normal sizes |
| Advanced visual regression service | not added (F-04) |
| Additional observability | not added |
| Optional documentation | design-system drift fixed; research ledger and design rationale added |

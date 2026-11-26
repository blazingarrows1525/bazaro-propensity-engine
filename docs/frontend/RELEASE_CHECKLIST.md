# Release checklist — web app v1 (local Docker)

Status as verified on 2026-11-23. `[x]` = checked with evidence in POST_IMPLEMENTATION_AUDIT.md;
`[ ]` = not done or needs the owner.

## Product and UI
- [x] Landing page and methodology page complete
- [x] Workspace shell responsive (sidebar ≥ 1024 px, drawer below)
- [x] All eight workspace routes render real content
- [x] Target A and Target B kept separate; no combined score or leaderboard
- [x] REAL / SYNTHETIC / EXTERNAL STUDY labels in text
- [x] Target A premium-definition uncertainty (D-23) stated
- [x] Target B synthetic limitations visible
- [x] X5 uplift shown only as an external study
- [x] Campaign planner makes no causal or margin claim
- [x] Every chart has a data table
- [x] 3D hero has an SVG fallback, reduced-motion, small-screen and no-WebGL handling

## Data and API
- [x] Export uses explicit allowlists; privacy tests reject identifiers, rows, paths, model files
- [x] Zod validates every export document at build
- [x] API responses typed (Pydantic) and the contract is checked from both sides
- [x] Model versions come from the checksummed manifest (2.0, verified)
- [x] BFF: server-only origin, fixed target allowlist, payload and record caps, timeouts, no-store
- [x] API-unavailable, degraded and not-configured states verified live
- [x] Demo vector is aggregate medians and labelled as not a real household
- [x] No public build contains the 50-row samples or model bundles

## Engineering
- [x] `next build` (in Docker) passes
- [x] TypeScript strict, ESLint, Vitest (124), Playwright (90) pass in Docker (audit 2026-11-26)
- [x] axe: no serious or critical violations on 10 routes
- [x] Responsive checks at 8 widths; screenshots in `docs/frontend/screenshots/` (1440 and 390 px)
- [x] Docker web image builds; Compose starts web beside api and dashboard
- [x] Analytics pages work with the API unavailable
- [x] Python pipeline tests pass in Docker (248)
- [x] Streamlit still runs
- [ ] Manual screen-reader test (P1); script in `audit/ACCESSIBILITY_AUDIT.md` §5
- [~] CI pipeline: `.github/workflows/ci.yml` added and simulated locally; first GitHub run pending a push

## Security and deployment
- [x] No secrets or API origin in browser bundles
- [x] No licensed raw data or model bundle in the web image
- [x] Security headers set and tested (CSP, nosniff, referrer, frame, permissions; HSTS/COOP on HTTPS builds)
- [x] Public live scoring disabled
- [x] Public build withholds dataset-derived results; the output scan fails the build on any export value
- [x] Deployed to Vercel and verified: https://bazaro-propensity-engine-web.vercel.app (POST_DEPLOYMENT_AUDIT.md)
- [ ] Owner: Vercel AI-training opt-out; consider removing committed samples from Git
- [x] O-2 decided by the owner: Vercel Hobby, personal non-commercial use (DEPLOYMENT_DECISIONS.md)
- [ ] O-3 / written permission to publish dataset-derived results (PUBLICATION_PERMISSION_REVIEW.md)
- [ ] Owner decision D-23 (premium definition)
- [x] Real Git author identity configured (O-5)

## Documentation
- [x] README, ARCHITECTURE, API, DASHBOARD (legacy), DECISION_LOG (D-25–D-28), PROJECT_PROGRESS updated
- [x] Frontend docs: start audit, implementation architecture, ADRs, design system, runbook, progress, audit, improvements
- [x] Excalidraw scenes for the frontend architecture and deployment topology
- [x] Test counts current (`reports/qa/pytest_summary.txt`, `reports/qa/web_test_summary.txt`)

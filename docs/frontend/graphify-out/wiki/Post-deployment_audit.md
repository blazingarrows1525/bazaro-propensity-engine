# Post-deployment audit

> 23 nodes · cohesion 0.12

## Key Concepts

- **Post-deployment audit: public website on Vercel** (16 connections) — `docs/frontend/POST_DEPLOYMENT_AUDIT.md`
- **Independent review (self-review by the same agent)** (9 connections) — `docs/frontend/POST_DEPLOYMENT_AUDIT.md`
- **Release path as run** (6 connections) — `docs/frontend/POST_DEPLOYMENT_AUDIT.md`
- **Public build fail-closed by default** (4 connections) — `docs/frontend/FINAL_VERIFICATION_MATRIX.md`
- **Public build and output scan (788 markers, none found)** (4 connections) — `docs/frontend/FINAL_VERIFICATION_MATRIX.md`
- **Unauthenticated production checks** (4 connections) — `docs/frontend/POST_DEPLOYMENT_AUDIT.md`
- **Vercel production deployment bazaro-propensity-engine-web (Hobby)** (4 connections) — `docs/frontend/POST_DEPLOYMENT_AUDIT.md`
- **P0 acceptance criteria (brief section 19)** (3 connections) — `docs/frontend/FINAL_VERIFICATION_MATRIX.md`
- **Security headers (CSP, HSTS, COOP, nosniff, X-Frame-Options DENY)** (3 connections) — `docs/frontend/POST_DEPLOYMENT_AUDIT.md`
- **Scanner negative test (full-data build fails, 6,118 hits)** (2 connections) — `docs/frontend/FINAL_VERIFICATION_MATRIX.md`
- **Target A and B separate and correctly labelled** (2 connections) — `docs/frontend/FINAL_VERIFICATION_MATRIX.md`
- **Search indexing off (robots disallow, X-Robots-Tag noindex)** (2 connections) — `docs/frontend/POST_DEPLOYMENT_AUDIT.md`
- **P2 Vercel Node 24.x setting ignored for engines Node 26.x** (2 connections) — `docs/frontend/POST_DEPLOYMENT_AUDIT.md`
- **P2 Temporary preview share link** (2 connections) — `docs/frontend/POST_DEPLOYMENT_AUDIT.md`
- **PR #2 merged to master (merge commit 8c5c742)** (2 connections) — `docs/frontend/POST_DEPLOYMENT_AUDIT.md`
- **Preview QA on protected deployment (0 /api/ and 0 cross-origin requests)** (2 connections) — `docs/frontend/POST_DEPLOYMENT_AUDIT.md`
- **Incident: API-triggered branch deployment targeted production** (2 connections) — `docs/frontend/POST_DEPLOYMENT_AUDIT.md`
- **Vercel Authentication on per-deployment URLs** (2 connections) — `docs/frontend/POST_DEPLOYMENT_AUDIT.md`
- **Public demo mode: results withheld, live scoring disabled, no API** (2 connections) — `docs/frontend/POST_DEPLOYMENT_AUDIT.md`
- **Independence in procedure (same agent, everything re-run)** (2 connections) — `docs/frontend/POST_FIX_INDEPENDENT_AUDIT.md`
- **COOP header only on HTTPS builds** (2 connections) — `docs/frontend/POST_IMPLEMENTATION_AUDIT.md`
- **Export allowlists with privacy tests and Zod validation** (2 connections) — `docs/frontend/RELEASE_CHECKLIST.md`
- **Rollback procedure (promote previous, revert merge, pause project)** (1 connections) — `docs/frontend/POST_DEPLOYMENT_AUDIT.md`

## Relationships

- [Open issues and CI](Open_issues_and_CI.md) (5 shared connections)
- [Verification and performance](Verification_and_performance.md) (4 shared connections)
- [Release checklist, Loop 10 review](Release_checklist,_Loop_10_review.md) (3 shared connections)
- [Deployment and publication](Deployment_and_publication.md) (2 shared connections)
- [Bug-fix register](Bug-fix_register.md) (2 shared connections)
- [API proxy and contract](API_proxy_and_contract.md) (1 shared connections)
- [Project README (introduction)](Project_README_introduction.md) (1 shared connections)
- [README: services and routes](README-_services_and_routes.md) (1 shared connections)
- [Static export approach](Static_export_approach.md) (1 shared connections)

## Source Files

- `docs/frontend/FINAL_VERIFICATION_MATRIX.md`
- `docs/frontend/POST_DEPLOYMENT_AUDIT.md`
- `docs/frontend/POST_FIX_INDEPENDENT_AUDIT.md`
- `docs/frontend/POST_IMPLEMENTATION_AUDIT.md`
- `docs/frontend/RELEASE_CHECKLIST.md`

## Audit Trail

- EXTRACTED: 41 (82%)
- INFERRED: 9 (18%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*
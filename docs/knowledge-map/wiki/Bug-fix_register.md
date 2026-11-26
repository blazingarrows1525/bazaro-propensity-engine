# Bug-fix register

> 21 nodes · cohesion 0.13

## Key Concepts

- **BUG-05 /api/health and /api/models returned 200 for errors** (8 connections) — `docs/frontend/BUG_FIX_REGISTER.md`
- **Baseline (08238bf) vs final comparison** (8 connections) — `docs/frontend/POST_FIX_INDEPENDENT_AUDIT.md`
- **BUG-08 No CI** (7 connections) — `docs/frontend/BUG_FIX_REGISTER.md`
- **Playwright reproduction probes R1-R11** (7 connections) — `docs/frontend/BUG_FIX_REGISTER.md`
- **BUG-02 Duplicate /api/health requests and timers** (6 connections) — `docs/frontend/BUG_FIX_REGISTER.md`
- **CI workflow .github/workflows/ci.yml (web, python, public jobs)** (6 connections) — `docs/frontend/BUG_FIX_REGISTER.md`
- **F-02 First CI run on GitHub** (6 connections) — `docs/frontend/OPEN_ISSUES_AND_NEXT_STEPS.md`
- **NOT RUN checks: GitHub CI, manual screen reader, image scan** (5 connections) — `docs/frontend/FINAL_VERIFICATION_MATRIX.md`
- **BUG-03 Stale score shown after model switch or Reset** (4 connections) — `docs/frontend/BUG_FIX_REGISTER.md`
- **BUG-04 Offline browser reported as API unreachable** (4 connections) — `docs/frontend/BUG_FIX_REGISTER.md`
- **BUG-06 /api/score buffered whole body before 64 KB cap** (4 connections) — `docs/frontend/BUG_FIX_REGISTER.md`
- **BUG-12 Stale cached /api/models success after API went down** (4 connections) — `docs/frontend/BUG_FIX_REGISTER.md`
- **e2e/public.spec.ts public-build tests** (3 connections) — `docs/frontend/BUG_FIX_REGISTER.md`
- **CI simulation on a clean export (web and python jobs)** (3 connections) — `docs/frontend/FINAL_VERIFICATION_MATRIX.md`
- **httpStatusFor() shared HTTP status mapping** (2 connections) — `docs/frontend/BUG_FIX_REGISTER.md`
- **Shared module-level health store (useSyncExternalStore)** (2 connections) — `docs/frontend/BUG_FIX_REGISTER.md`
- **Docker gate on release commit (Vitest 105, Playwright 57, pytest 248)** (2 connections) — `docs/frontend/POST_DEPLOYMENT_AUDIT.md`
- **P2 /api/health and /api/models 200 vs /api/score 503** (2 connections) — `docs/frontend/POST_DEPLOYMENT_AUDIT.md`
- **BFF caps: 5 records, 64 KB, top_k up to 10, 10 s timeout, no cache** (2 connections) — `docs/frontend/POST_IMPLEMENTATION_AUDIT.md`
- **Degraded and unreachable API checks** (2 connections) — `docs/frontend/POST_IMPLEMENTATION_AUDIT.md`
- **GitHub Actions running tests on every pull request** (2 connections) — `docs/frontend/REMAINING_IMPROVEMENTS.md`

## Relationships

- [End-to-end and responsive tests](End-to-end_and_responsive_tests.md) (10 shared connections)
- [Initial risk register](Initial_risk_register.md) (4 shared connections)
- [Open issues and CI](Open_issues_and_CI.md) (4 shared connections)
- [Verification and performance](Verification_and_performance.md) (4 shared connections)
- [Release checklist, Loop 10 review](Release_checklist,_Loop_10_review.md) (3 shared connections)
- [API proxy and contract](API_proxy_and_contract.md) (2 shared connections)
- [Accessibility audit](Accessibility_audit.md) (2 shared connections)
- [Post-deployment audit](Post-deployment_audit.md) (2 shared connections)
- [Design recommendations](Design_recommendations.md) (1 shared connections)
- [Security and dependency audits](Security_and_dependency_audits.md) (1 shared connections)

## Source Files

- `docs/frontend/BUG_FIX_REGISTER.md`
- `docs/frontend/FINAL_VERIFICATION_MATRIX.md`
- `docs/frontend/OPEN_ISSUES_AND_NEXT_STEPS.md`
- `docs/frontend/POST_DEPLOYMENT_AUDIT.md`
- `docs/frontend/POST_FIX_INDEPENDENT_AUDIT.md`
- `docs/frontend/POST_IMPLEMENTATION_AUDIT.md`
- `docs/frontend/REMAINING_IMPROVEMENTS.md`

## Audit Trail

- EXTRACTED: 45 (74%)
- INFERRED: 16 (26%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*
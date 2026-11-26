# Initial risk register

> 33 nodes · cohesion 0.09

## Key Concepts

- **Initial Risk and Issue Register (Phases 0-2)** (57 connections) — `docs/frontend/audit/INITIAL_RISK_REGISTER.md`
- **BUG-02: Two /api/health requests on load and two timers on the System page; a slow older reply cou** (9 connections) — `docs/frontend/BUG_FIX_REGISTER.md`
- **ADR-08: Content Security Policy with 'unsafe-inline' scripts, no nonce** (8 connections) — `docs/frontend/FRONTEND_ADR.md`
- **BUG-12: After the API went down, /api/models could still serve the old cached "available" metadata** (8 connections) — `docs/frontend/BUG_FIX_REGISTER.md`
- **BUG-03: A score that arrived after switching model or pressing Reset appeared under the newly sele** (8 connections) — `docs/frontend/BUG_FIX_REGISTER.md`
- **BUG-10: Dockerfile.web ENV had lost its line continuations** (5 connections) — `docs/frontend/BUG_FIX_REGISTER.md`
- **BUG-08: No CI** (5 connections) — `docs/frontend/BUG_FIX_REGISTER.md`
- **api.spec.ts** (4 connections) — `apps/web/e2e/api.spec.ts`
- **BUG-03 Stale score shown after model switch** (4 connections) — `docs/frontend/audit/INITIAL_RISK_REGISTER.md`
- **ADR-08 CSP with 'unsafe-inline' and static pages** (3 connections) — `docs/frontend/audit/FRONTEND_RESEARCH_LEDGER.md`
- **BUG-02 Health polled once per widget** (3 connections) — `docs/frontend/audit/INITIAL_RISK_REGISTER.md`
- **BUG-08 No CI workflows** (3 connections) — `docs/frontend/audit/INITIAL_RISK_REGISTER.md`
- **BUG-12 Stale cached model metadata after failure** (3 connections) — `docs/frontend/audit/INITIAL_RISK_REGISTER.md`
- **R-03 Preview share link (verified expired)** (3 connections) — `docs/frontend/audit/INITIAL_RISK_REGISTER.md`
- **R-04 CSP allows 'unsafe-inline'** (3 connections) — `docs/frontend/audit/INITIAL_RISK_REGISTER.md`
- **R-05 Throttled-mobile TBT 370-620 ms** (3 connections) — `docs/frontend/audit/INITIAL_RISK_REGISTER.md`
- **R-06 ESLint deprecation notice (supply chain)** (3 connections) — `docs/frontend/audit/INITIAL_RISK_REGISTER.md`
- **R-04: Security design: CSP allows 'unsafe-inline' scripts and styles (ADR-08)** (3 connections) — `docs/frontend/audit/INITIAL_RISK_REGISTER.md`
- **npm audit: 0 vulnerabilities in 670 packages** (2 connections) — `docs/frontend/audit/DEPENDENCY_AUDIT.md`
- **Next.js Content Security Policy guide** (2 connections) — `docs/frontend/audit/FRONTEND_RESEARCH_LEDGER.md`
- **Vercel preview sharing and deployment protection docs** (2 connections) — `docs/frontend/audit/FRONTEND_RESEARCH_LEDGER.md`
- **web.dev Web Vitals and lab vs field data** (2 connections) — `docs/frontend/audit/FRONTEND_RESEARCH_LEDGER.md`
- **BUG-10 Dockerfile.web ENV lost line continuations** (2 connections) — `docs/frontend/audit/INITIAL_RISK_REGISTER.md`
- **R-02 Vercel Hobby AI-training opt-out unverifiable via API** (2 connections) — `docs/frontend/audit/INITIAL_RISK_REGISTER.md`
- **BUG-03 stale result after switching model** (2 connections) — `docs/frontend/audit/RESILIENCE_TEST_REPORT.md`
- *... and 8 more nodes in this community*

## Relationships

- [End-to-end and responsive tests](End-to-end_and_responsive_tests.md) (12 shared connections)
- [Accessibility audit](Accessibility_audit.md) (8 shared connections)
- [API proxy and contract](API_proxy_and_contract.md) (8 shared connections)
- [Design recommendations](Design_recommendations.md) (5 shared connections)
- [Open issues and CI](Open_issues_and_CI.md) (4 shared connections)
- [Resilience and fault injection](Resilience_and_fault_injection.md) (4 shared connections)
- [Bug-fix register](Bug-fix_register.md) (4 shared connections)
- [App shell and file inventory](App_shell_and_file_inventory.md) (4 shared connections)
- [Data exposure audit](Data_exposure_audit.md) (3 shared connections)
- [3D hero and WebGL probe](3D_hero_and_WebGL_probe.md) (3 shared connections)
- [Security and dependency audits](Security_and_dependency_audits.md) (2 shared connections)
- [Verification and performance](Verification_and_performance.md) (2 shared connections)

## Source Files

- `apps/web/e2e/api.spec.ts`
- `docs/frontend/BUG_FIX_REGISTER.md`
- `docs/frontend/FRONTEND_ADR.md`
- `docs/frontend/audit/DEPENDENCY_AUDIT.md`
- `docs/frontend/audit/FRONTEND_RESEARCH_LEDGER.md`
- `docs/frontend/audit/INITIAL_RISK_REGISTER.md`
- `docs/frontend/audit/RESILIENCE_TEST_REPORT.md`
- `docs/frontend/audit/SECURITY_AUDIT.md`

## Audit Trail

- EXTRACTED: 111 (96%)
- INFERRED: 5 (4%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*
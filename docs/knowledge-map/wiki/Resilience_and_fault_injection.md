# Resilience and fault injection

> 19 nodes · cohesion 0.12

## Key Concepts

- **Resilience and failure-injection report (Phase 8)** (30 connections) — `docs/frontend/audit/RESILIENCE_TEST_REPORT.md`
- **resilience.spec.ts** (6 connections) — `apps/web/e2e/resilience.spec.ts`
- **OWASP Top 10:2025 mapping** (6 connections) — `docs/frontend/audit/SECURITY_AUDIT.md`
- **BUG-12 stale cached metadata after a failure** (3 connections) — `docs/frontend/audit/RESILIENCE_TEST_REPORT.md`
- **Three-layer failure injection (containers, browser, unit upstream)** (3 connections) — `docs/frontend/audit/RESILIENCE_TEST_REPORT.md`
- **BUG-05 status-code consistency across BFF routes** (3 connections) — `docs/frontend/audit/SECURITY_AUDIT.md`
- **e2e/resilience.spec.ts SCENARIO fault injection** (3 connections) — `docs/frontend/BUG_FIX_REGISTER.md`
- **Data flow: aggregate export to the screen (Zod-validated at build)** (2 connections) — `docs/frontend/audit/FRONTEND_FILE_INVENTORY.md`
- **Model checksum mismatch against MANIFEST.json** (2 connections) — `docs/frontend/audit/RESILIENCE_TEST_REPORT.md`
- **Degraded health state (never false healthy)** (2 connections) — `docs/frontend/audit/RESILIENCE_TEST_REPORT.md`
- **BFF 15 s health cache with ?fresh=1 bypass** (2 connections) — `docs/frontend/audit/RESILIENCE_TEST_REPORT.md`
- **Model bundle SHA-256 integrity check (A08)** (2 connections) — `docs/frontend/audit/SECURITY_AUDIT.md`
- **sanitise() error text path stripping** (2 connections) — `docs/frontend/audit/SECURITY_AUDIT.md`
- **api-down scenario yields 504 via DNS timeout, not 502** (2 connections) — `docs/frontend/POST_FIX_INDEPENDENT_AUDIT.md`
- **analyticsStillWork()** (1 connections) — `apps/web/e2e/resilience.spec.ts`
- **noUncaught()** (1 connections) — `apps/web/e2e/resilience.spec.ts`
- **only()** (1 connections) — `apps/web/e2e/resilience.spec.ts`
- **504 vs 502 when the API container is stopped** (1 connections) — `docs/frontend/audit/RESILIENCE_TEST_REPORT.md`
- **Resilience acceptance criteria (brief §12)** (1 connections) — `docs/frontend/audit/RESILIENCE_TEST_REPORT.md`

## Relationships

- [API proxy and contract](API_proxy_and_contract.md) (5 shared connections)
- [Verification and performance](Verification_and_performance.md) (4 shared connections)
- [App shell and file inventory](App_shell_and_file_inventory.md) (4 shared connections)
- [Initial risk register](Initial_risk_register.md) (4 shared connections)
- [End-to-end and responsive tests](End-to-end_and_responsive_tests.md) (3 shared connections)
- [Design recommendations](Design_recommendations.md) (2 shared connections)
- [API manifest tests](API_manifest_tests.md) (2 shared connections)
- [Loop 0 audits and runbook](Loop_0_audits_and_runbook.md) (2 shared connections)
- [Repository baseline and trust boundaries](Repository_baseline_and_trust_boundaries.md) (2 shared connections)
- [Owner decisions and hosting (Loop 1)](Owner_decisions_and_hosting_Loop_1.md) (1 shared connections)
- [Guide and demo script](Guide_and_demo_script.md) (1 shared connections)
- [Web export schema](Web_export_schema.md) (1 shared connections)

## Source Files

- `apps/web/e2e/resilience.spec.ts`
- `docs/frontend/BUG_FIX_REGISTER.md`
- `docs/frontend/POST_FIX_INDEPENDENT_AUDIT.md`
- `docs/frontend/audit/FRONTEND_FILE_INVENTORY.md`
- `docs/frontend/audit/RESILIENCE_TEST_REPORT.md`
- `docs/frontend/audit/SECURITY_AUDIT.md`

## Audit Trail

- EXTRACTED: 45 (87%)
- INFERRED: 7 (13%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*
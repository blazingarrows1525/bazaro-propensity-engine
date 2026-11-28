# API proxy and contract

> 74 nodes · cohesion 0.06

## Key Concepts

- **server.ts** (35 connections) — `apps/web/src/lib/api/server.ts`
- **api.ts** (31 connections) — `apps/web/src/lib/schemas/api.ts`
- **Security audit: frontend and BFF (Phase 7)** (28 connections) — `docs/frontend/audit/SECURITY_AUDIT.md`
- **BUG-05: /api/health and /api/models returned 200 for not_configured, unreachable and waking, while** (18 connections) — `docs/frontend/BUG_FIX_REGISTER.md`
- **[target]/route.ts** (17 connections) — `apps/web/src/app/api/score/[target]/route.ts`
- **server.test.ts** (15 connections) — `apps/web/src/lib/api/server.test.ts`
- **bff-status.test.ts** (14 connections) — `apps/web/src/app/api/bff-status.test.ts`
- **api.contract.test.ts** (14 connections) — `apps/web/src/lib/schemas/api.contract.test.ts`
- **BUG-06: /api/score buffered the whole body before applying the 64 KB cap when Content-Length was a** (12 connections) — `docs/frontend/BUG_FIX_REGISTER.md`
- **POST()** (9 connections) — `apps/web/src/app/api/score/[target]/route.ts`
- **getHealth()** (8 connections) — `apps/web/src/lib/api/server.ts`
- **score()** (8 connections) — `apps/web/src/lib/api/server.ts`
- **getModels()** (7 connections) — `apps/web/src/lib/api/server.ts`
- **httpStatusFor()** (7 connections) — `apps/web/src/lib/api/server.ts`
- **sanitise()** (7 connections) — `apps/web/src/lib/api/server.ts`
- **translateStatus()** (7 connections) — `apps/web/src/lib/api/server.ts`
- **health/route.ts** (6 connections) — `apps/web/src/app/api/health/route.ts`
- **models/route.ts** (6 connections) — `apps/web/src/app/api/models/route.ts`
- **call()** (6 connections) — `apps/web/src/lib/api/server.ts`
- **err()** (6 connections) — `apps/web/src/lib/api/server.ts`
- **GET()** (4 connections) — `apps/web/src/app/api/health/route.ts`
- **GET()** (4 connections) — `apps/web/src/app/api/models/route.ts`
- **readBounded()** (4 connections) — `apps/web/src/app/api/score/[target]/route.ts`
- **route.test.ts** (4 connections) — `apps/web/src/app/api/score/[target]/route.test.ts`
- **apiOrigin()** (4 connections) — `apps/web/src/lib/api/server.ts`
- *... and 49 more nodes in this community*

## Relationships

- [End-to-end and responsive tests](End-to-end_and_responsive_tests.md) (11 shared connections)
- [Initial risk register](Initial_risk_register.md) (8 shared connections)
- [Scoring playground](Scoring_playground.md) (6 shared connections)
- [Resilience and fault injection](Resilience_and_fault_injection.md) (5 shared connections)
- [App shell and file inventory](App_shell_and_file_inventory.md) (4 shared connections)
- [Design system and System page](Design_system_and_System_page.md) (4 shared connections)
- [Accessibility audit](Accessibility_audit.md) (4 shared connections)
- [Open issues and CI](Open_issues_and_CI.md) (3 shared connections)
- [Data exposure audit](Data_exposure_audit.md) (2 shared connections)
- [Design recommendations](Design_recommendations.md) (2 shared connections)
- [Guide and demo script](Guide_and_demo_script.md) (2 shared connections)
- [Security and dependency audits](Security_and_dependency_audits.md) (2 shared connections)

## Source Files

- `apps/web/src/app/api/bff-status.test.ts`
- `apps/web/src/app/api/health/route.ts`
- `apps/web/src/app/api/models/route.ts`
- `apps/web/src/app/api/score/[target]/route.test.ts`
- `apps/web/src/app/api/score/[target]/route.ts`
- `apps/web/src/lib/api/server.test.ts`
- `apps/web/src/lib/api/server.ts`
- `apps/web/src/lib/schemas/api.contract.test.ts`
- `apps/web/src/lib/schemas/api.ts`
- `docs/frontend/BUG_FIX_REGISTER.md`
- `docs/frontend/audit/FRONTEND_RESEARCH_LEDGER.md`
- `docs/frontend/audit/INITIAL_RISK_REGISTER.md`
- `docs/frontend/audit/SECURITY_AUDIT.md`

## Audit Trail

- EXTRACTED: 218 (99%)
- INFERRED: 3 (1%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*
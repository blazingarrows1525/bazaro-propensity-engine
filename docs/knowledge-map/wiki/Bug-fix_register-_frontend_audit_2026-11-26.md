# Bug-fix register: frontend audit 2026-11-26

> God node · 66 connections · `docs/frontend/BUG_FIX_REGISTER.md`

**Community:** [End-to-end and responsive tests](End-to-end_and_responsive_tests.md)

## Connections by Relation

### contains
- BUG-05: /api/health and /api/models returned 200 for not_configured, unreachable and waking, while `EXTRACTED`
- BUG-01: Planner number field: deleting "10" and typing "25" gave 100 `EXTRACTED`
- BUG-04: An offline browser was reported as "API unreachable" `EXTRACTED`
- BUG-13: Text resized to 200 % (WCAG 1.4.4): 8 of 10 routes scrolled sideways at 1280 px (page 1303 `EXTRACTED`
- BUG-06: /api/score buffered the whole body before applying the 64 KB cap when Content-Length was a `EXTRACTED`
- BUG-02: Two /api/health requests on load and two timers on the System page; a slow older reply cou `EXTRACTED`
- BUG-07: The WebGL support probe kept a live GPU context `EXTRACTED`
- BUG-09: .env.example listed one of five settings `EXTRACTED`
- BUG-03: A score that arrived after switching model or pressing Reset appeared under the newly sele `EXTRACTED`
- BUG-11: DESIGN_SYSTEM.md missing the withheld components and diagrams `EXTRACTED`
- BUG-12: After the API went down, /api/models could still serve the old cached "available" metadata `EXTRACTED`
- BUG-08: No CI `EXTRACTED`
- BUG-10: Dockerfile.web ENV had lost its line continuations `EXTRACTED`
- A11Y-01 Sidebar collapse button lacked aria-controls `EXTRACTED`
- BUG-09 .env.example listed one of five settings `EXTRACTED`
- BUG-10 Dockerfile.web ENV lost line continuations `EXTRACTED`
- No snapshot hid a regression; no privacy/CSP/publication control weakened `EXTRACTED`

### rationale_for
- Six-step fix loop (hypothesis to regression test) `EXTRACTED`

### references
- [Initial Risk and Issue Register (Phases 0-2)](Initial_Risk_and_Issue_Register_Phases_0-2.md) `EXTRACTED`
- [Design System](Design_System.md) `EXTRACTED`
- [Open issues and next steps](Open_issues_and_next_steps.md) `EXTRACTED`
- scoring-playground.tsx `EXTRACTED`
- [Bazaro frontend and system walkthrough guide](Bazaro_frontend_and_system_walkthrough_guide.md) `EXTRACTED`
- api-status.tsx `EXTRACTED`
- server.ts `EXTRACTED`
- api.ts `EXTRACTED`
- Resilience and failure-injection report (Phase 8) `EXTRACTED`
- Final verification matrix `EXTRACTED`
- planner.tsx `EXTRACTED`
- Frontend audit summary (2026-11-26) `EXTRACTED`
- workspace-shell.tsx `EXTRACTED`
- audit-regressions.test.tsx `EXTRACTED`
- \[target\]/route.ts `EXTRACTED`
- MetricGrid() `EXTRACTED`
- hero-visual.tsx `EXTRACTED`
- server.test.ts `EXTRACTED`
- bff-status.test.ts `EXTRACTED`
- useHealth() `EXTRACTED`
- *…and 28 more `references` connection(s) not listed (lowest-degree first to go)*

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*
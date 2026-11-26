# Initial Risk and Issue Register (Phases 0-2)

> God node · 57 connections · `docs/frontend/audit/INITIAL_RISK_REGISTER.md`

**Community:** [Initial risk register](Initial_risk_register.md)

## Connections by Relation

### contains
- R-01: Data exposure (owner): Two 50-row CSV samples keyed by real household IDs are tracked in the private repository,  `EXTRACTED`
- R-04: Security design: CSP allows 'unsafe-inline' scripts and styles (ADR-08) `EXTRACTED`
- R-08: Product (owner): D-23, the premium definition, is still open `EXTRACTED`
- BUG-06 /api/score buffers body before 64 KB cap `EXTRACTED`
- BUG-07 webglAvailable() probe context never released `EXTRACTED`
- BUG-08 No CI workflows `EXTRACTED`
- BUG-09 .env.example missing publication/deployment switches `EXTRACTED`
- BUG-11 DESIGN_SYSTEM.md missing WithheldNotice/WithheldPage `EXTRACTED`
- R-03 Preview share link (verified expired) `EXTRACTED`
- R-04 CSP allows 'unsafe-inline' `EXTRACTED`
- R-05 Throttled-mobile TBT 370-620 ms `EXTRACTED`
- R-06 ESLint deprecation notice (supply chain) `EXTRACTED`
- R-07 No manual screen-reader pass `EXTRACTED`
- R-08 D-23 premium definition still open `EXTRACTED`
- R-02: Hosting (owner): Vercel Hobby AI-training opt-out cannot be read through the API `EXTRACTED`
- R-03: Hosting: Preview share link created on 2026-11-23 `EXTRACTED`
- R-05: Performance: Throttled-mobile TBT was 370–620 ms in the 2026-11-23 lab run (Recharts and Radix hydratio `EXTRACTED`
- R-06: Supply chain: ESLint 9.39.5 prints an end-of-support deprecation notice on install `EXTRACTED`
- R-07: Accessibility: No manual screen-reader pass (NVDA / VoiceOver) has been done `EXTRACTED`
- BUG-10 Dockerfile.web ENV lost line continuations `EXTRACTED`
- *…and 3 more `contains` connection(s) not listed (lowest-degree first to go)*

### references
- [Bug-fix register: frontend audit 2026-11-26](Bug-fix_register-_frontend_audit_2026-11-26.md) `EXTRACTED`
- [Design System](Design_System.md) `EXTRACTED`
- [Data Exposure Audit (Phases 6 and 7)](Data_Exposure_Audit_Phases_6_and_7.md) `EXTRACTED`
- Accessibility Audit (Phase 4) `EXTRACTED`
- Final verification matrix `EXTRACTED`
- Security audit: frontend and BFF (Phase 7) `EXTRACTED`
- Frontend audit summary (2026-11-26) `EXTRACTED`
- WithheldPage() `EXTRACTED`
- Performance and 3D audit (Phase 5) `EXTRACTED`
- BUG-05: /api/health and /api/models returned 200 for not_configured, unreachable and waking, while `EXTRACTED`
- api/app.py `EXTRACTED`
- D-23: Choose the official premium definition (A, or C at a price share) `EXTRACTED`
- hero-visual.tsx `EXTRACTED`
- BUG-01: Planner number field: deleting "10" and typing "25" gave 100 `EXTRACTED`
- BUG-04: An offline browser was reported as "API unreachable" `EXTRACTED`
- BUG-13: Text resized to 200 % (WCAG 1.4.4): 8 of 10 routes scrolled sideways at 1280 px (page 1303 `EXTRACTED`
- BUG-06: /api/score buffered the whole body before applying the 64 KB cap when Content-Length was a `EXTRACTED`
- WithheldNotice() `EXTRACTED`
- BUG-02: Two /api/health requests on load and two timers on the System page; a slow older reply cou `EXTRACTED`
- BUG-07: The WebGL support probe kept a live GPU context `EXTRACTED`
- *…and 14 more `references` connection(s) not listed (lowest-degree first to go)*

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*
# Frontend inventory and architecture map (Phase 1)

> God node · 62 connections · `docs/frontend/audit/FRONTEND_FILE_INVENTORY.md`

**Community:** [App shell and file inventory](App_shell_and_file_inventory.md)

## Connections by Relation

### contains
- Duplicated health polling (BUG-02) `EXTRACTED`
- .env.example documents only BAZARO_API_ORIGIN (BUG-09) `EXTRACTED`
- Component dependency map `EXTRACTED`
- Route inventory `EXTRACTED`
- Runtime and build (npm, Node 26, Next standalone, Vitest, Playwright, no CI) `EXTRACTED`
- Design system implementation vs documentation `EXTRACTED`

### references
- [Design System](Design_System.md) `EXTRACTED`
- scoring-playground.tsx `EXTRACTED`
- server.ts `EXTRACTED`
- api-status.tsx `EXTRACTED`
- index.ts `EXTRACTED`
- webexport.py `EXTRACTED`
- Resilience and failure-injection report (Phase 8) `EXTRACTED`
- format.ts `EXTRACTED`
- charts.tsx `EXTRACTED`
- export.ts `EXTRACTED`
- ScoringPlayground() `EXTRACTED`
- planner.tsx `EXTRACTED`
- Frontend audit summary (2026-11-26) `EXTRACTED`
- WithheldPage() `EXTRACTED`
- workspace-shell.tsx `EXTRACTED`
- model-status.tsx `EXTRACTED`
- ModelStatusPanel() `EXTRACTED`
- scan-public-build.mjs `EXTRACTED`
- export_web_data.py `EXTRACTED`
- hero-visual.tsx `EXTRACTED`
- *…and 36 more `references` connection(s) not listed (lowest-degree first to go)*

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*
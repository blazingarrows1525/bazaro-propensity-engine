# Frontend inventory and architecture map (Phase 1)

Reverse-engineered from the checkout at `08238bf` on 2026-11-26 by reading every hand-written file
under `apps/web/src`, `apps/web/e2e` and `apps/web/scripts`, and by running both Docker builds.
It covers about 3,500 hand-written lines plus the generated export and the OpenAPI snapshot.

## 1. Two builds from one codebase

Build-time switches, defined in `src/lib/deployment.ts` and `next.config.ts`:

| Build | `BAZARO_DATA_PUBLICATION` | `NEXT_PUBLIC_BAZARO_DEPLOYMENT` | Data on pages | Scoring | Where |
|---|---|---|---|---|---|
| Local | `full` | `local` | aggregate export | live, through the BFF to FastAPI | Docker `web` |
| Public | unset → withheld | unset → public | none; "Results withheld" notice | disabled; no request is made | Vercel, Docker `web-public` |

## 2. Route inventory

Rendering: ○ means prerendered at build time, ƒ means rendered per request (from `next build`).
Every page is a Server Component; client islands are listed separately.

| Route | Group / layout | Render | Data (local build) | Backend call | Client islands | States | Provenance on page | Indexing | E2E coverage |
|---|---|---|---|---|---|---|---|---|---|
| `/` | marketing (header + footer) | ○ | target_a, target_b, planner (headline values) | none | `HeroVisual` (3D, lazy), `SiteHeader` | withheld strip in the public build | REAL badge on the evidence strip; SYNTHETIC copy for Target B | noindex unless `NEXT_PUBLIC_SITE_URL` is set | CTAs, evidence values, hero fallbacks, no WebGL, axe, widths |
| `/methodology` | marketing | ○ | target_a, target_b, uplift | none | `SiteHeader` | withheld phrases replace values | REAL / SYNTHETIC / EXTERNAL STUDY in text | as `/` | render, axe, widths |
| `/app` | workspace | ƒ | – | – | – | redirects (307) to `/app/overview` | – | noindex (`X-Robots-Tag`) | redirect |
| `/app/overview` | workspace shell | ○ | target_a, target_b, uplift, index | `/api/health` from the browser (local build) | `ModelStatusPanel`, shell islands | withheld page; API states | separate Target A (REAL) and Target B (SYNTHETIC) panels | noindex | panels, axe, widths |
| `/app/target-a` | workspace | ○ | target_a | none | 6 Recharts charts (deferred mount) | withheld page | REAL badges on every chart | noindex | caveats, chart tables |
| `/app/campaign-planner` | workspace | ○ | planner, target_a | none | `Planner` (Radix Slider + number field + line chart) | withheld page | REAL, non-causal caveat | noindex | slider/field/reset |
| `/app/target-b` | workspace | ○ | target_b | none | charts | withheld page keeps the SYNTHETIC title and banner | SYNTHETIC banner above the first metric; SYNTHETIC badges | noindex | banner position |
| `/app/explainability` | workspace | ○ | explainability + SHAP PNG | none | charts | withheld page | REAL (Target A), SYNTHETIC (Target B gain) | noindex | render, axe |
| `/app/scoring` | workspace | ○ | features (demo vectors) | `/api/models`, `/api/score/{target}` | `ScoringPlayground` | not-configured, unreachable, model missing, invalid input, result | REAL / SYNTHETIC on the target choice and inside the result | noindex | Target A/B scoring, invalid input |
| `/app/data-quality` | workspace | ○ | data_quality | none | – | withheld page keeps the lineage diagram | X5 kept separate in the lineage | noindex | lineage text |
| `/app/system` | workspace | ○ | index | `/api/health` | `ModelStatusPanel` | public variant; API states | per-model REAL / SYNTHETIC labels | noindex | verified versions |
| `/api/healthz` | route handler | ƒ | – | none | – | always 200 (web liveness only) | – | noindex | Docker health check |
| `/api/health` | route handler | ƒ | – | FastAPI `/health` (15 s server cache) | – | see `RESILIENCE_TEST_REPORT.md` | – | noindex | unit tests |
| `/api/models` | route handler | ƒ | – | FastAPI `/models` (60 s cache) | – | – | – | noindex | unit tests |
| `/api/score/[target]` | route handler | ƒ | – | FastAPI `/score/{target}` | – | 400 / 404 / 413 / 422 / 502 / 503 / 504 | provenance passed through | noindex | allowlist, caps |
| unknown | `not-found.tsx` | – | – | – | – | 404 page with links | – | – | 404 |
| errors | `error.tsx` | – | – | – | `RouteError` | generic message and "Try again"; no stack trace | – | – | – |
| `/robots.txt` | metadata | ○ | – | – | – | disallow all without a site URL | – | – | – |

Query strings are ignored by every page: none reads `searchParams`, so all routes stay static.
Deep links, refresh and back/forward work (probe R8).

## 3. Component dependency map

```
app/layout.tsx (fonts, metadata, <html lang="en-GB">)
├─ (marketing)/layout.tsx ─ SiteHeader* (Sheet*) · SiteFooter
│   ├─ page.tsx ─ HeroVisual* → HeroScene* (three, R3F; dynamic, ssr:false) / HeroFallback (SVG)
│   │            ArchitectureDiagram · ProvenanceBadge · WithheldNotice · ButtonLink
│   └─ methodology/page.tsx ─ DataTable · Caveat · ExternalStudyNote · WithheldNotice
└─ (workspace)/app/layout.tsx ─ WorkspaceShell* (NavLinks*, Sheet*, ApiStatus*, BrandMark)
    ├─ overview ─ PageHeader · Metric(Definition*) · ModelStatusPanel* · Caveat · WithheldPage
    ├─ target-a / target-b / explainability ─ ChartFrame → ColumnChart* | BarListChart* | LineChart*
    │                                          DataTable · ProvenanceBadge · SyntheticBanner
    ├─ campaign-planner ─ Planner* (Radix Slider, LineChart*, Metric)
    ├─ scoring ─ ScoringPlayground* (form-logic, states, provenance)
    ├─ data-quality ─ LineageDiagram (SVG) · DataTable
    └─ system ─ ModelStatusPanel* · DataTable · NotConfiguredState
```

`*` = client component (`"use client"`): `error.tsx`, `charts.tsx`, `planner.tsx`, `hero-scene.tsx`,
`hero-visual.tsx`, `scoring-playground.tsx`, `api-status.tsx`, `nav-links.tsx`, `site-header.tsx`,
`workspace-shell.tsx`, `model-status.tsx`, `definition.tsx`, `sheet.tsx`. Everything else renders on
the server only.

Findings from the map:

- **Health polling is duplicated.** `ApiStatus` in the header and `ModelStatusPanel` (overview,
  system) each call `useHealth()` with their own timer, so the System page polls twice. This is
  confirmed as BUG-02.
- **Unused or test-only exports.** `fmtUSD` and `fmtDay` (format.ts, covered by unit tests), the
  internal `SeriesLegend`/`buttonClass` and `SYNTHETIC_TEXT`/`NAV_ITEMS` exports are used only
  inside their own module or tests. They were kept: they are cheap and tested, and removing them is
  not justified by a static search alone.
- **No `dangerouslySetInnerHTML`, `eval` or `new Function`** anywhere in `src`.
- **Three.js is isolated.** It loads through `next/dynamic` only from `HeroVisual`, and an existing
  e2e test asserts that no `WebGLRenderer` chunk loads on workspace routes.

## 4. Data flow: aggregate export to the screen

```
pipeline reports (reports/evaluation, reports/synthetic, reports/features, …)
  → scripts/export_web_data.py → src/bazaro/webexport.py   (explicit allowlists; privacy tests in tests/web/)
  → apps/web/src/data/generated/*.json (+ figures/shap_beeswarm_target_a.png)
  → next.config.ts alias: withheld builds swap every document for src/data/withheld.json
  → src/lib/data/index.ts: Zod validation (src/lib/schemas/export.ts) at build; withheld → throwing proxy
  → page (Server Component): formats values with src/lib/format.ts
  → Metric / DataTable / ChartFrame → Recharts island (plain data + a format key as props)
```

A malformed export fails `next build`, so the site cannot ship with half-valid data. The planner
curve must have exactly 100 rows (`PlannerDoc`), which keeps `curve[share - 1]` in bounds.

## 5. Data flow: live scoring (local build only)

```
browser form (ScoringPlayground, buildRecord: known features only, finite numbers, allowed levels)
  → POST /api/score/{target}            same origin; CSP connect-src 'self'
  → route handler: Target allowlist (404) · 64 KB cap (413) · JSON parse (400) · Zod ScoreRequest (400)
  → lib/api/server.ts score(): fixed path /score/{target} on BAZARO_API_ORIGIN (server-only),
    10 s timeout, cache: no-store
  → FastAPI ScoreRequest (≤ 1000 records, top_k ≤ 20) → model loaded only if its SHA-256 matches
    MANIFEST.json → TreeSHAP reasons
  → UpstreamScore Zod check · target must match · non-2xx translated to fixed messages,
    paths stripped (sanitise)
  → JSON { ok, data | code, message, details? } with Cache-Control: no-store
  → result view: probability, version, provenance, disclaimer, reasons; SYNTHETIC banner for Target B
```

The BFF limits (5 records, `top_k` ≤ 10) are stricter than FastAPI's, so the BFF never forwards a
request that FastAPI would reject only for its size. The browser never learns the API origin: an
existing e2e test greps page HTML and every JS response for `api:8000` and `BAZARO_API_ORIGIN`.

## 6. Design system: implementation against the documentation

| Item | Docs (`DESIGN_SYSTEM.md`) | Implementation | Drift |
|---|---|---|---|
| Tokens | table of 20 tokens | identical values in `globals.css`; `tokens.test.ts` checks the chart copy and contrast | none |
| Typography | Space Grotesk + Inter via `next/font` | same; self-hosted at build | none |
| Focus | 2 px ink outline, 2 px offset | `:focus-visible` rule in `globals.css` | none (probe R10 found no element without a visible focus style) |
| Buttons | 44 px default | `md` = 44 px; `sm` = 36 px | `sm` not documented |
| Components | 14 listed | also `WithheldNotice` / `WithheldPage` (provenance/withheld.tsx), `LineageDiagram`, `ArchitectureDiagram` | doc table missing the withheld components |
| Theme | light only | light only (`colorScheme: "light"`) | none |
| Motion | CSS rise on landing, disabled by reduced motion; charts not animated | as documented; `MotionConfig reducedMotion="user"` around the hero | none |

## 7. Runtime and build

| Item | Value |
|---|---|
| Package manager | npm, `package-lock.json`, `npm ci` in Docker |
| Node | `engines >=24 <27`; Docker `node:26.13.1-bookworm-slim`; Vercel follows `engines` (26.x) |
| Next.js config | `output: "standalone"`, `poweredByHeader: false`, `reactStrictMode`, security headers, Turbopack alias gate |
| TypeScript | strict; `typecheck` = `next typegen && tsc --noEmit` |
| Lint | ESLint 9 with `eslint-config-next` 16.4.6 |
| Unit tests | Vitest 5, jsdom, 10 files, 105 tests; test env sets full/local |
| E2E | Playwright 1.65.1 + axe 4.14 in the `web-e2e` image, against `web` and `web-public` |
| Docker stages | `deps` → `test` → `build` (runs `build:public`) → `runtime` (non-root, standalone); `e2e` |
| Public build scan | `scripts/scan-public-build.mjs`: 788 markers, fails on any hit |
| CI | **none.** `.github/workflows/` exists but is empty |
| Environment variables | Read by the code: `BAZARO_API_ORIGIN` (server), `BAZARO_HTTPS`, `BAZARO_DATA_PUBLICATION`, `NEXT_PUBLIC_BAZARO_DEPLOYMENT`, `NEXT_PUBLIC_SITE_URL`, and `BAZARO_WEB_BUILT_AT` (set by `next.config.ts`). `BAZARO_API_ACCESS_TOKEN` is **not read anywhere**: it appears only as a scanner marker and in the runbook's future design for public scoring. Only the two `NEXT_PUBLIC_*` values reach the browser, and neither is secret. `apps/web/.env.example` documents only `BAZARO_API_ORIGIN` (gap, fixed as BUG-09) |

# Route and component inventory (Loop 0)

Source: `apps/web/src`, branch `feature/immersive-bazaro-frontend` at `f799164`, 2026-11-26.
"Client" means the file starts with `"use client"`. Line counts are from the files. The last
column says what the visual upgrade may do to each item; nothing has been changed yet.

## Routes

| Route | File | Build behaviour | Upgrade scope |
|---|---|---|---|
| `/` | `app/(marketing)/page.tsx` | full: metrics from the export; public: `WithheldNotice` in `#evidence` and the target cards | **Main target.** New hero scene, scroll story, section rhythm, card and CTA states |
| `/methodology` | `app/(marketing)/methodology/page.tsx` | same text in both builds | Typography and section rhythm only; no 3D |
| `/app` | `app/(workspace)/app/page.tsx` | redirects to `/app/overview` | none |
| `/app/overview` | `…/overview/page.tsx` | full: two target panels with KPIs; public: withheld | Interaction polish (panel links, KPI states); no WebGL |
| `/app/target-a` | `…/target-a/page.tsx` | full: charts and tables; public: withheld | Chart and card polish; no WebGL |
| `/app/campaign-planner` | `…/campaign-planner/page.tsx` | full: slider, number field, estimate; public: withheld | Slider and output feedback; propensity-not-uplift caveat stays |
| `/app/target-b` | `…/target-b/page.tsx` | full: SYNTHETIC charts; public: withheld | Polish only; SYNTHETIC label above the first metric stays |
| `/app/explainability` | `…/explainability/page.tsx` | full: SHAP figure and tables; public: withheld | Polish only |
| `/app/scoring` | `…/scoring/page.tsx` | full: live scoring through the BFF; public: disabled | Control states only; no change to validation or the BFF |
| `/app/data-quality` | `…/data-quality/page.tsx` | full: checks and lineage; public: withheld counts | Polish only; X5 stays separate |
| `/app/system` | `…/system/page.tsx` | full: live health; public: "live scoring disabled" | Polish only |
| layouts | `app/layout.tsx`, `app/(marketing)/layout.tsx`, `app/(workspace)/app/layout.tsx` | fonts, header/footer, workspace shell | Design tokens land here |
| errors | `app/error.tsx`, `app/not-found.tsx` | generic messages, no stack | Style only |
| BFF | `app/api/{health,healthz,models}/route.ts`, `app/api/score/[target]/route.ts` | server only | **Out of scope** (no visual role) |

## Components

| Component | Kind | Lines | Role today | Upgrade scope |
|---|---|--:|---|---|
| `landing/hero-visual.tsx` | client | 104 | decides webgl or fallback (reduced motion, < 768 px, Save-Data, no WebGL, error, context lost); lazy-loads the scene near the viewport; exposes `data-hero-mode` / `data-hero-reason` | **Rebuild**: add the scene states the brief lists (loading, ready, paused, reduced-motion, small-screen, save-data, webgl-unavailable, context-lost, error), external controls, keep the gating |
| `landing/hero-scene.tsx` | client | 130 | R3F `Canvas`: 12-strut cube, 6 primitive products, gold quarter-torus, 16 orbiting dots, 4 lights; `frameloop="always"`; pointer tilt; disposes geometries and materials; `aria-hidden` | **Rebuild** procedurally (no downloaded models or textures) |
| `landing/hero-fallback.tsx` | server | 39 | static SVG of the same idea | Redraw to match the new scene; stays the reduced-motion, phone and error view |
| `diagrams/architecture.tsx` | server | 44 | SVG architecture diagram in a scrollable region with `title`/`desc` | Fix G-01 (overlapping label); improve phone legibility |
| `diagrams/lineage.tsx` | server | 67 | SVG data lineage (data-quality page) | Style only; X5 separation must stay |
| `charts/charts.tsx` | client | 331 | Recharts charts, mounted near the viewport, each with a data table | Tooltip, focus and selection polish; no data change |
| `charts/chart-frame.tsx` | server | 47 | chart card, caption, provenance | Card tokens |
| `dashboard/layout.tsx` | server | 126 | page header, metric grid, KPI cards | KPI hover/focus states, token changes |
| `dashboard/planner.tsx` | client | 114 | slider plus number field (BUG-01 fix), estimate, caveat | Output transition (reduced-motion aware); logic unchanged |
| `scoring/scoring-playground.tsx` | client | 339 | feature form, model switch, AbortController, offline state | Control states only |
| `shell/site-header.tsx` | client | 58 | marketing header, anchor links, workspace CTA | Active-section indicator, link states |
| `shell/nav-links.tsx` | client | 56 | header and drawer links, `aria-current` | Link states |
| `shell/workspace-shell.tsx` | client | 158 | sidebar, collapse, mobile drawer trigger, header row | Link and collapse states |
| `shell/api-status.tsx` | client | 147 | shared health store, "Check again" | Button states only; health semantics unchanged |
| `shell/site-footer.tsx` | server | 37 | provenance footer | Tokens only |
| `shell/brand.tsx` | server | 29 | logo mark (cube, gold arc, blue dot) | Keep; the new scene can echo it |
| `system/model-status.tsx` | client | 76 | model versions and verification state | Style only |
| `provenance/provenance.tsx` | server | 76 | REAL / SYNTHETIC / EXTERNAL STUDY badges | **Do not weaken**; may be restyled, never removed |
| `provenance/withheld.tsx` | server | 63 | public-build notice | Style only; text and gate unchanged |
| `feedback/states.tsx` | server | 46 | empty, error, loading states | Style only |
| `tables/data-table.tsx` | server | 85 | accessible data tables for every chart | Style only |
| `ui/button.tsx` | server | 38 | `ButtonLink`/`Button`: primary, secondary, ghost; sm/md/lg; `transition-colors` only | **Interaction states**: pressed, elevation, arrow motion (reduced-motion aware) |
| `ui/definition.tsx` | client | 33 | definition (ⓘ) popover, 24 × 24 px trigger | States only |
| `ui/sheet.tsx` | client | 59 | Radix dialog used as the mobile drawer | Motion only |

## Landing page sections (in order, measured at 1440 px)

| # | Heading | Height | Notes |
|---|---|--:|---|
| hero | "Turn retail signals into sharper campaign decisions." | 621 px | text cols 1–6, `HeroVisual` cols 7–12 |
| evidence | "Evaluation evidence — Target A, out-of-time test" | 266 px | four headline metrics (full) or the withheld notice (public) |
| 01 | "Blanket promotions treat every basket the same." | 518 px | Target A and Target B cards (`article`, not links) |
| 02 | "From basket to calibrated, explained score." | 329 px | five STEPS cards, hard-coded text (see G-15) |
| 03 | "Every score shows what moved it." | 294 px | text and a link to explainability |
| 04 | "Rank first, then decide how far down to go." | (shares the row with 03) | caveat: propensity is not uplift |
| 05 | "Built so the numbers can be trusted, and their limits seen." | 261 px | four integrity rules |
| 06 | "One Docker Compose stack, one model authority." | 557 px | `ArchitectureDiagram` |
| CTA | "See the evidence for yourself." | 195 px | dark band, two links |

## Assets

`apps/web/public/` contains only `.gitkeep`. The hero uses no downloaded model, texture, font file
for 3D text, HDRI or image: everything is procedural. Fonts (Space Grotesk, Inter) are
self-hosted through `next/font`. The only bundled figure is the SHAP image behind the
explainability page, which the public build aliases to a stub.

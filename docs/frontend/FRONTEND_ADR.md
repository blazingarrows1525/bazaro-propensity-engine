# Frontend architecture decision records

Decisions taken while implementing `apps/web`, including every deviation from
`FRONTEND_ARCHITECTURE.md` and `RESEARCH_AND_TECH_DECISIONS.md`. Dates: 2026-11-22/23.

## ADR-01 Static allowlisted export, not new FastAPI analytics endpoints
**Decision.** `scripts/export_web_data.py` (pipeline step 11) writes eight versioned JSON documents
to `apps/web/src/data/generated/`; Server Components import them and Zod validates them at build.
**Why.** Analytics pages need no backend, which is what the analytics-only public build and a
cold-starting API need; no new public API surface; reports are already committed and versioned.
**Consequence.** Re-run the export after the pipeline; `tests/web/test_export_web_data.py` fails if
the committed export is stale.

## ADR-02 Model versions come from a checksummed manifest
**Decision.** `artifacts/models/MANIFEST.json` (written at training time) records version, SHA256
and library versions; the API verifies bundles before unpickling and reports `verified`,
`unverified` (no manifest) or refuses to load on mismatch.
**Why.** Fixes F-01 without inventing a version label in code, and gives a deployment a way to
prove which bundle it serves. The manifest holds hashes only, so it is committed.

## ADR-03 TypeScript 6.0.3, not 7.0.2
`typescript@7.0.2` (the native compiler) ships no JavaScript API (`main` is absent), which Next.js
and typescript-eslint (`<6.1.0`) need. 6.0.3 is the newest compatible release.

## ADR-04 ESLint 9.39.5
`eslint-config-next@16.4.6` depends on `eslint-plugin-react@7.37`, whose peer range stops at
ESLint 9.7+. ESLint 9.39.5 is marked as no longer supported upstream; it is a development-only tool
with no runtime exposure. Revisit when eslint-plugin-react supports ESLint 10.

## ADR-05 React 19.3.1 pinned below 19.4
`@react-three/fiber@9.8.2` declares `react >=19 <19.4`. R3F 10 is alpha and is not used.

## ADR-06 shadcn/ui conventions on Radix, written by hand
The few primitives needed (Sheet on Dialog, Popover, Slider; Button; native `<select>` and
`<details>`) were written in shadcn/ui style directly on the `radix-ui` package rather than through
the interactive CLI. One primitive family only (Radix); no `components.json`.

## ADR-07 Recharts with data tables instead of Recharts' keyboard layer
Every chart sits in a `ChartFrame` with a `<figure>`, a screen-reader summary and a native
"View data table" disclosure with exact values. Recharts' `accessibilityLayer` is turned off to
avoid an interactive application role nested inside an image role. Charts do not animate.

## ADR-08 Content Security Policy with `'unsafe-inline'` scripts, no nonce
Analytics pages are prerendered at build time; a nonce-based CSP would force every page to render
per request. `script-src 'self' 'unsafe-inline'` (no `'unsafe-eval'` in production),
`style-src 'unsafe-inline'` (Recharts and Motion inline styles), no external origins,
`frame-ancestors 'none'`. HSTS only when built with `BAZARO_HTTPS=true`.

## ADR-09 Entrance animation in CSS; Motion only for the hero crossfade
Text entrance uses a CSS keyframe so content is visible without JavaScript and the global
reduced-motion rule disables it. Motion (`motion/react`) is used for the fallback↔canvas crossfade,
with `MotionConfig reducedMotion="user"`. No GSAP, no smooth scrolling.

## ADR-10 3D hero gating
The R3F scene is a `next/dynamic` import with `ssr: false`, mounted only when (a) reduced motion is
off, (b) the viewport is at least 768 px, (c) data saving is off, (d) WebGL is available, and (e)
the hero is within 200 px of the viewport. Otherwise the SVG fallback stays. Errors and context loss
fall back too. The decision is exposed as `data-hero-mode` / `data-hero-reason` for tests.

## ADR-11 No separate cross-target "model performance" page
Target A and Target B pages carry their own full model comparisons; a combined page would invite
ranking a real model against a simulated one. The overview shows both in separate labelled panels.

## ADR-12 Demo feature vector from Target A aggregate medians
Both targets' demo vectors use the per-feature medians in `reports/features/feature_report.json`
(the Target A observation population); categorical features and `hist_exposed_last_30` (no
aggregate) stay unset and are reported as missing by the API. Labelled "Demo feature vector —
aggregate medians, not a real household". The 50-row real sample is never used by the web app.

## ADR-13 `null` is reported as missing by the API
`missing_features` now lists features sent as `null` as well as absent ones, so a cleared form
field is always reported back. The scoring algorithm is unchanged (both were already NaN).

## ADR-14 Node 26 LTS in the web image
`node:26.13.1-bookworm-slim` (Node 26 "Lithium", LTS since 2026-10-28 per nodejs.org). The host's
Node 25 is not used in any image.

## ADR-15 Web build context is `apps/web` only
Compose builds `Dockerfile.web` with `context: ./apps/web`, so raw data, reports and model bundles
cannot enter the web image by construction. The web container never mounts `artifacts/`.

## ADR-16 Web health check never depends on the API
`/api/healthz` checks only the web process. The `web` service starts after `api` but does not
wait for it to be healthy (`required: false`), so analytics stay available when models are missing.

## ADR-17 Fail-closed public build: results withheld, scoring disabled
The dunnhumby terms do not clearly cover publishing derived results (`PUBLICATION_PERMISSION_REVIEW.md`),
so the public build withholds them by default. `BAZARO_DATA_PUBLICATION=full` is required to include
the export. Without it, Turbopack aliases every export file to a stub, the pages render a "Results
withheld" notice, and `scripts/scan-public-build.mjs` fails the build if any export value reaches
the output. `NEXT_PUBLIC_BAZARO_DEPLOYMENT` defaults to `public`, which renders scoring and status
as disabled without making any request. Only the local Docker `web` service opts in to `full` and
`local`. Rejected alternative: hiding values in the UI only, which would still ship them in RSC
payloads and chunks.

# Baseline audit: Loop 0 of the 3D visual upgrade

Recorded **2026-11-26**, before any code change for the visual upgrade. Every value below comes
from a command, a test run, a probe script or a screenshot made in this session. Nothing here is
estimated. Where something was not checked it says **NOT TESTED**.

Companion documents in this folder:

| Document | Contents |
|---|---|
| `ROUTE_AND_COMPONENT_INVENTORY.md` | every route and component, with its role in the upgrade |
| `INTERACTION_MATRIX.md` | every interactive element, its current behaviour and its target behaviour |
| `INITIAL_VISUAL_GAP_REGISTER.md` | classified findings (G-01 to G-20) |
| `REFERENCE_RESEARCH.md` | live 3D references and official documentation |
| `DESIGN_CONCEPTS.md` | three directions, compared, with a recommendation |

## 1. Repository state

| Item | Value |
|---|---|
| Branch | `feature/immersive-bazaro-frontend` |
| HEAD | `77836e08b65a2df7de5d14691180eb9c6d983bf3` ("Merge pull request #4: frontend audit fixes, CI and audit documentation") |
| `origin/master` after `git fetch` | `77836e08b65a2df7de5d14691180eb9c6d983bf3`, the same commit. The branch has no commits of its own yet |
| Remote | `origin` → the private GitHub repository (no credentials in the URL) |
| Uncommitted work at start | `docs/frontend/screenshots/{landing-1440,system-1440,system-390}.png` were rewritten by the baseline e2e run (the e2e container mounts that folder); `docs/frontend/graphify-out/` is the separate graphify session's output. Neither was touched by this audit |
| New in this loop | `docs/frontend/visual-upgrade/` (these documents and `screenshots/baseline/`) |
| Code changed | **none** |

Key dependencies (`apps/web/package.json`, exact versions): Next.js 16.4.6, React 19.3.1,
Tailwind 4.3.5, `radix-ui` 1.8.1, Motion 14.14.0, Three.js 0.187.0, `@react-three/fiber` 9.8.2
(no Drei), Recharts 3.11.0, Zod 4.6.7, `lucide-react` 1.77.0.

## 2. Test baseline (before any change)

Run on the current master image set (images built 2026-11-26 02:11–02:14 IST), in Docker:

| Suite | Command | Result |
|---|---|---|
| Web unit and component | `docker compose --profile tools run --rm web-tests` | **124 passed** (12 files) |
| End-to-end, accessibility, responsive | `docker compose --profile tools run --rm web-e2e` | **90 passed, 3 skipped** |
| Python (pipeline, API, export) | `docker compose --profile tools run --rm tests` | **248 passed** |

Running stack (`docker ps`): `bazaro-api` :8010, `bazaro-dashboard` :8502, `bazaro-web` :3010
(full data, live scoring), `bazaro-web-public` :3011 (withheld, scoring disabled), all healthy.
Host ports 3000 and 8000 belong to other applications and were not used.

## 3. Baseline capture method

A read-only Playwright script ran inside the pinned `bazaro-web-e2e:1.0` image (Chromium
159.0.8154.6, SwiftShader WebGL) on the Compose network, 2026-11-26 05:22–05:24 UTC. It loaded
pages, hovered, focused, pressed and released the mouse away from targets (so no link was
followed), opened the mobile drawer, and took screenshots. It submitted no form and called no
scoring endpoint. Raw results: `screenshots/baseline/baseline-probe.json`.

Viewports: 1920×1080, 1440×900, 1280×800, 1024×768, 768×1024, and phones 430×932, 390×844,
375×812, 360×780, 320×640 (touch and mobile emulation below 768 px). Device scale factor 1.

### Screenshot set (`screenshots/baseline/`)

| Files | What |
|---|---|
| `landing-local-{1920…320}.png` (10) | landing, first viewport, local build, every approved width |
| `landing-public-{1440,390}.png` | landing, first viewport, public build |
| `landing-{local,public}-{1440,390}-full.jpg` (4) | landing, full page, both builds |
| `hero-webgl-t0.png`, `hero-webgl-t3s.png`, `hero-webgl-pointer-topright.png` | the WebGL hero at load, 3 s later, and after moving the pointer to the top-right corner |
| `hero-reduced-motion-fallback.png`, `hero-390-fallback.png` | the SVG fallback under reduced motion and at phone width |
| `state-primary-cta-{default,hover,active,focus-visible}.png`, `state-secondary-cta-*`, `state-card-hover.png`, `state-sidebar-link-*`, `state-definition-button-*`, `state-planner-slider-default.png` | interaction states |
| `{methodology,overview,target-a,campaign-planner,target-b,explainability,scoring,data-quality,system}-local-{1440,390}.png`, `…-public-1440.png` | every other route, first viewport |
| `overview-local-390-drawer-open.png` | mobile navigation drawer open |
| `architecture-diagram-{1920,1440,1280,1024,768,390}.png` | landing architecture diagram crops (see G-01) |
| `landing-live-vercel-1440.png` | the live public deployment, first viewport (read-only GET) |

## 4. Measured baseline

### 4.1 Landing page, local build

| Width | Hero mode (reason) | Canvases | Scripts | JS (encoded) | Largest script | Page height | Horizontal overflow |
|--:|---|--:|--:|--:|--:|--:|---|
| 1920 | webgl (ok) | 1 | 17 | 483 KB | 238 KB | 4,003 px | no |
| 1440 | webgl (ok) | 1 | 17 | 483 KB | 238 KB | 4,003 px | no |
| 1280 | webgl (ok) | 1 | 17 | 483 KB | 238 KB | 4,003 px | no |
| 1024 | webgl (ok) | 1 | 17 | 483 KB | 238 KB | 4,503 px | no |
| 768 | webgl (ok) | 1 | 17 | 483 KB | 238 KB | 5,639 px | no |
| 430 | fallback (small-screen) | 0 | 15 | 245 KB | 70 KB | 7,397 px | no |
| 390 | fallback (small-screen) | 0 | 15 | 245 KB | 70 KB | 7,737 px | no |
| 375 | fallback (small-screen) | 0 | 15 | 245 KB | 70 KB | 7,841 px | no |
| 360 | fallback (small-screen) | 0 | 15 | 245 KB | 70 KB | 7,964 px | no |
| 320 | fallback (small-screen) | 0 | 15 | 245 KB | 70 KB | 8,391 px | no |
| 1440, reduced motion | fallback (reduced-motion) | 0 | 15 | 245 KB | 70 KB | 4,003 px | no |

"Encoded" is `PerformanceResourceTiming.encodedBodySize` (the compressed bytes on the wire). The
238 KB largest script at ≥ 768 px is the Three.js / React Three Fiber chunk, consistent with the
237 KB gzip figure in `docs/frontend/audit/PERFORMANCE_AUDIT.md`. Phones and reduced-motion
visitors never download it.

The public build behaves the same: WebGL at 1440 (same 483 KB of script), fallback at 390.

### 4.2 Other routes

No route has horizontal overflow at 1440 or 390, in either build. No route other than the landing
page creates a canvas. Every workspace route in the public build renders the withheld notice
(page height 900–1,296 px at 1440), and its scoring page has no buttons at all.

Lighthouse lab results are not re-run in Loop 0: the 2026-11-26 values in
`PERFORMANCE_AUDIT.md` (LCP ≤ 0.91 s, CLS 0, mobile TBT 218–410 ms) and
`reports/frontend/route_js_2026-11-26.tsv` are the comparison baseline for later loops, as the
brief requires.

### 4.3 Console and network

| Message | Count | Source |
|---|--:|---|
| `Error with Permissions-Policy header: Unrecognized feature: 'interest-cohort'.` (warning) | 50 (every page load) | `apps/web/next.config.ts:33` (G-12) |
| `THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.` (warning) | 11 (every canvas mount) | inside `@react-three/fiber` 9.8.2 (`dist/events-*.esm.js`), not Bazaro code (G-13) |

No console errors. No failed requests.

### 4.4 Public deployment check (brief §14 item 12)

The probe read the `#evidence` strip of three builds and compared it with the decimal and
percentage values the local build shows there (9 values; the values themselves are not written
into any document).

| Build | Evidence strip | Local headline values found |
|---|---|--:|
| `web-public` (local Docker) | withheld notice | **0 of 9** |
| Live Vercel deployment, `https://bazaro-propensity-engine-web.vercel.app` (read-only GET) | withheld notice | **0 of 9** |

This is a spot check of one strip. The full guarantees remain the public e2e suite
(`public.spec.ts`, 7 tests, passing) and the 788-marker build scan, both unchanged.

## 5. What the baseline shows

What works and must be kept:

- The fail-closed public build, the SYNTHETIC and REAL labels, the "propensity is not uplift"
  caveat and the X5 separation all render as intended.
- Hero gating is correct at every width: WebGL only at ≥ 768 px with motion allowed, the SVG
  fallback otherwise, and the 3D chunk is never sent to phones.
- Focus is visible (2 px solid outline, 2 px offset, checked on the primary CTA and by the e2e
  focus test). No element shows a pointer cursor without an action. The mobile drawer opens as a
  dialog.
- No layout overflow from 320 px to 1920 px.

What makes the frontend feel basic (detail and classification in the gap register):

1. **The hero is the only visual moment, and it is generic.** Primitive boxes and cylinders in a
   wire cube, evenly lit, slowly turning. Nothing in it relates to the evidence, and nothing in it
   responds to the visitor except a pointer tilt of at most 0.08 rad (G-03, G-05).
2. **Continuous motion with no in-page pause** (G-05), and orbiting dots clipped at the hero edge
   (G-04).
3. **Interaction states are colour-only.** Every hover measured changes only `background-color`
   (and colour on the definition button). No pressed state, no elevation, no motion (G-06, G-19).
4. **Below the hero the landing is a long, uniform document**: six numbered sections with the same
   card treatment, 4,003 px at 1440 and 7,737 px at 390 (G-08).
5. **One real rendering defect**: the "private network" label overlaps the FastAPI box text in the
   architecture diagram at every width (G-01).

The workspace itself (overview, target pages, planner, scoring) reads as a clean professional
analytics tool. It needs interaction polish, not a redesign.

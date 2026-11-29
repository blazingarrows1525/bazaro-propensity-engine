# Performance and 3D audit (Phase 5)

**All numbers here are lab data.** There is no real-user (field) data for this prototype, so no
Core Web Vitals field values are claimed. INP cannot be measured in a lab; total blocking time
(TBT) is reported as its proxy (web.dev).

Setup: Lighthouse 13.6.0 in Docker (Chromium from the Playwright 1.65.1 image) against the
production containers on the same machine, 2026-11-26 (`fetchTime` 2026-11-25T20:30Z UTC).

- Mobile runs use Lighthouse's default emulation (4× CPU slowdown, simulated slow 4G).
- Desktop uses the desktop preset.

These runs measured the build just before the last CSS-only tweak (KPI grid minimum 10 rem → 9 rem;
no script change). Raw JSON is in `reports/frontend/lighthouse-*.json` (gitignored).

## Lighthouse

| Page | Build | Form | Perf | A11y | BP | SEO | FCP | LCP | CLS | TBT | Transfer |
|---|---|---|--:|--:|--:|--:|--:|--:|--:|--:|--:|
| landing | local | desktop | 100 | 100 | 78 | 63 | 0.25 s | 0.25 s | 0.000 | 27 ms | 380 KB |
| landing | local | mobile | 94 | 100 | 78 | 63 | 0.91 s | 0.91 s | 0.000 | 280 ms | 380 KB |
| overview | local | mobile | 93 | 100 | 78 | 63 | 0.76 s | 0.76 s | 0.000 | 303 ms | 289 KB |
| target-a | local | mobile | 90 | 100 | 78 | 63 | 0.91 s | 0.91 s | 0.000 | 410 ms | 428 KB |
| campaign-planner | local | mobile | 93 | 100 | 78 | 63 | 0.91 s | 0.91 s | 0.000 | 333 ms | 426 KB |
| target-b | local | mobile | 91 | 100 | 78 | 63 | 0.91 s | 0.91 s | 0.000 | 368 ms | 422 KB |
| scoring | local | mobile | 96 | 100 | 78 | 63 | 0.76 s | 0.76 s | 0.000 | 218 ms | 318 KB |
| landing | public | mobile | 93 | 100 | 78 | 63 | 0.91 s | 0.91 s | 0.000 | 311 ms | 379 KB |
| overview | public | mobile | 96 | 100 | 78 | 63 | 0.76 s | 0.76 s | 0.000 | 232 ms | 286 KB |

### Against the baseline (2026-11-23, same method)

| Page (mobile) | TBT before → after | Perf before → after |
|---|---|---|
| landing | 466 → 280 ms | 88 → 94 |
| overview | 429 → 303 ms | 90 → 93 |
| target-a | 573 → 410 ms | 86 → 90 |
| target-b | 615 → 368 ms | 84 → 91 |
| scoring | 372 → 218 ms | 91 → 96 |

LCP and CLS are unchanged (≤ 0.91 s, 0). **The TBT drop is not claimed as an improvement from
this audit.** No change targeted main-thread work, and Lighthouse TBT varies run to run on a shared
machine. It is reported as within lab noise.

Reading:

- **LCP ≤ 0.91 s and CLS 0.000 on every page**, inside the 2.5 s and 0.1 "good" thresholds (lab).
- **Accessibility 100** everywhere.
- **Best practices 78** only because the local stack is plain HTTP; the Vercel deployment is HTTPS
  with HSTS.
- **SEO 63** because every page is deliberately `noindex` (owner decision).
- **TBT 218–410 ms on throttled mobile** remains above the 200 ms lab target on chart-heavy pages.
  It comes from hydrating the Recharts and Radix islands (follow-up F-03).

## Route-level JavaScript (Playwright, 2026-11-26)

Measured in a real browser on both builds. "Transfer" is compressed bytes over the network.
Full table: `reports/frontend/route_js_2026-11-26.tsv`.

| Route | 1440 px local: files / transfer | 390 px local: files / transfer | 390 px public: files / transfer |
|---|---|---|---|
| `/` | 17 / 484 KB (incl. the 3D chunk) | 17 / 376 KB (no 3D) | 17 / 376 KB |
| `/methodology` | 15 / 245 KB | 13 / 230 KB | 13 / 230 KB |
| `/app/overview` | 21 / 397 KB* | 12 / 187 KB | 13 / 195 KB |
| `/app/target-a` | 21 / 397 KB* | 13 / 310 KB | 14 / 318 KB |
| `/app/scoring` | 21 / 397 KB* | 13 / 195 KB | 13 / 195 KB |
| `/app/data-quality` | 21 / 397 KB* | 11 / 184 KB | 12 / 192 KB |

\* At 1440 px every workspace route shows the same total. The sidebar links are visible, and Next.js
prefetches the code of visible links, so the figure includes other routes' chunks. On phones the
links stay in the closed drawer, so the 390 px column is the route's own cost.

Findings:

- **Three.js is isolated.** A chunk over 600 KB raw (the 3D bundle) appears only on the desktop
  landing page. It does not appear on phones, on the methodology page or on any workspace route.
  This confirms the existing e2e assertion.
- **Public build: withheld pages still download chart code** (F-11, P2). For example,
  `/app/target-a` loads 318 KB against 195 KB for `/app/overview`, although the withheld page
  renders no chart. Likely cause, **not yet verified**: the page module imports the chart
  components, so their client chunks are referenced even when the withheld branch returns early.
  If so, splitting the withheld and full variants into separate modules would save roughly 120 KB
  per page in the public build.
  **Fixed 2026-11-29 (`de303f2`), cause confirmed.** Each page's full body now lives in
  `src/views/<page>.tsx`. The withheld build aliases those modules to a stub (`next.config.ts`, the
  same mechanism that stubs the data files), so the Recharts chunk (457 KB raw) is gone from Target A,
  Target B, explainability and the planner.
  - Measured on the public container, scripts gzip-compressed: each of those pages now loads 13
    scripts and 231 KB, like the overview (234 KB).
  - Before the fix, the live site's copies of those pages loaded 351–359 KB against 227 KB for its
    overview.
  - Guard: `e2e/public.spec.ts` "F-11: withheld pages do not download the chart library". It failed
    on all four pages before the fix. Its control, in `e2e/budgets.spec.ts`, shows the local build
    does load the library, so the public test cannot pass vacuously.
- **No layout shift** after scrolling through every route (CLS 0.000 in both builds), including
  while charts mount and the API status loads.

## 3D hero checks (brief §9.2)

| Requirement | Evidence |
|---|---|
| Communicates the concept | basket (retail signals) → rising quarter arc (outcome window) → dots (households); same motif in the SVG fallback |
| Does not compete with the headline and CTA | separate grid column; no pointer interception; the CTA is visible in every e2e run |
| No WebGL on workspace routes | no `WebGLRenderer` chunk on `/app/*` (e2e); no large chunk in the table above |
| No WebGL with reduced motion | `data-hero-reason="reduced-motion"`, no canvas (e2e) |
| SVG fallback always present | rendered first; kept for small screens, Save-Data, no WebGL, errors |
| No blank area if WebGL fails or the context is lost | error boundary and `webglcontextlost` → fallback |
| DPR and frame rate capped | DPR [1, 1.5] below 1024 px, [1, 2] above; `powerPreference: "low-power"` |
| Render loop sleeps when not visible | canvas unmounted 200 px outside the viewport (IntersectionObserver); browsers pause rAF in hidden tabs |
| Disposal | geometries and materials disposed on unmount; probe context now released (BUG-07) |
| No external assets | procedural geometry only; no models, textures or remote fonts |
| Keyboard users not trapped by the canvas | canvas is `aria-hidden` and not focusable |
| Small screens get a lightweight fallback | < 768 px: SVG only, no 3D download (390 px row above) |

## Signal Studio upgrade, re-measured (Loop 6, 2026-11-27)

**Lab data only**, same machine and method as above:
- Lighthouse 13.6.0 in Docker with the Playwright Chromium, against the production containers;
- **3 runs per page; medians reported**, with the TBT range;
- every image checked to be built after the last code commit before its numbers were used.

Runner and summariser: `scripts/frontend/lighthouse.sh`, `scripts/frontend/lighthouse_summary.py`. Raw JSON is gitignored.

### Lighthouse (medians of 3)

| Page | Build | Form | Perf | A11y | BP | SEO | FCP | LCP | CLS | TBT median (range) | Transfer |
|---|---|---|--:|--:|--:|--:|--:|--:|--:|--:|--:|
| landing | local | desktop | 100 | 100 | 78 | 63 | 0.25 s | 0.25 s | 0.000 | 23 ms (21–23) | 400 KB |
| landing | local | mobile | 98 | 100 | 78 | 63 | 0.91 s | 0.91 s | 0.000 | 154 ms (128–227) | 391 KB |
| overview | local | mobile | 96 | 100 | 78 | 63 | 0.76 s | 0.76 s | 0.000 | 233 ms (229–252) | 293 KB |
| campaign-planner | local | mobile | 90 | 100 | 78 | 63 | 0.91 s | 0.91 s | 0.000 | 417 ms (298–459) | 430 KB |
| scoring | local | mobile | 95 | 100 | 78 | 63 | 0.76 s | 0.76 s | 0.000 | 263 ms (224–278) | 322 KB |
| target-a | local | mobile | 92 | 100 | 78 | 63 | 0.91 s | 0.91 s | 0.000 | 345 ms (343–348) | 432 KB |
| target-b | local | mobile | 94 | 100 | 78 | 63 | 0.91 s | 0.91 s | 0.000 | 290 ms (288–331) | 426 KB |
| landing | public | mobile | 96 | 100 | 78 | 63 | 0.91 s | 0.91 s | 0.000 | 210 ms (197–296) | 389 KB |
| overview | public | mobile | 96 | 100 | 78 | 63 | 0.76 s | 0.76 s | 0.000 | 225 ms (222–259) | 289 KB |

**Reading:**
- **LCP and CLS match the 2026-11-26 audit on every page:** LCP ≤ 0.91 s and CLS 0.000, inside the "good" thresholds (lab).
- **TBT** is within run-to-run noise of the earlier single runs, or lower. The planner's earlier 333 ms lies inside today's 298–459 ms spread, so no change is claimed. TBT stays above the 200 ms lab mark on chart-heavy pages (follow-up F-03, unchanged).
- **A regression found and fixed in this pass.** The first set of runs showed **mobile LCP of 3.1–3.7 s on every workspace page.**
  - Cause: the Loop 5 page fade started the server-rendered page at opacity 0. Chrome does not count it as the largest paint until the next main-thread paint after hydration.
  - Fix: the first page is no longer faded; only later client-side route changes are (unit test and e2e, both failing first).
  - The table above is the rerun after the fix.

### Route JavaScript at 390 px (e2e `budgets.spec.ts`)

**Correction after the Loop 6 review.** The first version of this table said the phone landing fell 32% (376 → 255 KiB). **That was a measurement artifact, not a saving.** The spec copied the 2026-11-26 method, a single 4,000 px scroll, which undercounts in two ways:
- **It stops at 4,900 px.** The phone landing is now about 9,600–9,900 px tall, so the measurement missed 4 of the 19 script files a phone visitor downloads (143 KiB).
- **It jumps.** Code that loads only when something scrolls into view (deferred charts, Next.js prefetch of links) is skipped when the page jumps past it. The local overview is 3,212 px tall, well inside the window, yet reading it to the bottom downloads 314 KiB, not 188.

**Like-for-like with 2026-11-26** (the same method on both days):

| Page (mobile) | Lighthouse first-load script transfer, 2026-11-26 → 2026-11-27 (median of 3) |
|---|---|
| landing (local and public) | 258.0 → 268.2 KiB (+3.9%) |
| overview (local and public) | 197.4 → 198.4 KiB (+0.5%) |
| campaign-planner | 329.7 → 330.9 KiB (+0.4%) |
| scoring | 205.7 → 206.7 KiB (+0.5%) |
| target-a | 321.2 → 322.0 KiB (+0.3%) |
| target-b | 321.2 → 322.0 KiB (+0.3%) |

Two routes have no Lighthouse run. With the old 4,000 px method on both days, `/methodology` went from 230 to 240 KiB (+4.4%). `/app/data-quality` went from 184 to 185 KiB local (+0.5%) and from 192 to 194 KiB public (+1.3%). Every like-for-like change is within the 10% limit.

**New budget baseline: read to the bottom (2026-11-27, after Loop 6).** This is what a phone visitor downloads reading the page to the end, including Next.js's prefetch of links that scroll into view. Each route gets a fresh 390 × 900 context and scrolls half a screen at a time. The measurement ends when the network has been quiet for 500 ms and the page has stopped growing. These figures can't be compared with the 2026-11-26 table.

| Route | Local KiB (files) | Public KiB (files) |
|---|---|---|
| `/` | 398 (19) | 398 (19) |
| `/methodology` | 255 (15) | 255 (15) |
| `/app/overview` | 314 (14) | 198 (13) |
| `/app/target-a` | 317 (14) | 320 (14) |
| `/app/scoring` | 196 (13) | 196 (13) |
| `/app/data-quality` | 185 (11) | 194 (12) |

- **Budget:** each of these six routes may grow by at most 10% over this baseline. The spec enforces that, and also fails if it did not reach the bottom of a page. `campaign-planner`, `target-b`, `explainability` and `system` have no budget yet. No phone route downloads the 3D chunk.
- **3D chunk** (desktop landing only): **248,742 B encoded** against a 262,000 B budget (e2e `hero-scene.spec.ts`).
- **Draw calls:** 33–34 per frame at every stop (budget 40), at most 53,426 triangles (Loop 3 capture).

### 3D lifecycle and memory (e2e `hero-lifecycle.spec.ts`, SwiftShader)

- **Five landing ↔ workspace round trips by client-side links:**
  - after each visit, every WebGL context the landing created (the capability probe and the scene) is lost or released;
  - 12 created and 11 released at the end, the one left being the scene on screen;
  - there is never more than one canvas.
- **JS heap after a forced garbage collection:** 12.9 → 14.7 MB over the five cycles (+1.8 MB, budget < 10 MB). Chromium `performance.memory`, lab.
- **After a WebGL context loss** the static picture shows. Returning to the landing mounts the 3D scene again, with no page errors.
- **Under reduced motion**, going from the workspace to the landing never asks for a WebGL context.

### 3D hero checks, current scene (supersedes the table above for the Signal Observatory)

| Requirement | Evidence |
|---|---|
| Render loop sleeps when not visible | canvas stays mounted once shown and stops drawing (`frameloop="never"`) while more than 200 px off-screen; no context churn (Loop 2 fix) |
| DPR | [1, 1.5] below 1024 px, [1, 2] above |
| GPU preference | `powerPreference: "high-performance"` (changed from `"low-power"` in Loop 2 without a plan item; on dual-GPU laptops this may wake the discrete GPU; recorded as a deferred minor) |
| Disposal | geometries and materials disposed on unmount (`useDisposable`); context released on unmount (lifecycle spec above) |
| Pause | visible Pause/Play remembered for the session; paused mode renders on demand only |

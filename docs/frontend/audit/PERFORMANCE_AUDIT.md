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

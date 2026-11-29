# Bug-fix register: frontend audit 2026-11-26

Branch `audit/frontend-reverse-engineering`, from `master` at `9397d71`.

Every fix followed one loop:

1. hypothesis;
2. reproduction on the baseline images;
3. root cause;
4. smallest fix;
5. a regression test that failed before and passes after;
6. a wider check: lint, types, unit, Docker e2e, public-build scan.

"Before" evidence is the baseline run of the Playwright probes (R1–R11) and the new unit tests
against the baseline code. "After" evidence is the same probes and tests on the fixed images (gate
run 2, 22/22 probes passed) and the final verification in `FINAL_VERIFICATION_MATRIX.md`.

| ID | P | Defect | Root cause | Fix (files) | Regression tests | Before → after |
|---|---|---|---|---|---|---|
| BUG-01 | P1 | Planner number field: deleting "10" and typing "25" gave **100** | The controlled input converted every keystroke with `Math.round(Number(raw))` and clamped it to 1–100, so an empty field became 1 at once, and typing "25" after that made "125" → 100 | Keep a separate `draft` string. Apply a value only when it is a whole number from 1 to 100. Otherwise mark the field `aria-invalid`, show "Enter a whole number from 1 to 100. Still showing N%.", and restore on blur. The slider and Reset clear the draft (`components/dashboard/planner.tsx`) | `audit-regressions.test.tsx` (2); `e2e/app.spec.ts` "the number field can be cleared and retyped" | probe R1: `100` → `25`; unit: `'1'` → `''` |
| BUG-02 | P2 | Two `/api/health` requests on load and two timers on the System page; a slow older reply could overwrite a newer "Check again" | Every `useHealth()` call owned its own state, interval and fetch | One module-level health store shared through `useSyncExternalStore`. One timer at the shortest requested interval, one initial request, and a sequence number so only the newest reply is applied (`components/shell/api-status.tsx`) | unit: "share one /api/health request", "slow older response never overwrites"; `e2e/api.spec.ts` "one /api/health request on load" | probe R2: 2 → 1 request |
| BUG-03 | P1 | A score that arrived after switching model or pressing Reset appeared under the newly selected model's form | `submit` always applied its response; nothing cancelled or checked the in-flight request | `AbortController` per request. Switching model, Reset, a new submit or unmounting aborts it, and a response is applied only if its request is still current (`components/scoring/scoring-playground.tsx`) | unit: "switching to Target B while a Target A score is pending"; `e2e/api.spec.ts` "switching model while a score is pending" | probe R3: result shown → none |
| BUG-04 | P2 | An offline browser was reported as "API unreachable" | Any fetch failure was mapped to `unreachable` | Check `navigator.onLine` before and after a failure, and report a new client-only `offline` state ("Browser offline · API status unknown"). Re-check automatically on the `online` event. Scoring says "This browser is offline. Nothing was sent…" (`api-status.tsx`, `scoring-playground.tsx`, `lib/schemas/api.ts`) | unit: "offline browser is reported as offline … nothing is fetched"; `e2e/api.spec.ts` "offline is reported as offline, then recovers" | probe R4: no offline state → offline, then healthy again |
| BUG-05 | P2 | `/api/health` and `/api/models` returned **200** for `not_configured`, `unreachable` and `waking`, while `/api/score` used 503/502/504 | Each route had its own status mapping; the read routes had none | Shared `httpStatusFor(code)` in `lib/api/server.ts`, used by all three routes. A degraded but answering API stays 200 with `state: "degraded"` in the body (documented contract) | `app/api/bff-status.test.ts` (3); `e2e/public.spec.ts` "read endpoints answer 503" | probe R5: 200/200 → 503/503 |
| BUG-06 | P2 | `/api/score` buffered the whole body before applying the 64 KB cap when `Content-Length` was absent | `await req.text()` reads the full stream | `readBounded()` streams the body and cancels the reader once the cap is passed (`app/api/score/[target]/route.ts`) | `bff-status.test.ts` "answers 413 without consuming a 1 MB chunked upload" | 1,048,576 bytes read → ≤ 98,304 |
| BUG-07 | P2 | The WebGL support probe kept a live GPU context | `getContext()` with no release | Release it with `WEBGL_lose_context.loseContext()` (`components/landing/hero-visual.tsx`) | unit "calls WEBGL_lose_context.loseContext" | not released → released |
| BUG-08 | P1 | No CI | `.github/workflows/` was empty | `.github/workflows/ci.yml`: `web` (lint, types, unit, full build, public build + scan, npm audit), `python` (pytest), `public` (Docker public image + Playwright/axe) | the workflow itself; simulated locally on a clean export: web job green, python 234 passed / 14 skipped | none → added; **not yet run on GitHub** (needs a push) |
| BUG-09 | P2 | `.env.example` listed one of five settings | not updated when the publication gate was added | documents all five, with safe defaults and warnings (`apps/web/.env.example`) | review | – |
| BUG-10 | P2 | `Dockerfile.web` `ENV` had lost its line continuations | an earlier scripted edit | three-line `ENV` restored | Docker build | – |
| BUG-11 | P2 | `DESIGN_SYSTEM.md` missing the withheld components and diagrams | doc drift | table rows added | review | – |
| BUG-12 | P2 | After the API went down, `/api/models` could still serve the old cached "available" metadata (up to 60 s), so the scoring form appeared and then failed | Failures were not cached, **but did not clear** the earlier success | Cache only successes and drop the cache on any failure (`lib/api/server.ts`) | `server.test.ts` "after a failed fresh check, the next request does not return the old cached success" | unit RED → GREEN |
| A11Y-01 | P2 | The sidebar collapse button had `aria-expanded` but no `aria-controls` | – | `aria-controls="workspace-sidebar"` (`workspace-shell.tsx`) | axe; code review | – |
| BUG-13 | P2 | **Text resized to 200 % (WCAG 1.4.4)**: 8 of 10 routes scrolled sideways at 1280 px (page 1303–1508 px wide in a 1265 px viewport). Found by the new text-resize test | Five causes: (1) the header label cluster was `sm:flex-nowrap sm:shrink-0`; (2) a `1.2fr/1fr` grid on Target A could not shrink below content; (3) the 4-up KPI grid had fixed columns, too narrow for enlarged numbers; (4) long source paths in chart captions had no break points; (5) integrity-check rows were flex items whose text could not shrink | (1) header row and cluster may wrap (no change at normal sizes: the breadcrumb has a 0 flex basis); (2) `minmax(0,…)` columns; (3) `MetricGrid` uses `repeat(auto-fit, minmax(min(100%,9rem),1fr))`; (4) `overflow-wrap: break-word` on `body`; (5) `min-w-0` + `overflow-wrap:anywhere` on the check text (`workspace-shell.tsx`, `target-a/page.tsx`, `dashboard/layout.tsx`, `globals.css`, `data-quality/page.tsx`) | `e2e/a11y-responsive.spec.ts` "text resized to 200 %" (10 routes); all width checks still pass | 8 routes failing → 10/10 pass |

## Test changes that were not product fixes

| Change | Why |
|---|---|
| Vitest `testTimeout` 5 s → 20 s | On a clean Linux container with a bind-mounted checkout, the first test in a file (cold imports of pages, Recharts, Radix) took 5–8 s. Two **existing** page tests and two new ones timed out. With the higher limit, all pass (simulated CI) |
| Public-build tests moved to `e2e/public.spec.ts` | Lets CI run them without model bundles; adds axe on all 10 public routes and console-error checks |
| `e2e/resilience.spec.ts` added | Repeatable fault injection driven by `SCENARIO` (see `audit/RESILIENCE_TEST_REPORT.md`) |
| Widths 360 and 1920 added; text-at-200 % test; deep-link, back/forward and focus-indicator tests | turn the audit probes into permanent checks |

No snapshot was updated to hide a regression. No privacy, CSP, validation, publication or
provenance control was weakened.

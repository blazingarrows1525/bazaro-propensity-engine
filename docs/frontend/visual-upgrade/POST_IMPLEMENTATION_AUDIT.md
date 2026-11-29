# Post-implementation audit — Signal Studio upgrade (Loop 9, the brief's LOOP 10)

The final audit of `feature/immersive-bazaro-frontend`, 2026-11-28 to 2026-11-29. It covers the brief's
LOOP 10: "Inspect the final diff, test outputs, screenshots, public build, Docker images and docs.
Re-run all appropriate suites. Produce an implementation summary with exact evidence."

Every number names the log, test or file it comes from. NOT TESTED marks what nobody checked.

## Loop report (brief §19)

**Loop:** 9, the brief's LOOP 10, final audit. Plan: `LOOP_9_PLAN.md` (kept outside the repository).

**Goal:** Audit the whole upgrade as it will be handed over, close the gaps the evidence shows, and write
the implementation summary and the §18 documents.

**Files inspected:**
- the branch diff against `origin/master` (77 commits, 146 files at the review);
- every test suite and its logs;
- the before/after screenshots;
- the public build as served;
- the seven Docker images;
- the committed documents.

**Files changed:**
- **Merge:** `README.md`, merging `origin/master` (PR #5).
- **Tests:**
  - `apps/web/e2e/links.spec.ts`, new;
  - `public.spec.ts`, `app.spec.ts` and `visual-qa.spec.ts`;
  - `hero-scene.spec.ts` and `hero-ui.test.tsx`.
- **App code:** `hero-controls.tsx`; a comment in `observatory-context.tsx`.
- **Documents:**
  - `README.md`, `PROJECT_PROGRESS.md`, `VISUAL_QA_AUDIT.md` and `DEPLOYMENT_RUNBOOK.md`;
  - the §18 and §14 documents in this folder.

**Research evidence:** none new; the reference research is `REFERENCE_RESEARCH.md` (Loop 0).

**Design decisions:** none; this loop changes no design. The open design questions are in
`REMAINING_IMPROVEMENTS.md` §1.

**Interactions implemented:** none new. One fix: the hero's Pause/Play control no longer carries a
pressed state its label contradicts (F9-01).

**Tests executed:**
- the §17 acceptance matrix below;
- three gap tests, each shown to fail on a planted fault before its pass counted;
- the final official run, `verify.sh --lighthouse`.

**Actual results:** every step of the final official run passed (`9d1f42b`); see "Final official run".

**Screenshots captured:**
- none new in this loop;
- `before-after/`: 8 curated pairs from Loop 8's sets (`SCREENSHOT_INDEX.md`);
- `docs/frontend/screenshots/`: refreshed by the final run.

**Known limitations:** see the end of this file.

**Next loop:** none in the brief. What remains is in `REMAINING_IMPROVEMENTS.md`.

## What the upgrade delivered

The landing page became the Signal Observatory:
- a procedural 3D scene with five stops, Pause/Play and Reset;
- a five-chapter scroll story it follows on wide screens;
- a static picture under reduced motion and on small screens, without WebGL, and after a context loss.

The rest of the product, loop by loop:
- **Interaction polish (Loop 4):** pressed, hover and busy states.
- **Workspace (Loop 5):** clearer panels and charts.
- **Measured (Loop 6):** performance and accessibility re-measured.
- **One Docker command (Loop 7):** a single official `verify.sh` with commit-labelled images and an image
  audit.
- **Independent visual QA (Loop 8):** 21 fixes, each with a test.

Loop by loop: `IMPLEMENTATION_PLAN.md`. Every fix: `BUG_FIX_REGISTER.md` (29 fixes).

**Data, labels, metrics, the model and the test protocol are unchanged.**
- No export, metric or report JSON changed.
- The one figure change, the SHAP beeswarm restyle, was owner-approved, and its script refuses to draw
  unless the recomputed shares equal `reports/evaluation/model_evaluation.json`.
- No dependency was added: `apps/web/package.json` and its lockfile are unchanged on the branch.

## §17 acceptance matrix

Spec names are under `apps/web/e2e/`. Every row's test runs in the final official run.

### 17.1 Functional
| Criterion | Evidence | Status |
|---|---|---|
| Every link navigates correctly | `links.spec.ts` (every internal link, both builds; new); `app.spec` CTAs, sidebar links, Target cards | PASS |
| Every visible button performs its named action | `interaction-states.spec` "no fake controls on <route>"; `hero-scene` stops, Pause, Reset; `api.spec` scoring; `app.spec` planner slider and field; `a11y-responsive` drawer and popover | PASS |
| Scene hotspots by pointer and touch; keyboard alternatives | `hero-scene` "choosing a stop…", "keyboard: arrows and Enter…"; `a11y-input` "tapping a stop opens its chapter" | PASS |
| Reset and pause work | `hero-scene` "choosing a stop … Reset returns to stop 1", "pause is remembered…" | PASS |
| Scroll story does not trap or hijack scrolling | `scroll-story` (takeover, chapter sync); `a11y-input` vertical swipe on the scene scrolls the page; touch-action pan-y | PASS |
| No runtime console errors | `app.spec` every route (errors collected); `hero-scene` "no console errors while the scene runs"; `public.spec` every route; Loop 8 probe: the only error is the 404 page's own 404 response | PASS |
| Back/forward correct | `app.spec` "deep links with query strings, back and forward work" | PASS |
| No fake API status or scoring output | `api.spec` health separates responded/loaded; `resilience` "no version is claimed as verified"; `public.spec` scoring disabled | PASS |
| Public deployment analytics-only/withheld | `public.spec` (10 tests incl. the new served-source test); fail-closed build scan (788 markers); the final review read the served public build (52 resources, 0 withheld values) | PASS |

### 17.2 Visual
| Criterion | Evidence | Status |
|---|---|---|
| Hero hierarchy, intentional art direction | Loop 8 reviewer (FINDINGS, RECHECK); Loop 9 reviewer's §22 judgement | Reviewer judgement |
| 3D depth and material quality | Loop 8 real-GPU pass (RTX 3060) screenshots; HiDPI NOT TESTED | PASS (1×), HiDPI NOT TESTED |
| No overlap with headline/CTA | `app.spec` "the hero visual never hides the text…"; `visual-qa` V-08, V-03; probe sceneText | PASS |
| Interactions noticeable but restrained | `interaction-states` (nudge, pressed); reviewer | PASS / reviewer |
| No unintended horizontal scroll at any width | `a11y-responsive` 10 widths and 200 % text; `a11y-input` "every route stays usable" | PASS |
| Workspace keeps a professional research tone | reviewer | Reviewer judgement |
| Target A/B colour and provenance distinction | `app.spec` provenance tests; `visual-qa` V-14; `public.spec` SYNTHETIC | PASS |
| Charts and values legible | `visual-qa` V-01, V-02, V-10, V-11, V-12, V-13; probe chart labels (0 under 11 px, 0 overlaps) | PASS (N-03 minor) |

### 17.3 Accessibility
| Criterion | Evidence | Status |
|---|---|---|
| axe WCAG 2.2 A/AA: no serious/critical | `a11y-responsive` per route; `a11y-input` ten widths; `public.spec`; `hero-scene`; `scroll-story` | PASS |
| Keyboard path verified | `a11y-input` focus walk forwards/backwards, no trap; `hero-scene` keyboard; `visual-qa` A-05 | PASS |
| Focus visible and unobscured | `app.spec` every focus stop visible; probe (ring missing 0); `visual-qa` A-05, V-03 | PASS |
| Reduced motion respected | `a11y-responsive`, `app.spec`, `scroll-story`, `visual-qa` V-15, `hero-lifecycle` | PASS |
| Touch alternatives present | `a11y-input` tap/swipe/drag; `visual-qa` V-04, N-01; `interaction-states` no stuck hover | PASS |
| Screen-reader labelling as far as tooling allows | axe names and roles; hero status text (live region); labelled regions | PASS (tooling) |
| Manual screen-reader pass | — | PENDING (human) |

### 17.4 Performance
| Criterion | Evidence | Status |
|---|---|---|
| Text/CTA visible before WebGL loads | `app.spec` "…arrive in the server HTML, before any script or WebGL" (new) | PASS |
| 3D scene lazy-loaded | `a11y-responsive` "the 3D chunk loads only on the landing page"; `hero-scene` chunk budget; dynamic import, ssr:false, IntersectionObserver | PASS |
| Workspace routes do not load Three.js | `a11y-responsive` (as above); `budgets.spec` "no 3D download" | PASS |
| WebGL failure never blanks the hero | `no-webgl.spec`; `hero-scene` context loss; `hero-lifecycle` | PASS |
| No repeated memory growth | `hero-lifecycle` five round trips: one canvas, no leaked context, flat memory | PASS |
| Core Web Vitals in view | Lighthouse lab (run): LCP ≤ 0.91 s, CLS 0.000; TBT above 200 ms on chart pages (F-03) | PASS except TBT (F-03) |
| Exact bundle and transfer changes against baseline | `PERFORMANCE_AUDIT.md` (route JS vs 2026-11-26), `budgets.spec` (110 %), Lighthouse transfer per page (run) | PASS |

### 17.5 Regression (all in `verify.sh`)
| Suite | Evidence | Status |
|---|---|---|
| Python suite | pytest (run) | Run |
| Web lint | `npm run check` (run) | Run |
| Strict TypeScript | `npm run check` (run) | Run |
| Vitest | `npm run check` (run) | Run |
| Playwright | e2e (run) | Run |
| Public build scanner | build step (run) | Run |
| Resilience scenarios | resilience (run) | Run |
| Data privacy/provenance tests | pytest privacy tests, `public.spec`, image audit (run) | Run |

## The final review (fresh reviewer, D-1)

- **Who and what:** a fresh agent, on the same model as every earlier loop's reviewer, reviewed
  `origin/master..8f618ac`. It got the brief's LOOP 10, §9, §13, §17, §20 and §22 and the plan's Review
  Focus, and drove both builds in Chrome on a real GPU. Its report is `loop9-review/FINAL_REVIEW.md`,
  kept outside the repository.
- **Verdict:** ready to hand over, with fixes. Critical 0, Important 3, Minor 11.
- **Public build:** clean as served. 52 resources (every route's HTML and RSC payload, plus each script,
  stylesheet and image) were searched for the scanner's 788 markers and 2,657 formatted export values,
  with 0 hits.
- **§22:** every statement "agree" or "partly agree".
- **What was done with the findings:**

  | Finding | Outcome |
  |---|---|
  | I-1: V-07 was measured at phone screen sizes | Confirmed: in every common phone's browser viewport the main button ended 16–332 px below the first screen. Corrected in the record (`46f9d15`, `b1ce64c`); then the owner chose a smaller picture on phones, and V-07 is fixed for common phones with four viewport tests (see below) |
  | I-2: two softened README statements | Fixed (`b1ce64c`) |
  | M-11: two older README inaccuracies | Raised to Important and fixed with I-2 |
  | I-3: tracked files cite untracked documents | Fixed: the cited design and Loop 0 documents are now committed; loop-plan citations point at `IMPLEMENTATION_PLAN.md` |
  | M-2: Pause/Play `aria-pressed` | Raised to Important and fixed (`bbfae44`) |
  | M-3, M-4, M-5: documentation | Corrected |
  | M-1, M-9 | To the owner's list |
  | M-6, M-7, M-8, M-10 | Deferred (`REMAINING_IMPROVEMENTS.md`) |

## Docker images

`docker image inspect` at the last official run before this audit (`6805936`). All seven carried that
commit's revision label:

| Image | Size |
|---|--:|
| api | 684 MB |
| dashboard | 772 MB |
| pipeline | 1,434 MB |
| web | 413 MB |
| web-public | 411 MB |
| web-test | 1,593 MB |
| web-e2e | 4,910 MB |

Two creation dates looked old, and both are BuildKit keeping the creation time of a fully cached build:
- `bazaro-pipeline` shows 2026-11-21. It holds only the Python requirements, and the code is mounted
  from the checkout at run time.
- `bazaro-api` and `bazaro-dashboard` show the `22a6571` build time, because their inputs did not change
  between those commits.

`verify.sh` refuses any image whose label is not the commit under test.

## Merges from `origin/master` during this loop

1. **`be5b746`:** PR #5, the knowledge map. It conflicted only in `README.md`, resolved as approved (D-3).
2. **`edd5364`, `eb7e38a` and `c9e7014`:** PRs #6–#8, merged by the owner. They add a Graphify section at
   the top of the README and its images; a `/knowledge-map` route added in PR #7 was reverted in PR #8.
   No app, test or Docker file changed, and the README's relative links all resolve.

## Final official run

`bash scripts/docker/verify.sh --lighthouse` on `9d1f42b`, from a clean build tree, 2026-11-29 (logs:
`reports/verification/20261128T191226Z/`, kept outside the repository). The commits after it change
documentation and the e2e-refreshed screenshots only.

| Step | Result |
|---|---|
| build | PASS; public scan OK, 788 data-derived and private markers checked, none found |
| images | 7 of 7 built from `9d1f42b` |
| stack | api, dashboard, web, web-public healthy |
| web-tests | 242 passed (lint, strict types, Vitest) |
| pytest | 257 passed |
| e2e | 191 passed, 4 skipped (3 resilience-scenario tests run by `resilience.sh`; the V-07 first-screen check, a `test.fixme` until the owner decides), retries off |
| resilience | 4 of 4 scenarios pass |
| audit self-test / audit | 2 of 2 canaries exact / 7 images, 0 findings |
| lighthouse | 27 runs, 27 usable, 0 failed |

**3D chunk:** 248,794 B encoded (budget 262,000), measured on the `9d1f42b` images by
`npx playwright test e2e/hero-scene.spec.ts --grep "chunk stays within budget" --reporter=json` (its
`3d-chunk-encoded-bytes` annotation).

**Route JavaScript at 390 px** (`budgets.spec.ts`, against the 2026-11-27 sizes): local −2.8 % to +1.0 %,
public −4.1 % to −1.3 %. These are byte-identical to the Loop 8 run.

**Lighthouse, medians of 3** (lab; mobile with default emulation):

| Page | Build | Form | Perf | FCP | LCP | CLS | TBT median (range) | Loop 8 TBT median | Transfer |
|---|---|---|--:|--:|--:|--:|--:|--:|--:|
| landing | local | desktop | 100 | 0.25 s | 0.25 s | 0.000 | 37 ms (27–145) | 15 ms | 395 KB |
| landing | local | mobile | 91 | 0.91 s | 0.91 s | 0.000 | 387 ms (352–424) | 178 ms | 395 KB |
| overview | local | mobile | 88 | 0.76 s | 0.76 s | 0.000 | 473 ms (379–492) | 227 ms | 296 KB |
| campaign-planner | local | mobile | 86 | 0.91 s | 0.91 s | 0.000 | 564 ms (536–598) | 330 ms | 434 KB |
| scoring | local | mobile | 89 | 0.76 s | 0.76 s | 0.000 | 440 ms (404–459) | 254 ms | 321 KB |
| target-a | local | mobile | 85 | 0.91 s | 0.91 s | 0.000 | 594 ms (591–644) | 354 ms | 437 KB |
| target-b | local | mobile | 85 | 0.91 s | 0.91 s | 0.000 | 586 ms (546–625) | 328 ms | 431 KB |
| landing | public | mobile | 90 | 0.91 s | 0.91 s | 0.000 | 399 ms (343–437) | 220 ms | 394 KB |
| overview | public | mobile | 92 | 0.76 s | 0.76 s | 0.000 | 360 ms (350–375) | 190 ms | 292 KB |

Accessibility 100, Best Practices 78 and SEO 63 on every page, as before.

**Reading:**
- **Unchanged:** FCP, LCP, CLS, transfer sizes and route-JavaScript bytes are identical to the Loop 8 run
  on every page.
- **TBT is higher, and the cause is the host.** Every page's TBT median rose 1.7–2.5×, which moved the
  performance scores 5–9 points.
  - The cause is the machine, not the code. Lighthouse's own CPU benchmark (`environment.benchmarkIndex`
    in each report) had a median of 1,933 in this run, against 2,660 in the Loop 8 run: a 27 % slower
    host.
  - The app's code between the two runs differs by one removed attribute and one comment.
  - TBT is the host's observed main-thread time scaled by the CPU slowdown, so it tracks host speed
    while byte counts do not.
  - No regression is claimed, and none is hidden. The TBT follow-up F-03 stands.
- **Lab numbers only:** no field Core Web Vital is claimed.

## After the final run: the owner's V-07 decision (2026-11-29)

The owner chose the smaller picture on phones. Below 768 px:
- the picture's height is capped at `max(5.5rem, 100svh − 36.5rem)`;
- its caption moves under it;
- the gap below it is 1 rem.

The 3D scene and the layout from 768 px up are unchanged. `e2e/visual-qa.spec.ts` checks four phone browser viewports, each with the button on the first screen and the caption under the picture: iPhone 13 (390 × 664), iPhone 15 (393 × 659), iPhone 14 Pro Max (430 × 740) and Pixel 7 (412 × 839). They replace the V-07 `test.fixme`.

The owner then chose a smaller phone hero, so the button reaches the first screen of narrower phones too:
- below 768 px the hero's gaps are 1 rem instead of 1.5 rem;
- below 390 px the headline is 2.25 rem and the eyebrow's letter-spacing 0.06em, so the eyebrow keeps to one line;
- below 360 px the headline is 1.875 rem (three lines instead of five), the eyebrow 0.6875 rem, the supporting
  text 1 rem and the top padding 1 rem.

A fifth named test checks the Galaxy S9+ (320 × 658). A sweep test checks every phone in Playwright's device
list, portrait and at least 560 px tall (`fa90072`, `1de207b`, `624431f`):
- before the change, it named 11 viewport sizes where the button ended below the first screen: 320 × 568 (iPhone SE),
  360 × 640 (Galaxy S5, Moto G4 and others), 384 × 640, 360 × 732 (Pixel 9 and 10), 360 × 740 (Galaxy S8),
  360 × 764 (Galaxy Z Flip 7, Z Fold 7 cover), 360 × 780 (Galaxy S24), 360 × 804 (Galaxy Z Flip 6),
  375 × 629 (iPhone 12 and 13 mini), 375 × 635 (iPhone 11 Pro) and 390 × 651 (iPhone 16e and 17e);
- after it, none. The tightest are the iPhone 16e and 17e (390 × 651), with 11 px to spare.

## Release run

`bash scripts/docker/verify.sh --lighthouse` on `624431f`, from a clean build tree, 2026-11-29 (logs:
`reports/verification/20261128T225940Z/`, kept outside the repository). This is the code that goes to
production; the commits after it change documentation only.

| Step | Result |
|---|---|
| build | PASS; the public image came from the build cache, whose layer ran the fail-closed scan when it was built from the same sources |
| images | 7 of 7 built from `624431f` |
| stack | api, dashboard, web, web-public healthy |
| web-tests | 242 passed (lint, strict types, Vitest) |
| pytest | 257 passed |
| e2e | 197 passed, 3 skipped (the resilience-scenario tests run by `resilience.sh`), retries off |
| resilience | 4 of 4 scenarios pass |
| audit self-test / audit | 2 of 2 canaries exact / 7 images, 0 findings |
| lighthouse | 27 runs, 27 usable, 0 failed |

**Lighthouse, medians of 3** (lab; mobile with default emulation; host benchmark index 1,930, against 1,933 in
the `9d1f42b` run, so the two runs are comparable):

| Page | Build | Form | Perf | FCP | LCP | CLS | TBT median (range) | Transfer |
|---|---|---|--:|--:|--:|--:|--:|--:|
| landing | local | desktop | 100 | 0.25 s | 0.25 s | 0.000 | 52 ms (47–56) | 396 KB |
| landing | local | mobile | 91 | 0.91 s | 0.91 s | 0.000 | 382 ms (368–421) | 396 KB |
| overview | local | mobile | 90 | 0.76 s | 0.76 s | 0.000 | 403 ms (399–602) | 297 KB |
| campaign-planner | local | mobile | 84 | 0.91 s | 0.91 s | 0.000 | 616 ms (545–663) | 435 KB |
| scoring | local | mobile | 89 | 0.76 s | 0.76 s | 0.000 | 433 ms (364–538) | 321 KB |
| target-a | local | mobile | 84 | 0.91 s | 0.91 s | 0.000 | 616 ms (585–619) | 437 KB |
| target-b | local | mobile | 85 | 0.91 s | 0.91 s | 0.000 | 584 ms (543–614) | 431 KB |
| landing | public | mobile | 91 | 0.91 s | 0.91 s | 0.000 | 390 ms (347–448) | 395 KB |
| overview | public | mobile | 92 | 0.76 s | 0.76 s | 0.000 | 347 ms (319–352) | 293 KB |

Accessibility 100, Best Practices 78 and SEO 63 on every page. Against the `9d1f42b` run on the same host
speed: FCP, LCP and CLS are identical, transfer is within 1 KB, and the TBT medians sit inside both runs'
ranges. The V-07 change is CSS classes only.

## Known limitations

- **V-07 below 560 px of height:** phones shorter than that (the 2013 Lumia 520) and fold-phone cover screens still need a scroll to reach the main button. Every phone measured is a Playwright device descriptor in Chromium, not a real device.
- **TBT** stays above the 200 ms lab mark on chart-heavy pages (F-03).
- **NOT TESTED:**
  - a human screen-reader pass (PENDING, as §17.3 allows);
  - real phones and tablets, iOS Safari, Firefox and hybrid touch laptops;
  - displays at 2× and above;
  - motion on integrated or low-end GPUs.
- **Lab numbers only:** no field Core Web Vital is claimed.

## After the release: F-11 (2026-11-29)

The brief's §12.2 asks that withheld public routes not load unnecessary chart modules, if the F-11
finding can be fixed without compromising the architecture. It could:
- Each withheld page's full body moved to `src/views/<page>.tsx`.
- The public build aliases those modules to a stub, the same fail-closed mechanism that stubs the
  data files.

Target A, Target B, explainability and the planner each dropped the 457 KB (raw) Recharts chunk. Each
now loads 13 scripts, 231 KB gzip, like the overview (`docs/frontend/audit/PERFORMANCE_AUDIT.md`). The
new test failed first on all four pages, and its control shows the local build still loads the library.

Official run: `bash scripts/docker/verify.sh --lighthouse` on `de303f2`, clean tree, every step PASS.

| Step | Result |
|---|---|
| Images | 7 of 7 built from the commit; public build scan OK (788 markers) |
| Web tests | 242 passed |
| pytest | 257 passed |
| e2e | 198 passed, 3 skipped (one more: the F-11 test) |
| Resilience | 4 of 4 scenarios |
| Image audit | canary self-test 2 of 2; 0 findings over 7 images |
| Lighthouse | 27 of 27 runs usable |

LCP (0.76–0.97 s) and CLS (0) are unchanged on every page, and Accessibility is 100 everywhere. TBT
medians are higher than in the release run. Lighthouse's own benchmark shows a much slower host for this
run (index 900–1,850 against about 1,930), and the local build's pages did not change, so this is not
read as a regression. The F-11 effect itself is measured on the public build's script bytes above.

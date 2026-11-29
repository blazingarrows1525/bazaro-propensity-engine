# Bug-fix register — Signal Studio upgrade

Every `fix` commit on `feature/immersive-bazaro-frontend`, from `git log --grep '^fix'` over
`origin/master..HEAD`, compiled at the final audit (Loop 9, 2026-11-28). Each row gives what was wrong,
why, and what guards the fix now. Every guard listed runs in `scripts/docker/verify.sh`. Findings
numbered V-nn, A-nn and N-nn are described in full in `docs/frontend/audit/VISUAL_QA_AUDIT.md`. The Loop 9
fix pass added one code fix (F9-01); its other items were a test correction and documentation.

| Commit | Loop | What was wrong | Cause | Guard |
|---|---|---|---|---|
| `4c5e587` | 2 | Scrolling away from the hero and back left the static fallback for the rest of the visit | The canvas unmounted off-screen, and React Three Fiber's forced context loss on unmount was reported as a failure | `e2e/hero-scene.spec.ts` "scrolling the hero away and back keeps the 3D view"; `hero-visual.test.tsx` |
| `fd1bab8` | 3 | Architecture labels overlapped; the phone layout was a sideways-scrolling drawing | Fixed label positions in the SVG; no phone layout | `architecture.test.tsx` |
| `f44b42a` | 3 | Taking over a stop button's scroll left the camera on the button's target; the pinned scene did not fit laptop windows | The scroll lock did not re-check the chapter on the focus line when it opened; the scene frame was not capped to the window height | `scroll-story.spec.ts`, `hero-scene.spec.ts`, `chapter-sync.test.ts`, `hero-ui.test.tsx` |
| `b6e41f3` | 4 | The last block on the landing could stay faded; the Target card link lost the site focus outline | A bottom margin on the reveal observer | `reveal.test.tsx`; `app.spec.ts` focus-indicator test |
| `06a7fc0` | 4 | A fast scroll could leave a block faded | IntersectionObserver only sees a block on screen at a rendered frame | `reveal.test.tsx` |
| `88aa682` | 4 | A focused button that turned busy lost focus to `<body>`; reveals armed before any scroll | Chromium drops focus from a disabled button | `interaction-states.spec.ts` "a busy button gives keyboard focus back…"; `button.test.tsx`; `reveal.test.tsx` |
| `c2b1ccd` | 4 | The camera followed chapters a stop scroll passed | Chromium can fire `scrollend` just after a smooth scroll starts | `scroll-story.spec.ts`; `chapter-sync.test.ts` |
| `19fe1c0` | 5 | The scroll lock still opened mid-scroll on a busy main thread | Timing heuristics on `scrollend` | `scroll-story.spec.ts`; `chapter-sync.test.ts` |
| `8634643` | 5 | A press on Reset during a stop scroll was undone | A pointer press counted as a scroll takeover | `chapter-sync.test.ts` |
| `2988b0c` | 5 | A tap on a control counted as a takeover; Reset could be overridden; the sidebar showed content while animating | `touchstart` counted as scrolling; pending re-checks survived Reset | `chapter-sync.test.ts`; `workspace-shell.test.tsx` |
| `b9be823` | 6 | Mobile LCP on every workspace page was 3.1–3.7 s (was 0.76–0.91 s) | The Loop 5 page fade started the server-rendered page at opacity 0 | `app.spec.ts` "the first page is never faded in…"; `workspace-shell.test.tsx`; Lighthouse |
| `9e771ec` | 7 | The dashboard image carried two household-keyed samples | `COPY` of the sample and of `reports/synthetic/` | `tests/test_docker_context.py`; the image audit (`audit_images.sh`) |
| `bb68e46` | 7 | `verify.sh` printed an empty line for a cached public build's scan | The scan line exists only when the build layer runs | No automated test; checked on the official run's own output |
| `6ab8bb4` | 7 | `verify.sh` printed an empty web-tests result | Vitest colours its summary | No automated test; checked on the official run's own output |
| `98d50b5` | 7 | The documented scripts failed with "Permission denied" outside Git Bash | Scripts were mode 100644 | `tests/test_docker_context.py` |
| `fa74845` | 7 | On Docker Desktop the dashboard reported healthy, then threw on the sample page | A missing bind source becomes an empty folder; `exists()` accepted it | `tests/dashboard/test_dashboard.py`; `tests/test_docker_context.py` |
| `e534867` | 7 | A run could start without its model bundles or ports and fail late, or recreate the API on the wrong port | No preflight | No automated test; `preflight.sh` runs at the start of every `verify.sh` and `resilience.sh` |
| `d29d59a` | 7 | A run with edited tests or scripts still reported a clean commit | The dirty check covered only the build contexts | No automated test; checked on the official run's own output |
| `523102b` | 7 | The image audit missed large, BOM, JSON-lines and compressed files and other datasets' keys | Size cap and narrow patterns | `scripts/docker/audit_selftest.sh` (two canary images must give exactly their planted findings) |
| `22ae177` | 8 | V-08, V-03, V-15, V-07, A-01 (hero and scroll story) | See the audit | `e2e/visual-qa.spec.ts` "hero and 3D" |
| `af7cf07` | 8 | V-01, V-02, V-04, V-05, V-17 (charts) | See the audit | `visual-qa.spec.ts` "charts"; `fit-label.test.ts` |
| `05ceefc` | 8 | V-06, V-11, V-09, V-10, V-13, V-12 (narrow widths) | See the audit | `visual-qa.spec.ts` "narrow widths"; `tests/test_figures.py` |
| `132fcef` | 8 | V-14 SYNTHETIC badges had a solid border | Plain `border` class | `visual-qa.spec.ts` "V-14" |
| `b426e44` | 8 | V-16 scoring feature groups had no disclosure cue | A flex `<summary>` drops the native marker | `visual-qa.spec.ts` "V-16" |
| `22a6571` | 8 | V-18 the 404 page had no site header or footer | Rendered outside the marketing layout | `visual-qa.spec.ts` "V-18" |
| `5770811` | 8 | A-05 focus could sit hidden under the evidence band | A control inside the viewport but covered is not scrolled into view | `visual-qa.spec.ts` "A-05"; `band-clearance.test.ts` |
| `567ee93` | 8 | N-01 a tap-opened chart tooltip never closed | Recharts' click trigger only moves the tooltip | `visual-qa.spec.ts` "N-01" (two tests) |
| `bbfae44` | 9 | F9-01 a paused hero read "Play, toggle button, pressed" to screen readers | The Pause/Play control swapped its label and also set `aria-pressed` | `hero-ui.test.tsx`; `hero-scene.spec.ts` |
| `fa90072`, `1de207b`, `624431f` | 9 | V-07 on 11 listed phone viewport sizes the main call to action ended below the first screen (among them Pixel 9 and 10, Galaxy S8 and S24, iPhone 12 and 13 mini, iPhone 16e, iPhone SE) | The phone hero was sized for a 390 px screen: a fixed-height picture and a headline that ran to five lines below 390 px | `visual-qa.spec.ts` "V-07: every phone in Playwright's device list" and five named phones |

**Totals:** 29 fixes across Loops 2–9. 25 have an automated guard. The 4 without one are
`verify.sh`/preflight behaviour (`bb68e46`, `6ab8bb4`, `e534867`, `d29d59a`), and each official run's
output shows them working.

**After the release (2026-11-29):** `de303f2` fixes F-11, a performance finding from the Loop 6 audit. The public build's withheld pages downloaded the chart library although they render no chart, because each page module imported its chart components at the top. Guard: `e2e/public.spec.ts` "F-11: withheld pages do not download the chart library".

# Test plan — Signal Studio upgrade

Every suite that checks the upgrade, what it covers, how to run it, and its count at the latest official
run. Compiled at the final audit (Loop 9, 2026-11-28). Every suite runs in Docker, against images built
from the commit under test.

## One command

```bash
bash scripts/docker/verify.sh               # every suite below, with its real exit code
bash scripts/docker/verify.sh --lighthouse  # the same, plus Lighthouse lab runs (3 per page)
```

`verify.sh` builds the seven images labelled with the commit, refuses stale ones, starts the stack and
runs each suite in turn. It prints one line per step and keeps the logs in `reports/verification/<time>/`.
The manual commands are in `docs/frontend/DEPLOYMENT_RUNBOOK.md` §1. Git Bash or another POSIX shell is
needed.

## Suites

| Step | What runs | Covers | Count at the latest official run (`f0bed6a`, 2026-11-28) |
|---|---|---|---|
| build | Every image, including the public build | The public build fails closed if a data-derived or private marker reaches its output (`apps/web/scripts/scan-public-build.mjs`) | Scan OK, 788 markers |
| web-tests | `npm run check` in `bazaro-web-test` | ESLint, strict TypeScript, Vitest: 33 unit-test files (components, chart helpers, observatory state and geometry, chapter sync, formatting, schemas) | 242 passed |
| pytest | `tests/` in the pipeline image | The data pipeline, labels, features, models, the API, the dashboard, the web export and its privacy tests, the Docker context, CI and figures | 257 passed |
| e2e | Playwright 1.65.1 + axe in `bazaro-web-e2e`, against both builds | See the spec table below | 187 passed, 3 skipped |
| resilience | `scripts/docker/resilience.sh`: healthy, API down, model missing, checksum mismatch | The app degrades honestly and the API is always restored | 4 of 4 |
| audit-test / audit | `audit_selftest.sh`, then `audit_images.sh` over the 7 images | No household rows, raw data, model bundles or secrets in any image; the audit must catch two planted canaries exactly | 2 of 2 canaries; 0 findings |
| lighthouse | `scripts/frontend/lighthouse.sh` (only with `--lighthouse`) | Lab performance, accessibility, best practices and SEO, 3 runs per page | 27 of 27 usable |

## e2e specs (`apps/web/e2e/`)

| Spec | Tests at the latest run | What it checks |
|---|--:|---|
| `a11y-responsive` | 39 | axe per route, no overflow at ten widths and at 200 % text, drawer and popover behaviour, reduced motion, 3D fallbacks, the 3D chunk on the landing only |
| `visual-qa` | 34 | One test per Loop 8 finding (V-01…V-18, A-01, A-05, N-01) |
| `app` | 30 | Every route renders real values; the 404; CTAs; Target cards; transitions; navigation, deep links, back and forward; focus indicators; skip link; provenance; the planner |
| `public` | 17 | The public build: results withheld, no API request, no headline value in text or source, scoring disabled, axe |
| `hero-scene` | 16 | Stops, Pause, Reset, keyboard, the cut-off slider, chapters, context loss, no console errors, axe, the 3D chunk budget |
| `scroll-story` | 10 | Chapter sync, stop scrolls and takeovers, deep links to chapters, laptop fit, reveals, axe |
| `a11y-input` | 10 | Touch (tap, swipe, drag), keyboard walks, the popover, axe at ten widths |
| `api` | 9 | Health, scoring for both targets, invalid input, the BFF's allowlist, security headers, offline recovery |
| `resilience` | 7 | Scenario-only checks run by `resilience.sh` (3 skipped in the main run) |
| `interaction-states` | 6 | Pressed and hover states, nudges, no stuck hover on touch, no fake controls, busy-button focus |
| `contrast` | 6 | The WCAG contrast maths used by the visual probe |
| `hero-lifecycle` | 3 | WebGL contexts, canvas count and memory over round trips; context loss; reduced motion |
| `budgets` | 2 | Route JavaScript at 390 px in both builds against the 2026-11-27 sizes |
| `no-webgl` | 1 | The landing works with WebGL disabled |
| `links` | 2 (added in Loop 9) | Every internal link on every page, both builds |

The Loop 9 gap tests (`links`, a served-source test in `public` and a server-HTML test in `app`) and the
V-07 `test.fixme` were added after that run. The final run on `754b1b1` counts them: e2e 191 passed and
4 skipped, with the other suites unchanged (`POST_IMPLEMENTATION_AUDIT.md`).

The V-07 fixes then replaced the `test.fixme` with five named phones and one sweep over Playwright's phone device list (`visual-qa.spec.ts`, "hero and 3D"). The release run on `6d43c07` counts e2e 197 passed and 3 skipped (the resilience-scenario tests).

## The visual capture harness (not a pass/fail suite)

`bash scripts/frontend/visual_capture.sh <set>` takes a named screenshot set and a layout probe:
overflow, small targets, focus walk, chart labels, and the contrast of text over the canvas.
`visual_compare.sh` pairs two sets by name. See `SCREENSHOT_INDEX.md`.

## Rules every test follows

- **Fixes are test-first.** A fix starts with a test that fails for the reported reason. A test added to
  cover a gap is shown to fail on a planted fault before its pass counts.
- **Retries are off** in the official run (`--retries=0`). A failure is kept, its root cause found and
  fixed, never retried away or loosened (brief §19).
- **Not tested:** real devices, a human screen-reader pass and high-DPI displays (`ACCESSIBILITY_PLAN.md`).

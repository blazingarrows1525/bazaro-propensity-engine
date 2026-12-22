# Screenshot index — Signal Studio upgrade

Where every screenshot of the upgrade lives, what each set shows and how to retake it. Compiled at the
final audit (Loop 9, 2026-11-28). No screenshot was edited. Every set was captured by a script in Docker,
against images built from a named commit.

## Committed: before and after (`before-after/`)

Eight side-by-side pairs, copied unchanged from `screenshots/loop8/compare/baseline-vs-final/`. Each
pair has the Loop 0 baseline on the left (2026-11-26, before any change) and the final set on the right
(images built from `22a6571`, 2026-11-28). The phone landing pair was retaken after V-07 (below). They show the first screen only; changes lower on a page are
in the full sets.

| File | Build, width | What changed |
|---|---|---|
| `landing-local-1440.png` | local, 1440 | The floating-cube hero is replaced by the Signal Observatory: numbered stops on the scene, Pause and Reset, "1 of 5 explored", the caption on its own backing, and a stop note under the scene |
| `landing-public-1440.png` | public, 1440 | The same hero; the evidence block below it stays withheld in the public build |
| `landing-local-390.png` | local, 390 | On phones the picture now sits between the headline and its supporting text (G-16), and the stop list follows the buttons. Since the owner's V-07 decision the picture is smaller, so "Explore the workspace" is on the first screen. The right side was retaken on 2026-11-29 from images built from `de303f2` (`visual_capture.sh v07-final --grep "pages local 390"`, then `visual_compare.sh baseline loop8/v07-final`) |
| `overview-local-1440.png` | local, 1440 | The target panels lay their four metrics out 2 × 2 with definitions beside their labels (Loop 5); the SYNTHETIC badge is dashed (Loop 8, V-14) |
| `overview-local-390.png` | local, 390 | On a phone the metrics stack one per row, each label on one line with its definition button |
| `overview-local-390-drawer-open.png` | local, 390 | The phone drawer now starts with the Bazaro wordmark, a link home (Loop 8, V-06) |
| `target-a-local-1440.png` | local, 1440 | First screen unchanged: the workspace keeps its research tone (§17.2). The chart and table changes are lower on the page |
| `target-a-local-390.png` | local, 390 | First screen unchanged, as above |

## Committed, refreshed by the test suite (`docs/frontend/screenshots/`)

Twenty-two files: the eleven routes (with `/graphify` since 2026-11-29) at 1440 and 390 in the local build (`<route>-1440.png`, `<route>-390.png`).
`e2e/a11y-responsive.spec.ts` rewrites them on every e2e run. The committed copies come from the final
official run (see `POST_IMPLEMENTATION_AUDIT.md`). `docs/frontend/screenshots/guide/` belongs to the
frontend guide and shows the redesigned public website since 2026-12-22.

## Local only (untracked by the owner's choice): `screenshots/`

| Set | Files | Captured | What it holds |
|---|--:|---|---|
| `baseline/` | 72 | Loop 0, 2026-11-26 | The landing at 10 widths; every route at 1440 and 390 (local) and 1440 (public); full-page landings; hero frames and fallbacks; the architecture diagram at 6 widths; 15 state crops; `baseline-probe.json` |
| `prototype/` | 20 | Loop 1 | Concepts A and C as throwaway prototypes |
| `loop2/` … `loop6/` | 15, 16, 13, 7, 13 | Loops 2–6 | What each loop changed (hero, scroll story, interaction states, workspace, performance and accessibility checks) |
| `loop8/pre/` | 339 | Loop 8, before any fix | The full capture: every route at 1440, 768 (touch) and 390 (touch) in both builds; the landing at 10 widths; 320 px and 200 % text; states; hero stops and transitions; `probe.json` |
| `loop8/final/` | 295 | Loop 8, images from `22a6571` | The same capture after the fixes; fewer files because failure crops are written only for failures |
| `loop8/compare/` | — | Loop 8 | `baseline-vs-pre/`, `baseline-vs-final/` (70 pairs) and `pre-vs-final/` (266 pairs), each with an `index.html` |
| `loop8/gpu/` | — | Loop 8 | The real-GPU pass (RTX 3060): frame-time JSON, stop-change sheets |
| `loop8/review/` | — | Loop 8 | The independent reviewer's `FINDINGS.md`, `RECHECK.md`, evidence and scripts |

## Retaking a set

```bash
bash scripts/frontend/visual_capture.sh <set-name>          # captures into screenshots/loop8/<set-name>/
bash scripts/frontend/visual_compare.sh <set-a> <set-b>     # pairs two sets by file name
```

Both scripts run in the `web-e2e` image against containers built from the current commit, and refuse to
run otherwise (`docs/frontend/DEPLOYMENT_RUNBOOK.md`, visual QA section).

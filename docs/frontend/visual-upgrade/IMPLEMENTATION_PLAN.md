# Implementation plan — Signal Studio upgrade (as built)

Written at the final audit (Loop 9, 2026-11-28), after the work. It records the plan that was actually
followed, loop by loop. The detailed plan for each loop, written and approved before that loop began, is
in `LOOP_2_PLAN.md` … `LOOP_9_PLAN.md`, kept outside the repository by the owner's choice
(as are the prototype and the screenshot sets); this table is their committed summary. Loop 0 and Loop 1 produced the research and design documents.

Numbering: the brief's loops are one ahead of ours from Loop 8 onward. The brief's LOOP 8 (Docker) is
our Loop 7, its LOOP 9 (independent visual QA) our Loop 8, and its LOOP 10 (final audit) our Loop 9.

Branch: `feature/immersive-bazaro-frontend`, from `master` at `77836e0`. Commit ranges come from
`git log`. Test counts are those each loop recorded in `docs/project/PROJECT_PROGRESS.md`.

| Loop | Goal | Plan | Commits | Outcome | Checked by |
|---|---|---|---|---|---|
| 0 | Read-only audit: baseline screenshots, interaction matrix, gap register G-01 to G-20, reference research, three concepts | — | — | `BASELINE_AUDIT.md`, `INITIAL_VISUAL_GAP_REGISTER.md`, `INTERACTION_MATRIX.md`, `REFERENCE_RESEARCH.md`, `DESIGN_CONCEPTS.md`, `screenshots/baseline/` | — |
| 1 | Prototype concepts A and C side by side and choose | — | — | A, "Signal Observatory", chosen with three lessons from C; owner approved 2026-11-26 (`DESIGN_DECISIONS.md`, `ART_DIRECTION.md`, `3D_SCENE_STORYBOARD.md`, `SCROLL_STORYBOARD.md`) | Owner |
| 2 | Rebuild the hero as the Signal Observatory | `LOOP_2_PLAN.md` | `71bff62`..`b253e1c` (8) | Five stops, Pause/Play, Reset, cut-off slider, context-loss fallback, redrawn static SVG; 3D chunk 248,688 B encoded (budget 262,000), 34 draw calls | web unit 165, e2e 101 / 3 skipped, pytest 248, public scan clean |
| 3 | The landing as a five-chapter scroll story driving the pinned scene | `LOOP_3_PLAN.md` | `c10f180`..`8c33606` (8), incl. the README rewrite `3abe62a` | Chapters Observe → Decide at ≥ 1024 px; stop buttons open chapters; header shows the section in view; phone picture above the supporting text (G-01, G-02, G-08, G-09, G-16, G-20) | web unit 196, e2e 116 / 3 skipped, pytest 248, public scan clean |
| 4 | Interaction polish across the product | `LOOP_4_PLAN.md` | `e4cc8ab`..`da5e96b` (12) | Pressed, hover and busy states; arrow nudges; drawer and popover motion; section reveals; Target cards as links (G-06, G-07, G-19) | web unit 215, e2e 128 / 3 skipped, public e2e 17/17, pytest 248 |
| 5 | Workspace refinement | `LOOP_5_PLAN.md` | `d589880`..`62d0718` (10) | 2 × 2 KPI panels with definitions beside labels, planner outputs glow on change, clearer data-table disclosure, page and sidebar transitions | web unit 234, e2e 131 / 3 skipped, pytest 248 |
| 6 | Performance and accessibility, re-measured | `LOOP_6_PLAN.md` | `2515add`..`546f3ef` (8) | Route JS within 10 % of 2026-11-26; no leaked WebGL context over 5 round trips; axe clean at ten widths; a Loop 5 regression fixed (the page fade held workspace LCP at 3.1–3.7 s) | web unit 234, e2e 147 / 3 skipped, pytest 248, Lighthouse medians of 3 |
| 7 | Docker integration | `LOOP_7_PLAN.md` | `ae05bc7`..`3402b75` (14) | `scripts/docker/verify.sh`: every image labelled with its commit, stale images refused, every suite with its real exit code; image audit for data, models and secrets; resilience scenarios in the repo; CI through Docker | `verify.sh` on `eac1f68`: web-tests 234, pytest 255, e2e 147 / 3 skipped, resilience 4/4, audit 0 findings |
| 8 | Independent visual QA | `LOOP_8_PLAN.md` | `d9106b8`..`1d1af75` (11) | A fresh reviewer's 34 findings and the builder's real-GPU pass; all 19 at P1/P2 fixed test-first, plus A-05 and N-01 (`docs/frontend/audit/VISUAL_QA_AUDIT.md`) | `verify.sh --lighthouse` on `f0bed6a`: web-tests 242, pytest 257, e2e 187 / 3 skipped, resilience 4/4, audit 0 findings, Lighthouse 27/27 |
| 9 | Final audit | `LOOP_9_PLAN.md` | `c835d08` (merge of `origin/master`), then the commits recorded in `POST_IMPLEMENTATION_AUDIT.md` | Acceptance matrix against §17, gap tests, a fresh final review, the §18 documents | See `POST_IMPLEMENTATION_AUDIT.md` |

## How each loop ran

1. **A written plan, approved before work started.** Each loop's plan named its goal, files, tests and
   the owner's decisions.
2. **Test first.** Each fix was written test-first: a test that failed for the reported reason, then the
   smallest change, then the test passing.
3. **Proven in Docker.** Every result was checked in Docker against images built from the commit under
   test.
4. **A fresh review.** At the end of the loop a reviewer with no part in the work reviewed the loop's
   diff. Its Critical and Important findings were fixed in one pass, and its minor findings were
   recorded.
5. **A ledger.** Every decision taken on the owner's behalf was recorded as a ruling, with its cost if
   wrong.

# Baseline audit — experience upgrade

Date: 2026-12-15. Read-only: no application file was changed. Contact sheets of every capture are in
[`baseline/`](baseline/).

## 1. Repository and live site

| Item | Value |
|---|---|
| Branch and commit | `master` at `704b74b5b477491821e311af4e9868d7060de198`, identical to `origin/master` after a fetch |
| Tracked changes | none |
| Untracked | loop plans, ledgers and screenshots under `docs/frontend/visual-upgrade/`, `docs/frontend/graphify-out/`, local tool settings |
| Live site | https://bazaro-propensity-engine-web.vercel.app (live scoring on, both models loaded and version-verified) |
| Live build stamp | 2026-11-30 09:05 UTC, shown on the System page |

## 2. Checks run before any edit

| Step (`scripts/docker/verify.sh --lighthouse`, run `20261215T171638Z`) | Result |
|---|---|
| Public build and leak scan | pass, 789 markers, none found |
| Images | 7 of 7 built from `704b74b` |
| Lint, types, unit tests | pass, 291 passed, 2 skipped |
| Python tests | pass, 268 passed, 1 warning |
| End-to-end, accessibility, budgets | pass, 203 passed, 3 skipped |
| Resilience | pass (healthy, API down, model missing, checksum mismatch) |
| Image audit | 0 findings in 7 images; the self-test caught both planted canaries |
| Lighthouse (mobile, 27 runs) | 27 usable |

**A first run failed at preflight**: the git-ignored local file `target_a_features_sample.csv` was missing.
It was restored and the run repeated. Nothing in the repository was wrong.

### Lab performance (median, throttled mobile, local Docker)

| Page | LCP | TBT | CLS | Accessibility score |
|---|---|---|---|---|
| Landing (9 runs, mixed builds) | 0.91 s | 334 ms | 0 | 100 |
| Overview | 0.76 s | 400 ms | 0 | 100 |
| Campaign planner | 0.91 s | 614 ms | 0 | 100 |
| Scoring | 0.76 s | 422 ms | 0 | 100 |
| Target A | 0.91 s | 600 ms | 0 | 100 |
| Target B | 0.91 s | 621 ms | 0 | 100 |

TBT is about where it was on earlier runs at the same machine speed (benchmark index 1,995 now; 1,933 gave
564–594 ms for the planner, Target A and Target B on 2026-11-28). The lower 328–354 ms figures in
`PERFORMANCE_BUDGET.md` came from a faster run (index 2,660). This is a standing weakness, not a regression.
A browser was also in use during part of this verification, so read TBT as approximate.

Route JavaScript is +2.0 to +5.2 % against the 2026-11-27 local sizes (limit +10 %).

## 3. Live site inspection

Inspected in desktop Chrome on an RTX 3060 laptop, and captured with Playwright at the eight requested
viewports (landing: top, evidence, five chapters, footer; ten other pages at 1440, 768, 390 and 320).
Phones and tablets were **emulated**. No real phone, tablet or screen reader was used.

- All 11 pages loaded at every size tested, with no horizontal overflow, page error or failed request.
- One real score was requested from the live form with the demo vector: 4.5 %, answered in 0.4 s, with its
  version, disclaimer and contributions.
- Console: no errors. Warnings on every page for the obsolete `interest-cohort` header entry; on the landing,
  also a `THREE.Clock` deprecation warning that comes from inside React Three Fiber 9.8.2, not our code.

### What already works and must be kept

REAL / SYNTHETIC / EXTERNAL STUDY labels, caveats, keyboard stops, pause and reset, the static fallback,
data tables behind charts, the honest API status, the lazy 3D chunk, zero layout shift, and the fail-closed
public build.

### Why it does not yet feel premium

1. **The object is small and boxed.** Its pane covers about a fifth of the first screen at 1440 × 900 and the object
   less than that; the pane's tinted edges are visible. The note card below it is mostly empty.
2. **It is drawn in thin lines.** The basket wires, glass ring and paths are hairlines. The ceramic base is the
   only part with mass, so the materials have little surface to show on.
3. **The camera moves but the view barely changes.** Stops 2 to 5 are similar three-quarter views, and several
   cut the arcs or the base at the frame edge.
4. **Nothing can be opened or taken apart.** The visitor can only turn it slightly.
5. **Chapters repeat the note beside them.** Chapter 5 says "Rank first, then decide how far down to go" next
   to a note saying "Rank first, then choose how far down to go". Chapters 4 and 5 leave half a screen empty.
6. **The workspace is correct but flat.** Every page has the same rhythm, and amber caveat boxes appear so often
   that they stop standing out.

## 4. Findings

Status words: **present** (seen again now), **new** (not in an earlier register), **resolved**, **superseded**
(this upgrade replaces the part), **not reproduced**, **needs people or devices**.

### New

| ID | Priority | Finding | Evidence |
|---|---|---|---|
| E-01 | P0 | The live Overview says "Live state of the **local FastAPI service**". On the public site there is none; the web server runs a sealed copy. The System page words it correctly | `overview/page.tsx:93` |
| E-02 | P0 | In chapter 5 the sentence "The campaign planner lets you move that cut-off" sits directly above a slider that moves only a drawing (extends M-9) | `(marketing)/page.tsx`, `decide-cut.tsx` |
| E-03 | P1 | At 768 px the header wraps: the brand takes three lines, and "Model evidence" and "Open workspace" take two | `baseline/landing-768.jpg` |
| E-04 | P1 | From 768 to 1023 px the chapters have no picture: the scene has scrolled away and the phone vignettes are hidden | `chapter.tsx` (`md:hidden`) |
| E-05 | P1 | The scene draws at the display's full rate. On a 300 Hz laptop that is 300 frames a second for a sway that takes 29 s | 3.3 ms median frame on the live site; agrees with the 10,211 draws/s on file |
| E-06 | P2 | Phone vignettes are crops of one picture and cut through the arcs and ring | `baseline/landing-390-320.jpg` |
| E-07 | P2 | Icons shrink when their label wraps: provenance badges and date lines on phones (wider than V-21) | `provenance.tsx`, `dashboard/layout.tsx` (no `shrink-0`) |
| E-08 | P2 | The chapter heading and the scene note say nearly the same thing | section 3, point 5 |
| E-09 | P2 | The architecture section has two level-2 headings, one hidden | `(marketing)/page.tsx` |

### Known, checked again

| Finding | Status |
|---|---|
| M-9 cut-off slider reads as if it changes the 64 % | present (with E-02) |
| F-03 TBT above 200 ms on chart pages | present |
| Stop markers lag the camera by one frame | present in code |
| `powerPreference: "high-performance"` | present in code |
| Draw-call budget measured but not asserted by a test | present |
| M-1 below 1024 px a stop scrolls the scene away | present |
| Understand framing too tight | present; superseded by the new camera plan |
| Gold outline on explored stops breaks the rule "gold only for the cut-off" | present |
| G-12 `interest-cohort` header | present |
| V-19 label on the precision–recall curve; V-20 uneven bar ticks; V-22 dashed-circle icon; V-23 truncated "(SYNTHETIC)" at 768 px; V-28 empty right third on Methodology; V-29 two check-list styles; V-31 planner curve without a chart frame | present |
| V-24 aurora edges; V-25 default slider; V-26 evidence band cuts the scene; V-32 markers pinned to the edge; V-33 headline in five lines at 1024 px | present; superseded by the new hero |
| N-03 feature names cut in SHAP bars | present |
| M-8 `button.tsx` hook without `"use client"` | present in code; no page fails today |
| V-01 to V-18, A-01, A-05, N-01, F9-01, F-11 | resolved; their guards passed in this run |
| V-21, V-27, V-30, V-34, A-03, N-02, N-04 to N-07 | not checked individually in this pass; carried over |
| F-09 no rate limit on public scoring | present and already documented; outside this visual scope |
| Screen readers, real phones and tablets, 2× displays, low-end GPUs | needs people or devices |

### Data exposure, for the owner

The two household-keyed sample files were removed from the current tree on 2026-11-29, but they can still be
read in the **public Git history**. Removing them means rewriting history and a force-push, so nothing was done.

## 5. Top 10 improvements

1. Hero: let the scene out of its box, make the object about 1.4 times larger, and blend its light into the page.
2. An **exploded view**: the instrument opens along its axis into the five named stages.
3. Rebuild the parts with real mass: lathe-turned products, thicker basket wire, machined arcs, a glass ring with rim light, better contact shadows.
4. Five clearly different camera views, each framing one part completely.
5. One labelled stop rail in place of scattered numbers and an empty note card.
6. Make the chapter 5 slider honest by connecting it to the planner's real curve.
7. Give 768–1023 px a visible scene or picture in every chapter; draw phone pictures for the purpose.
8. Workspace: section navigation on long pages, one clear caveat level, framed planner chart.
9. Scoring: the result stays beside the form, with diverging contribution bars.
10. Lower TBT by drawing simple bar charts as server-rendered HTML, and cap the scene's frame rate.

## 6. Top 5 removals or simplifications

1. The separate scene note card: its words move into the stop rail.
2. The "n of 5 explored" counter and the gold explored outline.
3. The large grey chapter numerals plus "Chapter n of 5" chips: keep one of them.
4. Repeated amber boxes: one main caveat per page, the rest as quiet notes. No caveat text is lost.
5. Client-side chart code for simple horizontal bars.

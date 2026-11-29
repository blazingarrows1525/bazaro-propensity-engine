# Visual QA audit (Loop 8, the brief's LOOP 9)

Recorded 2026-11-27 and 2026-11-28. Every number in this file comes from a command, a capture or a
measurement made in this loop. Anything not checked says **NOT TESTED**. Evidence paths are relative to
`docs/frontend/visual-upgrade/screenshots/loop8/`; that folder stays untracked, by the owner's choice.

## Scope

- **Pages:** the 10 routes and the 404 page, at 1440 × 900, 768 × 1024 (touch) and 390 × 844 (touch),
  in both builds:
  - local: full aggregate values and live scoring;
  - public: values withheld, no scoring.

  `/app` is checked as a redirect to the overview.
- **Extra layouts:**
  - the landing at the ten Loop 0 widths;
  - every page at 320 × 640, and at 1280 × 800 with 200% text (local build);
  - the architecture diagram at the baseline's six widths.
- **Interaction states:**
  - default, hover, pressed and keyboard focus for the primary and secondary calls to action, the
    Target cards, header and footer links, sidebar links, definition buttons, the planner slider and
    the score button;
  - the open definition popover, the mobile menu and drawer, the planner's invalid input, the score
    request in flight and its result;
  - a chart tooltip by pointer and by tap, and the chart's keyboard path (its data table);
  - every disabled control in either build.
- **The 3D hero:**
  - the five stops at 1440 and 1024, Pause, Reset, a drag, a touch tap at 768, and the five chapters by
    scrolling;
  - a recorded stop change;
  - the reduced-motion, no-WebGL and context-lost fallbacks.

## Method

- **Capture.** The capture harness is committed (`scripts/frontend/visual_capture.sh`, `apps/web/e2e/visual/`,
  `eb2b4a1`):
  - It runs in the `web-e2e` image against containers built from the commit under test, and refuses
    to run otherwise.
  - Its sets are written to `screenshots/loop8/<set>/`: `pre` (339 files, before any fix) and `final`
    (295 files, images built from `22a6571`).
  - Files use the Loop 0 baseline's names, so `scripts/frontend/visual_compare.sh` pairs the sets by
    name: `compare/baseline-vs-final/` (70 pairs) and `compare/pre-vs-final/` (266 pairs).
- **`probe.json`** records, for each page, build and width:
  - horizontal overflow, and off-screen or clipped content;
  - touch targets under 24 px that WCAG 2.5.8's spacing exception does not cover;
  - whether navigation is visible, and animations still running when the page is idle;
  - gutters and section gaps;
  - chart aspect ratios, smallest rendered label sizes and overlapping labels;
  - a keyboard focus walk of up to 80 stops, flagging any ring missing (2.4.7) or obscured (2.4.11);
  - empty or broken blocks, and console messages.

  For the hero and the chapters, it also measures the contrast of every text against the pixels
  actually drawn behind it, using `e2e/visual/contrast.ts`. axe cannot see a canvas, so this fills
  that gap.
- **The independent pass** was done by a fresh agent on the most capable model (owner decision D-1).
  - It got the running app, the brief's criteria, the design documents and the screenshot sets.
  - It did not get the builder's session, the loop plans, the audits or the git history.
  - It drove the pages itself through real interactions (wheel, mouse, keyboard, CDP touch), and
    changed no code. Its first pass is `review/FINDINGS.md`.
  - After the fixes, the same agent re-checked every finding and reviewed the loop's code diff
    (`24ce029..5770811`): `review/RECHECK.md`.
- **The real-GPU pass** of the 3D scene ran in the installed Chrome, headless with a temporary profile,
  on an NVIDIA RTX 3060 through ANGLE on Direct3D 11 (the in-app browser pane throttles animation
  frames while hidden). It measured frame times, Long Animation Frames, WebGL program compiles and
  draw calls: `gpu/`.

### What software WebGL can and cannot show

Docker's Chromium draws the scene with SwiftShader at about 9 frames per second. Its captures are
trustworthy for:
- composition: camera framing, overlap with text, clipping;
- legibility and contrast.

They are not trustworthy for smoothness, easing or jitter. Those are judged only from the real-GPU
frame times. Colour and anti-aliasing can differ slightly between the two renderers.

## Findings and their status

**Sources:**
- 34 findings from the independent reviewer (V-01 to V-34, `review/FINDINGS.md`);
- 5 from the builder (A-01 to A-04 from the real-GPU pass, `gpu/AUTHOR_FINDINGS.md`; A-05 from reading
  the final probe).

**Merged:** A-02 into V-08, and A-04 into V-33.

**Re-graded by their effect on a visitor:**
- **V-03, P2 to P1:** the pause controls of a running animation disappear under the header at
  1366 × 768, the most common laptop size.
- **V-08, P2 to P1:** the scene crosses its own caption at four of the five stops, and at stop 3 the
  object is cut off at the panel's edges.

That gave 19 rows at P1 or P2 (4 at P1, 15 at P2) and 17 at P3. The owner chose to fix all 19, in the
order hero, charts, narrow widths, details. Every fix has a test in `apps/web/e2e/visual-qa.spec.ts`
named by its ID; each test failed on images built before the fix and passed after it.

| Row | Grade | What a visitor saw | Fix | Commit | Re-check | Evidence (before → after) |
|---|---|---|---|---|---|---|
| V-08 + A-02 | P1 | The scene crossed the caption "Illustrative geometry · no data values" at stops 2–5 | The caption has its own paper backing above the scene | `22ae177` | FIXED | `review/evidence/hero-note-crossed-by-plinth-stops-2-3-5-1440.png` → `review/evidence/recheck-v08-caption-backing-stops-2-3-5-1440.png` |
| V-03 | P1 | At 1366 × 768 and 1280 × 720 Pause/Reset slid under the sticky header while chapter 5 was read | The scene and its controls keep below the header on short laptop screens | `22ae177` | FIXED | `review/evidence/decide-1366x768-after-stop-click-vs-80px-further.png` → `review/evidence/recheck-v03-1366x768-controls-clear-at-reading-position.png` |
| V-15 | P2 | Under reduced motion the static picture stayed pinned beside the chapters | Nothing pins under reduced motion | `22ae177` | FIXED | `review/evidence/reduced-motion-1440-picture-pinned-and-repeated.png` → `review/shots/recheck/hero-reduced/` |
| A-01 | P2 | The first visit to stops 2–4 stalled once for 63–173 ms on a real GPU | Every scene material compiles in the background at mount | `22ae177` | Not judged (needs a real GPU); its test counts no new WebGL program per first stop visit | `gpu/frames.json`, `gpu/diagnose-a01.json` |
| V-01 | P1 | "Lift by score decile": the reference label covered the value labels; on phones the values ran together | The reference line is named in a key under the plot; value labels give way below a 28rem card | `af7cf07` | FIXED | `review/evidence/lift-chart-label-collisions-390-1440.png` → `review/shots/recheck/ws/v01-lift-*.png` |
| V-02 | P1 | SHAP bar charts lost the first characters of feature names | Names are fitted to the axis by measuring the text: the end is cut, never the start | `af7cf07` | FIXED | `review/evidence/bar-chart-labels-clipped-target-a-1440-explainability-390.png` → `review/shots/recheck/ws/v02-shap-*.png` |
| V-04 | P2 | A tap on a chart drew black focus frames and opened no tooltip | A tap opens the tooltip on touch screens; no focus frame | `af7cf07` | FIXED (opening; closing became N-01) | `review/evidence/chart-tap-390-no-tooltip-black-focus-frame.png` → `review/evidence/recheck-v04-tap-opens-tooltip-390.png` |
| V-05 | P2 | Each chart was a run of dead Tab stops | The chart's portal layers are out of the Tab order | `af7cf07` | FIXED | `review/evidence/lift-chart-five-dead-tab-stops-1440.png` → `review/shots/recheck/ws/log.txt` |
| V-17 | P2 | Chart-card badges jumped between two positions | The badge holds the top-right corner beside the title (a wrapping row, so it drops below only at 200% text in a narrow card) | `af7cf07`, `05ceefc` | FIXED | `review/evidence/chart-badge-position-jumps-target-a-1440.png` → `review/shots/recheck/ws/v17-*.png` |
| V-06 | P2 | Below 1024 px the workspace had no way back to the landing | The drawer starts with the wordmark, a link home | `05ceefc` | FIXED | `review/evidence/workspace-below-1024-no-home-link.png` → `review/shots/recheck/ws/v06-drawer-*.png` |
| V-11 | P2 | Between 640 and 1023 px the architecture drawing rendered its text at about 8 px | Stacked cards below 1024 px | `05ceefc` | FIXED | `review/evidence/architecture-diagram-768-text-8px.png` → `review/shots/recheck/ws/v11-arch-*.png` |
| V-09 | P2 | A lineage label overflowed its box | Wider lower boxes | `05ceefc` | FIXED | `review/evidence/lineage-label-overflows-box-1440.png` → `review/shots/recheck/ws/v10-lineage-1440.png` |
| V-10 | P2 | The lineage diagram on phones had 8 px text in a sideways scroller | Stacked cards in any container under 57rem, where the drawing's text would fall under 11 px | `05ceefc` | FIXED | `review/evidence/lineage-diagram-390-sideways-8px.png` → `review/shots/recheck/ws/v10-lineage-*.png` |
| V-13 | P2 | Phone tables broke identifiers mid-word and gave no scroll cue | Identifiers stay whole; a right-edge fade shows while more waits | `05ceefc` | FIXED | `review/evidence/tables-390-identifiers-broken-mid-word.png` → `review/shots/recheck/ws/v13-*.png` |
| V-12 | P2 | The beeswarm figure was unreadable at 390 px, off-palette, and its title ran into a label | Redrawn in the Target A palette with no title (same data, model and sample; checked against `model_evaluation.json`); on phones it scrolls sideways at 640 px | `05ceefc` | FIXED | `review/evidence/beeswarm-raster-offpalette-1440-and-unreadable-390.png` → `review/shots/recheck/ws/v12-beeswarm-*.png` |
| V-14 | P2 | SYNTHETIC badges had a solid border; ART_DIRECTION asks for a dashed one | 1 px dashed border in Target B plum | `132fcef` | FIXED | `review/evidence/synthetic-badge-solid-border-vs-prototype-dashed.png` → `review/shots/recheck/ws/v14-target-b-top.png` |
| V-16 | P2 | The scoring feature groups showed no disclosure cue | A chevron that turns when a group opens | `b426e44` | FIXED | `review/evidence/scoring-feature-groups-no-disclosure-cue-1440.png` → `review/shots/recheck/ws/v16-groups-*.png` |
| V-18 | P2 | The 404 page had no site header or footer | The 404 uses the site's own frame | `22a6571` | FIXED | `review/evidence/not-found-1440-bare-page.png` → `review/shots/recheck/ws/v18-404-*.png` |
| V-07 | P2 | On phones the calls to action fell below the first screen | The stop list moved below the buttons (owner-approved) | `22ae177` | **FIXED in Loop 9** after the owner chose a smaller picture on phones (the Loop 8 check had used phone screen sizes), then a smaller phone hero below 390 px; every listed phone at least 560 px tall now shows the main button on its first screen (`fa90072`, `1de207b`, `624431f`) | `review/evidence/landing-390-first-screen-cta-below-fold.png` → `review/evidence/recheck-v07-phone-first-screens-390-375-360-430-320.png` |
| A-05 | P2 (new) | Shift+Tab back from chapter 1 put focus on Reset, Pause and stops 5 and 3 while the evidence band covered them (WCAG 2.4.11) | The page scrolls the shorter way until the focused control clears the band | `5770811` | FIXED | `review/evidence/recheck-a05-public-before-vs-local-after.png` |
| N-01 | P2 (new) | On touch, a tooltip opened by a tap never closed | A second tap on the same point, a tap outside the chart, a scroll or Escape closes it; with a mouse it still follows hover | `567ee93` | Fixed after the re-check (its tests) | `review/evidence/recheck-n1-tap-tooltip-never-closes-390.png` |

**What the reviewer declined to judge, and how each item was settled:**
- **Motion:** judged on the real GPU. Medians are 3.3 ms and p95 at most 6.7 ms; the one problem was
  A-01. The first-use raster stall on stops 2 and 4 (50–140 ms, no script, gone on a second page in the
  same browser) is Chrome's own shader cache and stays.
- **Whether the camera passes through the object:** all five stop changes were recorded on the real
  GPU at about 100 frames per second (`gpu/moves/sheet-move-*.png`). The camera stays outside the
  object in every frame.
- **Materials:** the real-GPU screenshots show the specified matte ceramic, satin ink wire and glass
  ring. Displays at 2× and above were **NOT TESTED**.
- **A sticky-header offset seen once:** it was not reproduced in the real-GPU click and keyboard runs.
- **Busy states:** `pre/state-score-button-busy.png` shows "Scoring…" with its spinner.
- **A-05's smooth scroll:** for 300–500 ms after Shift+Tab the control glides out from under the band;
  under reduced motion the scroll is instant.
- **Real devices, iOS Safari and touch laptops:** pending (see Limits).
- **Tall full-page captures under mobile emulation:** they repeat content beyond about 6,000 px. This
  comes from Chromium's capture, not from the pages.

## The re-check (`review/RECHECK.md`)

- **Status of the 19 rows plus A-05:** 18 FIXED and A-05 FIXED, V-07 NOT FIXED (the re-check said below 390 × 844; Loop 9 found it open in every
  common phone's browser viewport),
  0 REGRESSED, A-01 not judged.
- **New:** 7 findings, P1 0, P2 1 (N-01, fixed in `567ee93`), P3 6 (N-02 to N-07, on the owner's
  list). None of V-19 to V-34 or A-03 got worse.
- **Code review of `24ce029..5770811`:** Critical 0, Important 2 (N-01, fixed; V-07 on phones,
  owner's list), Minor 11 (owner's list). Verdict: ready to merge with fixes.
- **Review Focus,** checked point by point: no motion judged from Docker frames; the only scene-text
  failures are the controls under the evidence band (occlusion by design, not contrast); every chart
  tooltip opens by tap, and since `567ee93` closes again; at 320 px and at 200% text no page scrolls
  sideways and wide tables scroll inside their own regions by touch, wheel and keyboard; the public
  build shows no empty chart, "undefined", NaN, zero-height box or broken image.

## Baseline → final, route by route

The baseline is Loop 0 (`screenshots/baseline/`), before the Signal Studio upgrade; the final set is
from `22a6571`. Pairs are in `compare/baseline-vs-final/`.

- **`/` landing.** The baseline's floating cube is replaced by the Signal Observatory: five numbered
  stops, Pause and Reset, a stop note under the scene, a caption on its own backing, and the five-chapter
  scroll story with the scene pinned beside it on wide screens. On phones the picture sits between the
  headline and its supporting text (G-16) and the stop list after the buttons (V-07). The architecture
  section is stacked cards below 1024 px.
- **`/methodology`.** Unchanged in layout; the SYNTHETIC badges are dashed.
- **`/app/overview`.** Each target panel lays its four metrics out 2 × 2 (Loop 5); SYNTHETIC badges
  dashed; the phone drawer starts with the wordmark.
- **`/app/target-a`.** The decile chart's reference line is a key under the plot; SHAP names keep their
  first characters; charts are no longer dead Tab stops; a tap opens and closes a tooltip; chart badges
  hold their corner; wide tables show a scroll cue on phones.
- **`/app/target-b`.** As Target A for charts and tables; every SYNTHETIC badge is dashed.
- **`/app/campaign-planner`.** Chart and table changes as above; layout otherwise unchanged.
- **`/app/explainability`.** The beeswarm is in the Target A palette with no title of its own, and
  scrolls sideways at a readable size on phones; SHAP names fitted to the axis.
- **`/app/scoring`.** Feature groups carry a chevron that turns when they open.
- **`/app/data-quality`.** The lineage is stacked cards in narrow containers and a drawing with labels
  inside their boxes on wide ones; tables keep identifiers whole.
- **`/app/system`.** Unchanged apart from the shared table and badge changes.
- **404.** In the site's own header and footer, in both builds.

## The probe, pre → final

100 page captures in each set, plus the hero's 18 scene-text positions.

| Check | pre | final | Note |
|---|---|---|---|
| Pages wider than the viewport | 0 | 0 | |
| Touch targets under 24 px (2.5.8) | 0 | 0 | |
| Off-screen content | 0 | 0 | |
| Clipped text | 5 | 5 | The truncated workspace breadcrumbs (V-23, P3) |
| Empty or broken blocks | 5 | 5 | Real copy on data-quality: "…loyalty_price is undefined when quantity=0" |
| Focus walk: stops | 783 | 708 | V-05's chart layers are no longer Tab stops |
| Focus walk: ring missing | 0 | 0 | |
| Focus walk: obscured | 52 | 6 | The six left are "under the edge of the screen" on the landing at 1440; the reviewer saw them scroll into view |
| Scene text under 4.5:1 (3:1 large) | 13 of 385 | 3 of 385 | The 10 V-08 caption failures are gone; the 3 left are Pause, Reset and the counter under the evidence band at chapter 1, by design (A-05 keeps focus off them) |
| Console errors | 8 | 8 | The 404 page's own 404 response |
| Console warnings | 105 | 110 | `interest-cohort` (G-12, owner's call), `THREE.Clock` (G-13, upstream), and new: `KHR_parallel_shader_compile not supported` under SwiftShader, from A-01's background compile |

## The owner's list

**Decisions:**
1. **V-07 on phones.** Decided and fixed after the owner's decisions (2026-11-29): on phones the picture's height is capped by the viewport and its caption moves under it, the hero's gaps are 1 rem, and below 390 px the headline, eyebrow and (below 360 px) supporting text step down. "Explore the workspace" is now on the first screen of every phone in Playwright's device list that is at least 560 px tall, from the iPhone SE (320 × 568) to the Pixel 10 Pro XL; one e2e test sweeps the list and names any phone that misses. The tightest have 11 px to spare (iPhone 16e and 17e, 390 × 651). Not covered: phones under 560 px tall (the 2013 Lumia 520) and fold-phone cover screens.
2. **Stop 3 ("Understand") framing:** pull the camera back slightly, if wanted (A-02's crop).
3. **What a dashed line means (N-07):** the lineage uses dashed for "separate study" (X5) while
   ART_DIRECTION and the badges use it for SYNTHETIC.
4. **G-12:** the `Permissions-Policy` header's `interest-cohort` warning.

**P3 polish, kept as listed:**
- V-19 precision–recall: the base-rate label sits on the curve; two "0%" labels crowd the origin.
- V-20 horizontal bar charts step in uneven ticks.
- V-21 page meta lines: the calendar icon floats when the text wraps.
- V-22 "Check again" uses a dashed-circle icon that reads as a stalled spinner.
- V-23 the Target B breadcrumb truncates "(SYNTHETIC)".
- V-24 the hero's aurora ends at the scene box with faint edges.
- V-25 the chapter 5 cut-off slider is the browser default.
- V-26 the evidence band cuts the pinned scene in two for a moment.
- V-27 the focus ring on a filled marker reads as one more wire.
- V-28 methodology leaves the right third empty.
- V-29 the two integrity-check lists use different styles.
- V-30 an ⓘ button drops onto its own line when a label fills its line.
- V-31 the planner curve has no chart frame (title, badge, source, data table).
- V-32 at stop 4 the active marker is pinned to the frame edge over a scale.
- V-33 the headline sets in five short lines.
- V-34 neutral links use Target A blue.
- A-03 Home and End do nothing on the stop buttons.
- N-02 the drawer shows two brand lines.
- N-03 some SHAP names that fit at 1440 are now cut (a fixed 156 px budget).
- N-04 prose-heavy tables are squeezed before they scroll.
- N-05 the architecture cards keep the drawing's wrap commas.
- N-06 under reduced motion the chapter lines run about 140 characters.
- N-07 the lineage cards show a double arrow after the join step.

**Code minors from the review:** the shared SHAP label budget is not re-measured after the web font
loads; the V-05 fix relies on Recharts' internal class name and the chart outline rule covers every
`svg`/`g`; a scroll region is a Tab stop even when nothing overflows; the new `KHR_parallel_shader_compile`
warning; test gaps (V-01 at 390, V-07 at one phone size, V-17 on one page).

## Final numbers (official run, 2026-11-28)

`bash scripts/docker/verify.sh --lighthouse` on `6805936`, from a clean build tree (logs:
`reports/verification/20261128T051649Z/`, gitignored). The Loop 8 commits after it change documentation only; Loop 9's are recorded in
`docs/frontend/visual-upgrade/POST_IMPLEMENTATION_AUDIT.md`.

| Step | Result |
|---|---|
| build | PASS; public scan OK, 788 data-derived and private markers checked, none found |
| images | 7 of 7 built from `6805936` |
| stack | api, dashboard, web, web-public healthy |
| web-tests | 242 passed |
| pytest | 257 passed |
| e2e | 187 passed, 3 skipped (the resilience scenario tests), retries off |
| resilience | 4 of 4 scenarios pass |
| audit self-test / audit | 2 of 2 canaries exact / 7 images, 0 findings |
| lighthouse | 27 runs, 27 usable, 0 failed (the first end-to-end `--lighthouse` run; closes deferred minor M11) |

**Lighthouse, medians of 3** (lab; Lighthouse 13.6.0 in Docker, mobile with default emulation), against
the Loop 6 medians in `PERFORMANCE_AUDIT.md`:

| Page | Build | Form | Perf | FCP | LCP | CLS | TBT median (range) | Loop 6 TBT median (range) | Transfer (Loop 6) |
|---|---|---|--:|--:|--:|--:|--:|--:|--:|
| landing | local | desktop | 100 | 0.25 s | 0.25 s | 0.000 | 15 ms (13–23) | 23 ms (21–23) | 395 KB (400) |
| landing | local | mobile | 98 | 0.91 s | 0.91 s | 0.000 | 178 ms (122–183) | 154 ms (128–227) | 395 KB (391) |
| overview | local | mobile | 96 | 0.76 s | 0.76 s | 0.000 | 227 ms (226–294) | 233 ms (229–252) | 296 KB (293) |
| campaign-planner | local | mobile | 93 | 0.91 s | 0.91 s | 0.000 | 330 ms (300–356) | 417 ms (298–459) | 434 KB (430) |
| scoring | local | mobile | 95 | 0.76 s | 0.76 s | 0.000 | 254 ms (250–298) | 263 ms (224–278) | 321 KB (322) |
| target-a | local | mobile | 92 | 0.91 s | 0.91 s | 0.000 | 354 ms (312–420) | 345 ms (343–348) | 437 KB (432) |
| target-b | local | mobile | 93 | 0.91 s | 0.91 s | 0.000 | 328 ms (319–342) | 290 ms (288–331) | 431 KB (426) |
| landing | public | mobile | 96 | 0.91 s | 0.91 s | 0.000 | 220 ms (168–236) | 210 ms (197–296) | 394 KB (389) |
| overview | public | mobile | 97 | 0.76 s | 0.76 s | 0.000 | 190 ms (186–219) | 225 ms (222–259) | 292 KB (289) |

Accessibility 100, Best Practices 78 and SEO 63 on every page, as in Loop 6.

**Reading:**
- FCP, LCP and CLS are unchanged on every page, and every performance score is within 3 points.
- Every TBT median is within the larger of the two runs' run-to-run spreads (two moves are wider than
  Loop 6's own narrow spread: landing desktop −8 ms against 2 ms, Target A +9 ms against 5 ms). The largest moves are
  target-b +38 ms (Loop 6 spread 43 ms), the planner −87 ms (161 ms) and the public overview −35 ms
  (37 ms). No change is claimed. TBT stays above the 200 ms lab mark on chart-heavy pages (follow-up
  F-03, unchanged).
- Transfer is up 4–5 KB on the chart pages and the mobile landing: the label fitting, the scroll
  region and the controlled tap tooltip (charts), and the focus reveal (landing).

## Limits

- **No real devices.** Phones and tablets are emulated in Chromium; iOS Safari and hybrid touch
  laptops (where `(hover: none)` is false, so tooltips follow hover) are **NOT TESTED**.
- **The human screen-reader pass is still pending**, as §17.3 allows.
- **Software WebGL** in every Docker capture: motion is judged only from the real-GPU pass on one
  machine (RTX 3060); displays at 2× and above **NOT TESTED**.
- **The final set is from `22a6571`.** The two later fixes change no state the capture records: A-05
  acts only when a scene control takes focus under the evidence band, and N-01 only after a tap on a
  chart. Their evidence is their tests.

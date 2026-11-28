# Remaining improvements — Signal Studio upgrade

What is left after the final audit (Loop 9, 2026-11-28), ranked by what it would change for a visitor or
a maintainer. Nothing here blocks the local Docker build. Sources:
- the owner's open decisions;
- Loop 8's independent visual QA (`docs/frontend/audit/VISUAL_QA_AUDIT.md`);
- every loop's final review: deferred minors, recorded in the loop ledgers at the time;
- the Loop 9 final review.

Items marked **re-checked** were looked at again in Loop 9. The others are listed as their review
recorded them.

## 1. Decisions for the owner

1. **V-07, decided:** Fixed after the owner's decision (2026-11-29): on phones the picture's height is capped by the viewport and its caption moves under it, so "Explore the workspace" is on the first screen of an iPhone 13, iPhone 15, iPhone 14 Pro Max and Pixel 7 browser viewport. On 320 px-wide phones the owner also chose a smaller headline (30 px, three lines instead of five), which brings the Galaxy S9+ (320 × 658) in. The iPhone SE (320 × 568) still needs a scroll: its main button ends about 50 px below the first screen. Left open: the iPhone SE, which would need a further change to the phone hero (for example shorter supporting text on short screens), and 360 px-wide Androids such as the Galaxy S8 (360 × 740), where the button ends about 45 px below the first screen; neither is decided.
2. **Stop 3 ("Understand") framing:** pull the camera back slightly.
3. **What a dashed line means:** the lineage uses dashed for "separate study" (X5). ART_DIRECTION and the
   SYNTHETIC badges use it for simulated data.
4. **G-15:** may the dataset and pipeline counts stay in the public build?
5. **G-12:** may the obsolete `interest-cohort` entry be removed from `Permissions-Policy`? It causes a
   console warning on every page.
6. **Below 1024 px, a stop button scrolls the page to its chapter**, so the scene leaves the screen and
   the camera move is never seen (Loop 9 review M-1; the storyboard's design). Option: below 1024 px a
   stop sets the stop and its note without scrolling, and the note links to the chapter.
7. **The landing's cut-off slider** sits under "Targeting the top 10% … would have reached 64%" and reads
   as if it moved those figures; it moves only the illustrative plane (M-9). Option: label it "Move the
   illustrative cut-off", or add one line pointing to the planner.
8. **The gold outline on explored stops,** and the public-scan false positives on random build keys
   (open since Loop 4).

## 2. Verification still pending

- **A human screen-reader pass:** NVDA with Chrome, VoiceOver with Safari (`ACCESSIBILITY_PLAN.md`;
  F-01).
- **Real devices:** phones, tablets, and hybrid touch laptops (where `(hover: none)` is false, so chart
  tooltips follow hover).
- **Displays at 2× and above.**
- **Motion on low-end and integrated GPUs.** Frame times were measured on one RTX 3060.

## 3. Follow-ups with a visible effect

- **F-03:** TBT on chart-heavy pages stays above the 200 ms lab mark (328–354 ms median on the planner,
  Target A and Target B). It comes from hydrating the Recharts and Radix islands.
- **The capture probe** should report text hidden under the evidence band as "occluded", not as low
  contrast. It flags three controls at chapter 1 on every run.
- **A three.js console warning,** "KHR_parallel_shader_compile extension not supported", where a GPU
  lacks that extension. It comes from A-01's background compile.

## 4. Polish from the Loop 8 visual QA (P3, kept as listed by the owner)

- V-19 precision–recall: the base-rate label sits on the curve, and two "0%" labels crowd the origin.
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
- N-02 the workspace drawer shows two brand lines.
- N-03 some SHAP names that fit at 1440 are cut (a fixed 156 px budget, not re-measured after the web
  font loads).
- N-04 prose-heavy tables are squeezed to the card width before they scroll.
- N-05 the architecture cards keep the drawing's wrap commas.
- N-06 under reduced motion the chapter lines run about 140 characters.
- N-07 the lineage cards show a double arrow after the join step.

## 5. Deferred minors from the loop reviews

**Loop 2 (hero)**
- Stop markers lag the camera by one frame: there is no `camera.updateMatrixWorld()` after `lookAt`
  (**re-checked:** still open).
- Reset does not reset the cut-off slider or a drag offset when already on stop 1.
- React StrictMode in development replaces the 2.2 s intro with a 1.5 s move (development only).
- `powerPreference` is `"high-performance"`, which may wake the discrete GPU on dual-GPU laptops
  (**re-checked:** still open).
- No test asserts the 40 draw-call or 60,000-triangle budget (**re-checked:** still measured, not
  asserted; `PERFORMANCE_BUDGET.md`). The camera retarget branch has no test.
- Small per-frame allocations and style writes.

**Loop 3 (scroll story)**
- Clicking the stop of the chapter already on the line locks the gate up to 4 s.
- "Reload while chapter 3 is in view" has no e2e (the deep link is covered).
- The header's active section is picked in insertion order rather than document order.
- The stop-scroll flick e2e covers only downward scrolls (stop 1 → 5).
- A spurious early `scrollend` after a stop click was seen once in headless Docker.

**Loop 4 (interaction polish)**
- A layout shift without scrolling can leave a pending block faded until the next scroll.
- The 1 px press translate snaps: the transition lists `transform`, but Tailwind 4 sets `translate`.
- A quick tap may not reach the pressed colour (150 ms transition), and no test shows the pressed
  colour during a touch.
- The Target card focus shows the title link's outline only.
- Closing the drawer under reduced motion has no test.
- Text inside the Target cards cannot be selected (the cost of the stretched link).

**Loop 5 (workspace)**
- Charts re-render every frame during the 300 ms sidebar transition.
- The planner's live region may re-read unchanged values.
- Code tidiness: an `onKey = onInput` alias and a stale comment.

**Loop 6 (performance and accessibility)**
- The 200 % text report does not say that the rem breakpoints move, or that px-sized text does not grow.
- Nothing asserts public ≤ local route size.
- Four routes have no route-JS budget (campaign planner, Target B, Explainability, System).
- The phone "no 3D" check in `budgets.spec.ts` finds the chunk by size (> 600 KB), not by content
  (**re-checked:** still open; `a11y-responsive.spec.ts` checks by content).
- The audit's wording on which first page fades.
- The TBT reading names no rule for "noise".
- Evidence hygiene notes on that loop's ledger.
- Resolved since: `lighthouse.sh` now fails on failed runs and prints the run window (Loop 7, `3537a71`).

**Loop 7 (Docker)**
- M1: Ctrl-C does not stop `verify.sh`.
- M3: secret-looking values are matched in config and history only, not in browser-facing files.
- M4: the CI guard can be bypassed by chaining commands.
- M5: the scripts print step names and log paths, not each command.
- M6: an external `BAZARO_REVISION` also labels images in full runs.
- M7: npm network errors are not in the build-retry pattern.
- M8: `${summary[-1]}` needs bash 4.3+; BSD sed lacks `\x1b`.
- M9: "public build from cache" is inferred from an empty scan match.
- M10: the bundle check passes vacuously on an empty manifest.
- M12: `--check-only` inspects image tags, not the running containers' images.
- M13: the image list is kept by hand in four places.
- Resolved since: M11 (`--lighthouse` run end to end in Loop 8).

**Loop 8 (visual QA), code review**
- The V-05 fix relies on Recharts' internal class name, and the chart outline rule covers every
  `svg`/`g`, not only `tabindex="-1"`.
- `ScrollRegion` is a Tab stop even when nothing overflows.
- Test gaps: V-01 passes trivially at 390 and 320; V-07 runs at one phone size; V-17 runs on one page at
  one width.

**Loop 9 (final audit), final review**
- M-6: four Docker-script fixes (`ae1b939`, `3df9e0e`, `9a3bd83`, `f773f06`) have no regression test.
- M-7: CI's public e2e job runs with one retry (`CI=1` in the e2e image); the official rule is retries off.
- M-8: `components/ui/button.tsx` calls a client hook without `"use client"`; rendering `<Button>` from a
  server page would fail to build.
- M-10: the lineage cards copy the drawing's labels by hand, so the two can drift.

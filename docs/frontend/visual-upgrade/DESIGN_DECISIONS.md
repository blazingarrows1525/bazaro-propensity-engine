# Design decisions (Loop 1)

> The `prototype/` and `screenshots/` folders named here are kept outside the repository, by the owner's choice.

Loop 1 built two throwaway browser prototypes side by side, Concept A (Signal Observatory) and
Concept C (Propensity Engine Atelier), and inspected them, as the brief requires before a concept
is chosen. This file records what was chosen and why. It is the design for Loop 2 and needs the
owner's approval before any app code changes.

Prototype: `prototype/` (run instructions in `prototype/README.md`).
Evidence: `screenshots/prototype/` and `screenshots/prototype/prototype-probe.json`.
Captured 2026-11-26.

## In plain words

Both concepts were built on the same plinth, palette, lighting and controls, so the only difference
is the idea itself. **A wins.**

- C is cleaner at first glance. But it reads as a kitchen appliance, and its two targets shrink to
  two needles on one dial.
- A is the only one where the scene itself tells the project's story. Baskets lead to checks, checks
  lead to explainable paths, and the paths lead to two separate scales and a cut-off you control.
- A's weak spot is that it is busier. Loop 2 calms it down, using lessons taken from C.

## D-01 Concept: A, Signal Observatory, with three lessons from C

### What was compared

Both prototypes use one shared harness (`prototype/shared.js`). That means the same renderer
settings, environment light, contact shadow, materials, camera rig, HTML stop buttons, Pause/Play,
Reset, drag limits, reduced-motion handling and off-screen pausing.

Two kinds of label appear below. **Measured** means the value was recorded by a script. **Judged**
is an assessment against the screenshots.

| Criterion | A · Signal observatory | C · Engine atelier | Kind |
|---|---|---|---|
| First impression in the hero (`hero-a-1440.png`, `hero-c-1440.png`) | Distinctive: an arch of two scales over a basket. Busier: thin paths, moving signals and many ticks | Very clear stacked parts, but generic. Reads as a grinder or juicer | Judged |
| Does the scene tell the project's story? | Yes. Each element is a pipeline stage. The two targets are two separate scales that never touch (gap at the apex). The cut-off plane greys out the marks below it | Partly. The parts map to stages, but the two targets become two needles on one dial, and a machine suggests a certain, causal output | Judged |
| Target A / B separation | Colour, line style (solid vs dashed), mark shape (sphere vs ring) and tick count (30 vs 90) all differ | Colour, needle tip shape and tick count differ; both share one dial | Judged |
| Best single interaction | The Decide stop has a real cut-off slider. Moving it greys out marks below the plane (`a-stop5-cutoff-moved.png`) | Choosing a part pulls it out of the stack | Judged |
| Draw calls / triangles at the first view | 34 / 54,586 | 36 / 23,062 | Measured (probe) |
| GPU frame cost, RTX 3060 laptop, 594 × 475, DPR 1 | 0.36 to 0.53 ms per frame (3 runs of 300 frames) | 0.31 to 0.52 ms per frame | Measured (`bench()`, built-in browser) |
| Software rendering (SwiftShader, worst case) | about 24 fps | about 26 fps | Measured (probe); indicative only |
| Concept code size (prototype source, unminified) | 17.2 KB raw, 5.8 KB gzip | 10.8 KB raw, 3.7 KB gzip | Measured (`gzip -9`) |
| Console errors | none | none | Measured (probe and built-in browser) |
| Keyboard | Arrows move between stops, Enter selects, focus ring visible, caption announced (`a-keyboard-stop3.png`) | Same harness | Measured for A; C shares the code |
| Reduced motion | One static frame, no animation (`a-reduced-motion.png`) | Same (`c-reduced-motion.png`) | Measured |
| 768 px tablet | Fits; stops readable (`hero-a-768.png`) | Fits (`hero-c-768.png`) | Measured |
| Low-end integrated GPUs and real phones | NOT TESTED | NOT TESTED | — |

Both are far inside any reasonable performance budget. Performance does not decide between them;
meaning does.

### Why A

1. It is the only direction where every visible element stands for a real project stage, and that
   keeps the 3D honest rather than decorative.
2. The two targets stay visibly separate in four independent ways, not by colour alone.
3. The Decide stop turns "rank first, then choose how far down to go" into something the visitor
   can do, with the "propensity is not uplift" caveat beside it.

### Three lessons taken from C

1. **Calm the first view.** C's clean first impression showed that A's overview carries too much at
   once. In Loop 2, the overview shows fewer moving signals (2 per path, not 3), lighter path lines
   and finer ticks. Detail comes in as each stop is visited.
2. **Pull the focused part forward.** C's "part slides out" made focus obvious. In A, the element
   for the active stop gets a small lift and full contrast while the rest of the scene stays as it
   is. Nothing is hidden.
3. **A physical control for the decision.** C's lever became A's cut-off slider (already in the
   prototype).

C's exploded-instrument look is not used elsewhere. It would add a second visual language.

## D-02 Stack

- three 0.187.0 and @react-three/fiber 9.8.2, both already installed. The scene is rewritten as
  React Three Fiber components; prototype code is not copied in.
- Add-ons come only from the `three` package itself: `RoomEnvironment` (about 1.7 KB gzip) and
  `RoundedBoxGeometry` (about 2.0 KB gzip).
- `BufferGeometryUtils` (9.1 KB gzip as a module) was a prototype shortcut for merging the dashed
  scale. It is **not** used in production: the dashes become one instanced mesh instead.
- No Drei, GSAP, Lenis, Spline, post-processing, cursor or physics library. Motion 14 stays for DOM
  transitions only.

## D-03 Look

Tone mapping is `NeutralToneMapping` so the brand colours stay true. Lighting is `RoomEnvironment`
reflections at 0.6, a warm key light, a cool back light and a hemisphere light. The ground shadow is
a procedural radial texture, with no shadow maps. There is no bloom, grain or other post-processing.
Full detail is in `ART_DIRECTION.md`.

## D-04 Interaction model

- **Stop buttons.** Five numbered HTML buttons are projected onto the scene. Each has an accessible
  name ("Stop 3 of 5: Understand") and `aria-pressed`. Arrow keys move between them and Enter
  selects. A stop that drifts behind the caption fades but stays focusable.
- **Pause/Play and Reset.** Both are always visible. The pause choice is remembered for the session
  (`sessionStorage`, with a safe fallback). This answers G-05 (WCAG 2.2.2).
- **Drag.** Dragging looks around within limits (yaw ±0.7 rad, pitch −0.22 to +0.28 rad) and eases
  back on the next stop. The cursor is `grab` / `grabbing`. On touch, `touch-action: pan-y` keeps
  vertical page scrolling working.
- **Cut-off slider (Decide).** A native range input. Its `aria-valuetext` uses words such as "Top of
  each ranking only", not numbers.
- **What changes for production.** The stop text moves out of the overlay card into the page's
  chapter sections; see `SCROLL_STORYBOARD.md`. The prototype showed that at the Decide stop the
  card, with its slider and caveat, covers too much of the scene (`a-stop5-cutoff-moved.png`). The
  scene keeps only a slim label for the active stop.

## D-05 Provenance in the scene

- **Target A** is blue: solid scale, solid sphere marks, 30 ticks.
- **Target B** is plum: dashed scale, ring marks, 90 ticks.
- The two scales never touch.
- REAL and SYNTHETIC badges are HTML, shown at the Estimate stop.
- Gold is used for one thing only: the cut-off.
- The stage carries the line "Illustrative geometry · no data values".

## D-06 Data rule

No value from the data export appears in the scene, its labels, shaders, metadata or the
prototype. Marks are placed by a fixed-seed generator and are illustrative. Tick counts (30 and 90)
are the target definitions' outcome windows, which the public page already states in words. This
holds whatever the owner decides on G-15.

## D-07 Gating stays as it is

The scene mounts only when all of these hold:

- the screen is at least 768 px wide;
- the visitor allows motion;
- WebGL is available;
- Save-Data is off.

The scene stays a lazy chunk. In every other case, and on context loss or error, the visitor gets
the static SVG, redrawn as the same arch, ring and basket, with the five stops as a numbered list.
Reduced motion keeps the static SVG, as today; the e2e test for this stays. The prototype's
reduced-motion canvas was only for comparison.

## D-08 Performance budget for Loop 2

- The lazy 3D chunk may grow by at most about 10%, roughly 24 KB gzip over the 238 KB baseline.
  Expected: scene and harness code about 8 to 12 KB plus add-ons about 3.7 KB. This is an estimate,
  to be measured in Loop 2.
- No increase in first-load JavaScript.
- Pixel ratio capped at 1.5 below 1024 px and 2 above.
- Rendering stops when off-screen or paused.

## D-09 Decisions still with the owner (unchanged from Loop 0)

1. **G-15.** May the dataset and pipeline counts stay in the public build?
2. **G-12.** May the obsolete `interest-cohort` entry be removed from `Permissions-Policy`?
3. **G-07.** Should the landing Target A/B cards link to their workspace pages?

## Risks

| Risk | Mitigation |
|---|---|
| A's overview feels busy on small laptop screens | Lesson 1 above; check at 1024 and 1280 px in Loop 2 |
| Thin lines alias on DPR 1 screens | Keep MSAA; minimum tube radius 0.004; check at DPR 1 |
| Low-end GPUs not measured | Measure on an integrated-GPU profile in Loop 6; DPR cap; fall back to SVG on context loss |
| Visitors read the marks as real households | The stage line "Illustrative geometry · no data values"; no numbers on marks; chapter text says so |

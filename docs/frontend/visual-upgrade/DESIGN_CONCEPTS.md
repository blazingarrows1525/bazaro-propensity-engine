# Design concepts (Loop 0 proposal, for review)

Three directions for the landing page's 3D experience and the polish around it, compared on the
brief's eight criteria, with a recommendation. **No code has been written.** The brief also asks
for a small browser prototype before the concept is final (Loop 1), so the recommendation below
is provisional until that prototype has been seen.

Rules that hold for every concept:

- Procedural geometry only: no downloaded models, textures, HDRIs or fonts for 3D text.
- No number from the data export inside the scene, its labels, shaders or metadata. Any points,
  bars or curves in the scene are illustrative, generated from a fixed seed, and say so.
- Target A stays blue and REAL; Target B stays plum and SYNTHETIC; the two are never merged or
  ranked against each other. Labels live in HTML, not only in colour.
- Nothing may show a coupon *causing* a purchase. The "Decide" stage shows ranking and a cut-off,
  with the "propensity is not uplift" caveat in text.
- The scene mounts only at ≥ 768 px with motion allowed and WebGL available, stays lazy, and
  keeps the SVG fallback (redrawn to match). Phones, reduced motion, Save-Data, no WebGL, context
  loss and errors all get the static version.
- Explanations are real HTML buttons and text. Pause/Play and Reset are visible controls.
- Stack stays Three.js 0.187 and React Three Fiber 9.8.2 with Motion 14 for DOM motion. No Drei,
  GSAP, Lenis, Spline, post-processing library or cursor library.

## Concept A — Signal Observatory

**Idea.** One sculptural object under examination, on the existing light paper ground. A
wire-and-ceramic basket sits on a low plinth. Abstract product forms (matte ceramic, one satin
metal accent) rest in it. Fine signal paths rise out of the basket and pass through a thin
translucent ring (validation), then settle as small marks along a curved, ruler-like scale
(calibrated estimate). A gold cut-off plane crosses the scale (decision). Two short pathways leave
the scale: a blue one with a 30-day arc for Target A, a plum one with a 90-day horizon for
Target B, separated in space.

**Story.** Five camera viewpoints, one per chapter: **Observe** (basket and products) →
**Validate** (the ring) → **Understand** (signal paths and their history marks) → **Estimate**
(the calibrated scale) → **Decide** (the cut-off plane, with the caveat). The chapters are normal
HTML sections; when one comes into view (`IntersectionObserver`) the camera eases to its
viewpoint. The visitor can also jump with five numbered hotspot buttons ("2 of 5 explored"),
drag to orbit within limits, pause, and reset.

**Finish.** Swiss grid and editorial type around the scene; Bauhaus geometry in the scene itself;
the aurora only as soft light behind the object. Soft contact shadow from a procedurally drawn
radial texture rather than shadow maps; reflections from three.js's built-in `RoomEnvironment`
(ships with the `three` package, no download).

## Concept B — Retail Data Universe

**Idea.** A spatial field: a central analytical object surrounded by orbiting product, category
and household signals, a few thousand instanced points in loose clusters. Scrolling moves the
camera through the field, stage by stage, toward the central object.

**Finish.** Works best on a dark ground with glow, which conflicts with the intentional light
theme. Reads as "big data".

## Concept C — Propensity Engine Atelier

**Idea.** A studio-style product presentation of a precise instrument: an exploded-view "engine"
on paper whose parts (data intake, validation gate, feature drum, calibration dial, decision
lever) separate on hover or focus, each with a label card. Large typography, layered panels,
interactive feature objects.

**Finish.** Tactile and premium, light theme, strong Bauhaus character.

## Comparison

Scores are judgements on a 1–5 scale (5 is best), with the reason in each cell. Bundle figures are
**estimates** for planning, to be measured in Loop 2 against the 238 KB baseline chunk.

| Criterion | A — Signal Observatory | B — Retail Data Universe | C — Propensity Engine Atelier |
|---|---|---|---|
| Visual distinctiveness | **4** — a single crafted object with a clear arc; distinct from the current primitives | 4 — dramatic, but close to many agency particle sites | **5** — the most unusual and tactile |
| Relevance to the Bazaro problem | **5** — each part of the object is one pipeline stage; the two targets have separate pathways | 2 — a cloud of points invites the reading "these are real households", which is untrue for Target B and not shown for Target A | 3 — clear stages, but a "machine" suggests the output is certain or caused, which conflicts with "propensity is not uplift" |
| Feasibility with current libraries | **5** — standard meshes, a few hundred instances at most, HTML hotspots, camera presets | 3 — thousands of instances and glow push toward post-processing (a new dependency) and custom shaders | 3 — many articulated parts, exploded-view choreography, the most modelling code |
| Mobile adaptation | **4** — phones get an annotated SVG of the same five viewpoints; tablets ≥ 768 px get the scene | 2 — the effect depends on scale and depth; a static version loses most of it | 3 — an exploded-view SVG works, but the instrument is detail-heavy at 390 px |
| Accessibility | **5** — five discrete, named stops map one-to-one to buttons and HTML sections; pause and reset are natural | 2 — continuous fly-through, hard to make discrete; motion-heavy | 4 — discrete parts map to buttons; hover-to-explode needs a keyboard equivalent |
| Initial bundle impact (estimate) | **small**: scene code only, roughly +5–15 KB gzip on the lazy chunk; nothing on first load | large: likely +30–60 KB gzip if post-processing is added, plus GPU cost | medium: roughly +10–25 KB gzip of geometry and choreography code |
| Long-term maintainability | **4** — one composition, five presets, plain components | 2 — performance tuning across devices, shader code | 3 — many parts and states to keep in sync with the copy |
| Risk of distracting from the evidence | **low** — calm idle motion, pausable, scene changes only per chapter | high — constant motion, spectacle first | medium — playful parts invite fiddling over reading |
| Fit with the existing light, mentor-aligned theme | strong | weak (wants a dark ground) | strong |

## Recommendation

**Concept A, Signal Observatory, finished with Concept C's material craft** (matte ceramic, one
satin metal accent, a precise instrument-like scale and ring). It is the only direction where
every visual element maps to a real stage of the project, the two targets stay visibly separate,
and every interaction has a discrete keyboard and screen-reader equivalent. It also has the
smallest bundle and the lowest distraction risk, and it resolves G-03, G-04, G-05 and G-08 in one
design. Concept B is rejected mainly on provenance: a field of "households" would imply data the
page does not show. Concept C's exploded instrument is kept as a possible detail treatment for
the Target A/B cards, not as the main scene.

The working name "Bazaro Signal Studio" from the brief fits Concept A.

## Proposed loop plan after approval

| Loop | Scope | Main gaps |
|---|---|---|
| 1 | Art direction, 3D and scroll storyboards, design decisions; a small browser prototype of the Concept A object to confirm the choice | — |
| 2 | Design tokens for motion, depth and states; rebuilt hero scene with hotspots, pause/play, reset and all scene states; redrawn SVG fallback | G-03, G-04, G-05 |
| 3 | Five-chapter scroll story (Observe → Validate → Understand → Estimate → Decide) in HTML, driving camera presets; no pinning on phones or under reduced motion | G-08, G-16 |
| 4 | Interaction polish: pressed states, arrow motion, card links and depth, active-section header, motion-safe smooth scrolling | G-06, G-07, G-09, G-20 |
| 5 | Workspace refinement and the architecture diagram fix | G-01, G-02, G-19 |
| 6 | Performance and accessibility pass (Lighthouse and route JS against the baseline, axe, keyboard, 200% text) | G-12 if approved |
| 7–10 | Docker images and the full suites, independent visual QA with before/after screenshots, final audit and documents | — |

## Decisions needed from the owner

1. **Concept**: approve A (with C's finish), or choose another direction.
2. **G-15**: may the landing page's dataset and pipeline counts (2,500 households, 711 days,
   12 tables, 23 checks, 62 features) stay in the public build? The new design will not add more
   numbers either way.
3. **G-12**: may the obsolete `interest-cohort=()` entry be removed from `Permissions-Policy`?
4. **G-07**: should the landing Target A/B cards link to their workspace pages? (In the public
   build those pages show the withheld notice.)

Nothing will be pushed, merged, deployed or published without separate approval.

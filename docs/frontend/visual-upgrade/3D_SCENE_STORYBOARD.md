# 3D scene storyboard: Signal Observatory (Loop 1)

> The `prototype/` and `screenshots/` folders named here are kept outside the repository, by the owner's choice.

What the scene contains, what each of the five stops shows, and how every scene state behaves.
Coordinates are scene units, with the plinth top at y = 0.26. They come from the approved prototype
(`prototype/concept-a.js`) and may be fine-tuned in Loop 2 against screenshots.

## Scene inventory

| Element | Built from | Approx. draw calls | Stands for |
|---|---|--:|---|
| Plinth (base, top, seam, contact shadow) | 2 cylinders, torus, canvas-texture plane | 4 | the ground: the retail data |
| Basket | 3 tori, floor disc, 22 instanced struts | 5 | a household's shopping |
| Products | lathe bottle, rounded-box carton, can, jar with lid, sphere | 6 | product signals |
| Validation ring | glass torus, ink band, 72 instanced ticks | 3 | schema, time-order and leakage checks |
| Signal paths | 6 tubes merged into one mesh (production: one geometry built by hand) | 1 | the features that carry a signal to a score |
| History marks | 24 instanced small spheres | 1 | recent behaviour that moved a score |
| Travelling signals | 12 to 18 instanced beads, ink before the ring, target colour after | 1 | signals moving through the pipeline |
| Target A scale | arc tube, 30 instanced ticks, end cap, pedestal | 4 | calibrated Target A score, 30-day window |
| Target B scale | 24 dashes (production: instanced), 90 instanced ticks, end cap, pedestal | 4 | calibrated Target B score, 90-day window, simulated |
| Ranked marks | 14 instanced spheres (A), 14 instanced threaded rings (B), fixed seed | 2 | an illustrative ranking, not data |
| Cut-off | gold translucent plane and two gold edges | 3 | the decision: how far down the ranking to go |

Total in the prototype: 34 draw calls and about 54,600 triangles at the first view. The Loop 2
target is 40 draw calls or fewer and 60,000 triangles or fewer.

## The five stops

Each stop has a numbered HTML button on the scene, an entry in the page's chapter text (see
`SCROLL_STORYBOARD.md`) and a camera viewpoint. Visiting a stop raises that element's emphasis. The
other elements keep their normal look.

| # | Stop | Camera position → target | What gains emphasis | Motion while active | Words (HTML) |
|---|---|---|---|---|---|
| 1 | **Observe** | (2.95, 1.85, 5.85) → (0, 0.82, −0.2): the whole object | Signals at the products are slightly larger | idle sway, signals travel | "It starts with baskets." Each form stands for a product signal from real shopping trips. |
| 2 | **Validate** | (1.85, 2.75, 3.05) → (0, 1.17, 0): above the ring | Glass ring opacity 0.22 → 0.58 | ring turns | "Checked before it counts." Schema, time-order and leakage checks run before any feature is built. |
| 3 | **Understand** | (−2.9, 1.6, 2.75) → (0, 1.2, −0.15): from the left side | Path lines 0.26 → 0.86 opacity; history marks appear | signals travel | "Every path can be explained." Each path keeps its history, so a score can show what moved it. |
| 4 | **Estimate** | (0.35, 1.3, 4.85) → (0, 1.12, −0.38): face-on to the arch | Marks grow (scale 0.82 → 1.14) | — | "Two calibrated scales, kept apart." Ticks count the outcome window: 30 and 90 days. REAL and SYNTHETIC badges. |
| 5 | **Decide** | (2.35, 2.95, 3.6) → (0, 1.45, −0.38): from above the plane | Gold plane 0.05 → 0.25 opacity; marks below it turn grey | gentle sweep until the slider is used | "Rank first, then choose how far down to go." Cut-off slider. Propensity-is-not-uplift caveat. |

Hotspot anchors are a point on the basket rim, the ring edge, a path midpoint, the A scale at 150°
and the right edge of the cut-off plane. Anchors that move (the cut-off) are recomputed every
frame.

### Loop 2 changes from the prototype (lessons from Concept C)

- Overview calmer: 2 signals per path, paths at 0.2 opacity, scale ticks 20% thinner.
- The active element lifts slightly (0.02 to 0.04 units) and reaches full contrast; nothing else
  dims.
- The B scale dashes become one instanced mesh instead of merged geometry.

## Scene states

| State (`data-hero-mode` / reason) | When | What the visitor sees | Controls |
|---|---|---|---|
| `loading` | chunk downloading or first frame not drawn | the static SVG, with a quiet "Loading 3D view" note for screen readers | stop list (static) |
| `ready` | WebGL running, motion on | the live scene | stops, Pause, Reset, drag |
| `paused` | visitor pressed Pause (remembered for the session) | the scene frozen; camera moves and the slider still work | Play, Reset, stops, drag |
| `reduced-motion` | OS setting | static SVG (no canvas, as today) | stop list in the chapters |
| `small-screen` | under 768 px | static SVG | stop list in the chapters |
| `save-data` | Save-Data header or setting | static SVG | — |
| `webgl-unavailable` | context creation fails | static SVG | — |
| `context-lost` | `webglcontextlost` | static SVG replaces the canvas; message for screen readers | — |
| `error` | any render error caught by the boundary | static SVG | — |
| off-screen | out of view by more than 200 px | last frame kept; no rendering | — |

## The static SVG (redrawn in Loop 2)

The SVG shows the same arch and basket composition, flat. It has the blue solid scale on the left,
the plum dashed scale on the right, the ring, the basket and one gold line. Five numbered markers
match the stops, and their descriptions are a visible list beside or below it. It is not a
screenshot of the 3D scene: it is drawn as vector shapes so it stays sharp and small.

## Never in the scene

- numbers from the data export;
- household IDs;
- a ranking order that claims to be real;
- text that is only inside the canvas;
- a coupon that "causes" anything.

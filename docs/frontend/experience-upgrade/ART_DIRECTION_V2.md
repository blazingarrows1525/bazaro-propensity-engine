# Art direction V2

Status: **approved by the owner on 2026-12-15 and built.** Sketches: [`moodboard.jpg`](moodboard.jpg)
(drawings of the idea, not renders).

## 1. Three concepts, scored

1 to 5, **5 is always better** (so 5 for risk means low risk, 5 for cost means cheap). These are judgements.

| Criterion | 1. Signal Observatory, opened up | 2. Retail Intelligence Universe | 3. Editorial Data Atelier |
|---|---|---|---|
| Distinctiveness | 4 | 4 | 3 |
| Relevance to the product | 5 | 3 | 4 |
| Visual hierarchy | 4 | 2 | 5 |
| Interaction quality | 5 | 3 | 3 |
| Accessibility | 4 | 2 | 5 |
| Mobile adaptation | 4 | 2 | 5 |
| Performance risk | 4 | 2 | 5 |
| Build and upkeep cost | 4 | 2 | 4 |
| **Total (of 40)** | **34** | **20** | **34** |

- **1. Signal Observatory, opened up.** The existing instrument, larger and better made, which the visitor can
  take apart into five named parts.
- **2. Retail Intelligence Universe.** A journey through connected spaces from transactions to decision. Rejected:
  clouds of forms invite the reading "these are real households", it needs a new scene, and it loses most on a phone.
- **3. Editorial Data Atelier.** Strong typography and evidence, with a sculpture that mostly stands still. It ties on
  points, but alone it would not give the interactive 3D experience asked for.

**Recommendation: Concept 1 leads, Concept 3 is the supporting language.** The instrument is the one memorable thing
on the landing. Editorial type, spacing and hierarchy carry everything else, including the whole workspace.

**Style vocabulary:** Swiss and editorial structure, Bauhaus geometry in the instrument, aurora only as soft light.
Glass on one part only, the validation ring. Not used: dark stages, neon, particles, grain, clay, liquid chrome,
custom cursors.

## 2. The idea in one line

> An instrument you can open: five parts, one for each step from basket to decision.

| Stage | Part | Open view |
|---|---|---|
| 1 Observe | Basket and products on the base | stays at the bottom |
| 2 Validate | Glass ring | lifts clear of the basket |
| 3 Understand | Signal paths | stretch between ring and scales |
| 4 Estimate | Scale A (blue, solid) and Scale B (plum, dashed) | move apart, never joined |
| 5 Decide | Gold cut-off plane | rises to the top |

One button, **"Open the instrument" / "Close the instrument"**, does it. It works by click, tap and keyboard, the
part names are HTML, and nothing depends on dragging. Under reduced motion a static open drawing is shown instead.

## 3. Landing composition

- **Hero (1024 px and up):** the text keeps the left 5 of 12 columns. The scene takes the right 7 and runs off the page
  edge with no visible box. The object is about 1.4 times larger. Text never sits on the object.
- **Stop rail:** one row under the scene, `1 Observe · 2 Validate · 3 Understand · 4 Estimate · 5 Decide`, names always
  visible, with a sentence for the current stop. It replaces the floating numbers, the note card and the counter. Only
  the current part carries a marker in the scene.
- **Chapters:** the scene stays beside the text. Each stop gets a distinct view: low and close on the basket; from above
  through the ring; side-on along the paths; straight on at the two scales; raised, looking across the cut-off.
- **768–1023 px:** a shorter scene stays in view at the top of the story. Choosing a stop changes the scene without
  scrolling the page away.
- **Phones:** no WebGL, as now. Five drawings made for the size, and an open-view drawing.
- **Chapter 5:** the slider reads the planner's own curve and shows the real share of purchases reached, with REAL and
  "historical, not uplift" beside it. The plane moves with it and stays labelled illustrative. Where data is withheld, it
  shows no numbers and is labelled "Illustrative cut-off".

## 4. Materials and light

| Part | Now | Proposed |
|---|---|---|
| Products | simple cylinders and boxes | lathe-turned bottle and jar, rounded box; three ceramic tones |
| Basket | hairline wire | thicker satin wire, folded rim, handle |
| Ring | flat transparent torus | thicker torus, brighter at its edges (a small shader change), engraved ticks |
| Scales | thin tubes with separate ticks | flat machined arc with inset ticks; B stays dashed |
| Cut-off | two gold lines when seen edge-on | thin plate with a visible face from every stop |
| Shadow | one radial blob | soft contact shadows under base, basket and pedestals |
| Reflections | stock room environment | small studio made of light panels, generated in code |

No transmission, post-processing, shadow maps, downloaded model, texture or HDR file.

## 5. Token proposal (extend, do not replace)

| Token | Value | Use |
|---|---|---|
| `--surface-raised` | `#ffffff` with elevation 2 | the one important panel on a page |
| `--surface-sunken` | `#f4f3ee` | quiet notes, chart wells |
| `--rule-strong` | `#14213d`, 1 px | editorial section rules |
| `--text-display-xl` | `clamp(2.25rem, 1.2rem + 4.2vw, 4.75rem)`, line height 1.02 | hero headline only |
| `--text-numeric-lg` | `clamp(2rem, 1.4rem + 1.6vw, 3rem)` | headline results |
| `--motion-slow` | `700ms` | open and close |
| `--motion-camera` | `1400ms` | stop to stop |
| `--elevation-3` | `0 12px 32px rgb(20 33 61 / 0.12)` | open menus, sticky score result |

Colours, fonts, radii, focus ring and the two existing motion tokens stay. Gold is used only for the cut-off; a visited
stop gets an ink tick instead. **Dashed means simulated, only.** The external study gets a solid grey border and its
written label.

## 6. Workspace language

No 3D. Each page opens with its question, its provenance and **one** main caveat. Other caveats stay in full as quiet
notes where they apply. Target A has a solid blue edge, Target B a dashed plum edge. Long pages get section navigation.

## 7. Route-by-route interaction plan

| Route | New or changed interaction | Keyboard and touch | Reduced motion |
|---|---|---|---|
| `/` | open and close; stop rail; real cut-off; limited drag | buttons and slider; step buttons for the cut-off; page scroll kept on touch | static drawings, same words and numbers |
| `/methodology` | sticky contents marking the current section | links | no smooth scrolling |
| `/graphify` | states only; content unchanged | unchanged | unchanged |
| `/app/overview` | corrected API wording; whole-panel hover on the targets | the link stays the one action | no lift |
| `/app/target-a`, `/app/target-b` | section navigation; chart cards; bar rows with exact values always shown | links; data tables stay | no entrance |
| `/app/campaign-planner` | slider, field and reset as one control; chart framed with table | as now | values change without a flash |
| `/app/explainability` | full feature names on hover, focus and in the table | focusable rows only where names are cut | none |
| `/app/scoring` | result beside the form from 1280 px; diverging contribution bars; group completeness | result announced; on phones the page moves to the result | no bar growth |
| `/app/data-quality` | lineage nodes highlight their inputs and outputs | focusable nodes, same text in a list | instant |
| `/app/system` | four separate lines: service answered, model loaded, version verified, scoring enabled | button | no spinner rotation |

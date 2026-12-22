# Art direction, version 3: "Own label"

Replaces [ART_DIRECTION_V2.md](../experience-upgrade/ART_DIRECTION_V2.md) (Signal Observatory). Decided with the
owner's request of 2026-12-22: a drastic redesign with 3D, movement and things to touch, realistic to look at.
[AUDIT.md](AUDIT.md) has the reasons, pictures and measurements.

![The landing page](landing.webp)

## The idea

Bazaro is a grocer, and the model predicts purchases of the store's own brand. So the site looks like an own-brand
range on a shelf: one ink printed on flat, cheerful colour, packs and food you could pick up, wobbling price signs, striped
awnings.
The twelve groceries are not decoration. They are the twelve product categories with the highest own-brand purchase
rate in the data, in that order, and the bars they stand on are as tall as that rate.

## Four rules

1. **One ink on flat colour.** Text is always the same dark blue (white on the green ground). Colour lives in large
   flat areas: a page or a section has one ground.
2. **Depth means touch.** Only what can be pressed, dragged or opened is raised, and marigold is the colour of touch.
   Flat means: this is for reading. A card with numbers never pretends to be a button.
3. **Real is solid, simulated is dashed or hatched.** Target B's lines are dashed and its bars and groceries hatched.
   Nothing real is ever dashed. A comparison line is dotted, and its key says so.
4. **The data moves only when it changes.** Bars and lines spring to new values, a sign swings when its number is
   new. Nothing in a chart moves for show, and every value also stands in a table.

## Parts

| Part | What it is | Where |
|---|---|---|
| Key | A raised button. It sinks when pressed; a chosen one stays pressed and turns marigold | `.key` in `globals.css`, `ui/button-class.ts`, `ui/choice.tsx` |
| Slab | A thick card that opens a page. It leans towards the pointer | `ui/tilt.tsx` |
| Wobbler | A sign on a springy strip, hanging from a shelf rail. Two damped springs, run only while it swings | `ui/wobbler.tsx` |
| Aisle, stall | A coloured section with a scalloped edge; a page header under a striped awning | `.aisle`, `.stall`, `shell/page-top.tsx` |
| Range | A slider with a key as its handle | `ui/range.tsx` |
| Stage | One live 3D scene behind the page. It plays in the page's own boxes | `components/stage/` |
| Plot | The one chart kit: pointer, finger and arrow keys read every value | `charts/plot.tsx` |
| City | The week as 168 towers, one per hour | `eda/city.ts` |
| Dial | The score on a grocery scale | `scoring/dial.tsx` |

**Type.** Anek Latin by Ek Type (Mumbai), SIL Open Font License, served by the site itself. Its width axis does the
work of a second typeface: headlines are set at 125% width and extra bold, text at normal width.

**Colour.** Ink `#161d4f` on `#f5f7fc`; touch `#ffb61e`; Target A `#1a5fd0`; Target B `#98298a`; grounds leaf, sky,
mint, salmon, lilac, rose. `src/lib/tokens.test.ts` checks the contrast of every pair that carries text, and
`e2e/stage.spec.ts` measures text over the running scene against the pixels really drawn behind it.

## The 3D stage

- **The page comes first.** Headline, text and buttons are in the server's HTML with a still picture of every scene. The
  3D code is requested only when the browser is idle, and the live scene then takes the picture's place.
- **One canvas** lies behind the text, and the scenes are anchored to boxes in the page (`data-stage-slot`), so
  scrolling is the browser's own and nothing is pinned.
- **Soft bodies.** Each grocery is a body on springs that leans, squashes and dents in its vertex shader. They can be
  picked up, thrown and bumped into each other. They steer clear of text.
- **Who gets it.** Everyone with a graphics chip on the landing page. In the workspace, only beside a mouse on a wide
  window. With reduced motion, data saving or no graphics chip the pictures stay and a button offers the scene.
  Without WebGL there is no button.
- **Every part is made of something.** Each piece of a product names its material, and `surfaces.ts` gives that material its
  grain, wear and shine: printed card rubbed white at the folds, a painted can with cold drops, a bottle with juice glowing
  through it, blistered crust, egg shell, potato skin, wax, scooped ice, waffle, creased film, foil, spun metal, painted
  timber, brass. All of it is computed from the point's place on the resting shape, so it never slides when a product bends.
- **Light like a photo studio.** One large key light from the left with soft shadows, plus a room of light panels that shows
  in every shiny surface. Each scene has its own ground colour, which tints the light from below.
- **Prices sit where a shelf has them:** above the back row, on the edge of the front row.
- **Slower computers.** Frames that take too long lower the detail, then drop the shadows. When the browser draws without a
  graphics chip, the same shapes are built from under a third of the triangles. The scene always keeps real time.
- **It stops.** A Pause button is always on screen while something moves. Nothing is drawn when paused, off screen or in
  a hidden tab, and leaving the page gives the drawing context back.
- **It carries no result it is not allowed to.** The still pictures are rendered without data, so a build that withholds
  results leaks nothing through them.

## Where every asset comes from

Nothing was downloaded. No model, texture, photo or sound is used.

| Asset | Made by | Licence |
|---|---|---|
| Twelve groceries, belt, scanner, stands, gate, carton layers | code: `stage/soft-geometry.ts`, `products.ts`, `pieces.ts` | project code |
| Pack labels and reliefs | drawn on a canvas in code: `stage/labels.ts` | project code |
| Materials and their noise | computed in code: `stage/surfaces.ts`, `stage/noise.ts` | project code |
| Studio light | plain panels in code: `stage/studio.ts` | project code |
| Still pictures, `apps/web/public/stage/*.webp` | captures of this scene, without data; phones have their own of the wide scenes | project asset |
| Logo and icon | drawn in code: `shell/brand.tsx`, `app/icon.svg` | project asset |
| three.js 0.187 | npm | MIT |
| Anek Latin | Google Fonts, self-hosted at build time | SIL OFL 1.1 |
| Lucide icons | npm | ISC |

Removed with this change: React Three Fiber, Motion and Recharts.

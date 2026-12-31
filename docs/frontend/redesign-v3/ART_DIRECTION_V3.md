# Art direction, version 3: "Own label"

Replaces [ART_DIRECTION_V2.md](../experience-upgrade/ART_DIRECTION_V2.md) (Signal Observatory). Decided with the
owner's request of 2026-12-22: a drastic redesign with 3D, movement and things to touch, realistic to look at.
[AUDIT.md](AUDIT.md) has the reasons, pictures and measurements. This is the state after the second round of the same
day, when the owner asked for a real shop, larger 3D charts, less text and a simpler menu.

![The landing page](landing.webp)

## The idea

Bazaro is a grocer, and the model predicts purchases of the store's own brand. So the site looks like an own-brand
range in a real shop: oak shelves, painted walls, a checkout and an aisle out of focus, packs and food you could pick up,
one ink printed on flat, cheerful colour, wobbling price signs, striped awnings.
The twelve groceries are not decoration. They are the twelve product categories with the highest own-brand purchase
rate in the data, in that order, and the bars they stand on are as tall as that rate.

## Five rules

1. **One ink on flat colour.** Text is always the same dark blue (white on the green ground). Colour lives in large
   flat areas: a page or a section has one ground.
2. **Depth means touch.** Only what can be pressed, dragged or opened is raised, and marigold is the colour of touch.
   Flat means: this is for reading. A card with numbers never pretends to be a button.
3. **Real is solid, simulated is dashed or striped.** Target B's lines are dashed and its bars, towers and groceries
   striped in plum. Nothing real is ever dashed. A comparison line is dotted, and its key says so.
4. **The data moves only when it changes.** Towers rise once when their chart comes into view, bars and lines spring to
   new values, a sign swings when its number is new. Nothing in a chart moves for show, and every value also stands in a
   table.
5. **One finding, one large chart.** A section opens with its answer as the headline and one chart you can turn. The other
   plots, the numbers and the exact rules are folded below it. Large and lively is for the landing page; pages for reading
   keep one small shelf in their header.

## Parts

| Part | What it is | Where |
|---|---|---|
| Key | A raised button. It sinks when pressed; a chosen one stays pressed and turns marigold | `.key` in `globals.css`, `ui/button-class.ts`, `ui/choice.tsx` |
| Slab | A thick card that opens a page. It leans towards the pointer | `ui/tilt.tsx` |
| Wobbler | A sign on a springy strip, hanging from a shelf rail. Two damped springs, run only while it swings | `ui/wobbler.tsx` |
| Aisle, stall | A coloured section with a scalloped edge; a page header under a striped awning | `.aisle`, `.stall`, `shell/page-top.tsx` |
| Range | A slider with a key as its handle | `ui/range.tsx` |
| Stage | One live 3D scene behind the page. It plays in the page's own boxes | `components/stage/` |
| Finding | One question of a page: its answer as the headline, one large chart, the rest folded away | `dashboard/finding.tsx` |
| Towers | The 3D charts: a grid of numbers as towers on a plate. Drag it to turn it, point, tap or use the arrow keys to read it | `charts/tower-chart.tsx`, `charts/towers.ts` |
| Plot | The flat charts: pointer, finger and arrow keys read every value | `charts/plot.tsx` |
| Goal, hundred | A result on a bar with the brief's goal marked on it; a share as so many bags out of a hundred | `dashboard/goals.tsx`, `dashboard/hundred.tsx` |
| Department bar | One filter for every headline, chart and table of the data page. It stays in view while the page scrolls | `eda/dashboard.tsx` |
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
- **A real shop.** Each box holds a photo-like picture of the scene: our own render of our own shop. When the live scene is
  ready, it gives way to the same picture with empty shelves, and the live groceries stand on them, seen by the same
  camera and lit from the same side. Boards nobody sees (`floor.ts`) hide what is behind them and catch the shadows.
- **Things with weight.** Each grocery is a stiff body with corners and friction (`world.ts`, 240 small steps a second, no
  library). It stands, tips over, rolls and bumps its neighbours. It can be taken off the shelf, put back and thrown, and
  scrolling makes the shelf hop. Soft packs still give a little: a lean, a squash, a dent under the finger.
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
- **Calm where people read.** A workspace page has one small shelf that comes out of the edge of its header.
- **Slower computers.** Frames that take too long lower the detail, then drop the shadows. When the browser draws without a
  graphics chip, the same shapes are built from under a third of the triangles. The scene always keeps real time.
- **It stops.** A Pause button is always on screen while something moves. Nothing is drawn when paused, off screen or in
  a hidden tab, and leaving the page gives the drawing context back.
- **It carries no result it is not allowed to.** The shop pictures are rendered without data, so a build that withholds
  results leaks nothing through them.

## The 3D charts

- **The same numbers three times:** as towers, as a flat view and as a table. The 3D never shows anything the others lack.
- **Reading comes first.** Names lie flat over the drawing in the page's own type. A name that would sit on another is left
  out, a glass sheet marks the level to beat, and a tap prints the exact value below the chart and speaks it.
- **One drawing context for all charts of a page.** Each is drawn in it and copied to its own canvas, only while it is on
  screen and only while something moves.
- **Late and optional.** The 3D code comes when the first chart is near. With reduced motion the flat view comes first and a
  key offers the 3D one; without WebGL the flat view is the chart.

## Where every asset comes from

Nothing was downloaded. No model, texture, photo or sound is used.

| Asset | Made by | Licence |
|---|---|---|
| Twelve groceries, belt, scanner, stands, gate, carton layers | code: `stage/soft-geometry.ts`, `products.ts`, `pieces.ts` | project code |
| Pack labels and reliefs | drawn on a canvas in code: `stage/labels.ts` | project code |
| Materials and their noise | computed in code: `stage/surfaces.ts`, `stage/noise.ts` | project code |
| Studio light | plain panels in code: `stage/studio.ts` | project code |
| The shop: shelves, counter, walls, checkout, lamps, the aisle behind | code: [`shop-pictures/`](shop-pictures/) | project code |
| Shop pictures, `apps/web/public/stage/*.webp` | path traced in Blender (Cycles) from the groceries and the shop above, without data; phones have their own of the wide scenes | project asset |
| Logo and icon | drawn in code: `shell/brand.tsx`, `app/icon.svg` | project asset |
| three.js 0.187 | npm | MIT |
| Anek Latin | Google Fonts, self-hosted at build time | SIL OFL 1.1 |
| Lucide icons | npm | ISC |

Removed with this change: React Three Fiber, Motion and Recharts.

## Making the shop pictures again

Only needed when a grocery, a label or the layout of a scene changes. Blender is used as a Python package (`bpy`, 5.2) and
is not part of the site.

1. Copy [`stage-lab-page.tsx`](shop-pictures/stage-lab-page.tsx) to `apps/web/src/app/stage-lab/page.tsx`, start the
   development server and run `node export.mjs http://localhost:3000`. It writes the models, the label sheet and the layout
   of every scene. Then delete the copy.
2. `python sets.py 1 200` renders each scene twice, stocked and empty, the blurred shop apart from the sharp shelf
   (about 6 minutes for all of them on an RTX 3060).
3. `python finish.py` puts them together and writes the files in `apps/web/public/stage/`.

The working files go to `shop-pictures/work/`, or to the folder named in `SHOP_WORK`. They are not in Git.

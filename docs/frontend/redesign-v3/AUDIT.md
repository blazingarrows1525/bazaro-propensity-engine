# Front-end audit and redesign V3 (2026-12-22)

What was wrong with the front end, what was learned from current 3D sites, what changed, and what was measured.
The design rules are in [ART_DIRECTION_V3.md](ART_DIRECTION_V3.md); the decisions are D-30 to D-32 in the
[decision log](../../project/DECISION_LOG.md).

![The landing page: twelve own-brand groceries that can be picked up and thrown](landing.webp)

## 1. What was wrong

The owner's verdict on the previous version was "basic": no 3D that does anything, no wobble, nothing to touch. The
audit of the code agrees.

| Finding | Evidence in the previous version |
|---|---|
| 3D lived on one page | [ART_DIRECTION_V2.md](../experience-upgrade/ART_DIRECTION_V2.md) says "No 3D" for the workspace, where most pages are |
| Phones got no 3D at all | the same document: "Phones: no WebGL"; the scene was switched off below 48 rem |
| Nothing in the 3D could be touched | the pointer only moved the camera (`observatory/camera-rig.tsx`); buttons beside the scene chose a part or opened the instrument |
| The 3D did not show what the project is about | an abstract instrument: a basket of plain forms, a glass ring, paths and an arch. `observatory/stops.ts` says "No data values" |
| Buttons looked printed on | flat fills with a 1 px press |
| No data exploration on the site | 17 figures existed only as files in the repository |
| Charts could be read, hardly used | recharts with tooltips; the only control was the cut-off, on the planner and on the landing page |

## 2. What current 3D sites do

Lists read: [Utsubo's best three.js sites](https://www.utsubo.com/blog/best-threejs-websites-2026),
[Thanor's best 3D websites](https://thanor.ai/blog/best-3d-websites) and
[MDX's examples](https://mdx.so/blog/best-3d-websites-2026-examples). Sites tried in a browser:
[Lusion](https://lusion.co), [Oryzo](https://oryzo.ai), [Igloo](https://www.igloo.inc),
[Shopify Editions](https://www.shopify.com/editions/spring2026), [Vercel Ship](https://vercel.com/ship) and
[Jelly UI](https://jelly-ui.com). Technique: [100 three.js tips](https://www.utsubo.com/blog/threejs-best-practices-100-tips),
[Codrops on efficient scenes](https://tympanus.net/codrops/2025/02/11/building-efficient-three-js-scenes-optimize-performance-while-maintaining-quality/),
[Vercel's 3D badge](https://vercel.com/blog/building-an-interactive-3d-event-badge-with-react-three-fiber) and
[spring shaders](https://lucasvanmol.github.io/posts/spring-shaders). No code was copied from any of them.

| Lesson | What it became here |
|---|---|
| The headline never waits for the 3D | headline, buttons and a still picture are in the first HTML; the scene replaces the picture later |
| The 3D has one job | the groceries are the twelve product categories with the highest own-brand purchase rate, and they act out each step |
| It answers a touch at once | each product can be poked, picked up and thrown; it bends, squashes and swings back |
| It rests when nobody looks | nothing is drawn off screen, in a hidden tab or when paused |
| There is a way out | still pictures without a graphics chip, with less motion or with data saving, and a button to start the scene anyway |

## 3. What changed

**One live scene behind the pages.** The same twelve groceries tell the story on the landing page and stand in the
header of every workspace page. They are made in code: printed card with rubbed edges, a cold can with drops on it,
baked crust, wax, ice, crinkled film, painted wood, brass. Nothing was downloaded.

![Purchase rates as a shelf: each product stands on a bar as tall as its rate](bars.webp)

![Real and simulated never look alike: solid groceries for Target A, hatched ones for Target B](stands.webp)

![A workspace page: header under a striped awning, real and simulated results side by side](overview.webp)

**An interactive EDA dashboard** at `/app/data-exploration`: 13 charts in six parts, one department filter, the week
as a 3D city or a flat heatmap, and a table under every chart.

![The week as 168 towers, one per hour](eda.webp)

**A campaign planner that answers the brief.** Choose one offer or all of them, set four values, and see the
scenario-estimated margin against contacting everyone and the best list for each of 27 offers.

![The best list for each offer, scenario-estimated](planner.webp)

**Controls with depth.** Keys sink when pressed, signs swing on springs when their number changes, sliders have a key
as their handle. Depth always means "you can touch this"; anything flat is for reading.

**On a phone** the landing page runs the scene too, with fewer pixels and lighter materials. Workspace pages show it as a
still picture and download no 3D code.

![Landing page, EDA and planner on a phone](phone.webp)

## 4. Problems found by testing, and fixed

| Problem | Fix |
|---|---|
| The first version of the scene blocked the page for about a second while it started | the work is split into short steps that let clicks through |
| Without a graphics chip the realistic materials drew 6 frames a second, in slow motion | the same shapes from under a third of the triangles, and a clock that keeps real time: 11 to 25 frames a second at desktop size, at the right speed |
| Prices of the front bars covered the products behind them | they sit on the bar's front edge, as on a shelf; phones now show all twelve instead of six |
| The scanner announced "Cheese" while the ice cream passed | it reads only what stands under the arch |
| Day names of the 3D week overlapped on a phone | a label that would sit on another is left out |
| Phones showed no groceries on workspace pages, and tiny ones in the wide scenes | still pictures made for the size |
| At 200% text size some figures ran out of their tiles | figures follow the width of their tile |
| On Linux the public build's privacy scan stopped at six digits inside a compiled image library: one of the new EDA totals, by chance | the scan is unchanged; the library, which the public build does not use, is left out of it |
| The planner's best list said "top 43%" although the data is measured in ten steps | it stops only where the data was measured |

## 5. Measured

One Windows 11 computer (Ryzen 7, its own graphics chip), production build, 2026-12-22.

| | Result | Limit |
|---|---|---|
| Frame rate, every scene, 1440 × 900 and 390 × 844 | 60 a second | |
| Draw calls a frame | 27 to 70 | 70 |
| 3D code | 143 KB | 262 KB |
| Page blocked while the scene starts, browser already running | 33 to 60 ms in total, longest step about 80 ms | |
| The same, first page of a freshly opened browser | 96 to 887 ms in total | |
| Scripts, landing page at 390 px (before: 398 KiB) | 264 KiB | 110% of this |
| Scripts, Target A at 390 px (before: 317 KiB) | 200 KiB | 110% of this |

The script sizes leave out the 3D code. A phone with a graphics chip loads it after the landing page is ready, which brings
that page to about 400 KiB, as before.

| Tests | Result |
|---|---|
| Browser tests on the production builds (Chromium) | 214 of 214 pass, among them WCAG checks with axe on every page, contrast over the running scene, keyboard walks, 200% text size, the main button on the first screen of every phone in Playwright's list, and three failures of the API |
| Every page in Firefox 159 and in WebKit 27.2 (Safari's engine), desktop and phone size | no errors, no sideways scroll; Firefox runs the live scene |
| Unit tests of the web app | 362 pass, 2 skipped |
| Python tests | 300 pass |
| Scan of the public build | 884 private or data-derived markers, none found |

## 6. Not done, and limits

- **The live scene was not tried in Safari.** WebKit on Windows has no WebGL, so it showed the still pictures, as designed.
- **No real phone was used.** Phone sizes were emulated on the computer above, so the frame rate on a real phone is not known.
  The scene lowers its detail by itself when frames take too long.
- **The Docker run (`scripts/docker/verify.sh`), Lighthouse and the HawkScan security scan were not run**: Docker was off, and
  there is no HawkScan key on this computer. The three API failures that Docker normally sets up were run with separate
  local servers instead.

Closed on 2026-12-22: the slides, the final report, the frontend guide and the demo script now show the new interface.
The versions with the old one are in [docs/archive](../../archive/handover_2026-11-30/README.md).

## 7. How to run it again

```bash
cd apps/web
npm test
BASE_URL=http://127.0.0.1:3000 PUBLIC_URL=http://127.0.0.1:3001 npx playwright test
```

The browser tests need both builds running (see the [deployment runbook](../DEPLOYMENT_RUNBOOK.md)). The 3D tests draw in
software on every processor core, so run `stage.spec.ts` and `stage-lifecycle.spec.ts` on their own.

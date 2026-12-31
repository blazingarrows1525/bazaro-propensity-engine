# Front-end audit and redesign V3 (2026-12-22)

What was wrong with the front end, what was learned from current 3D sites, what changed, and what was measured.
The design rules are in [ART_DIRECTION_V3.md](ART_DIRECTION_V3.md); the decisions are D-30 to D-32 in the
[decision log](../../project/DECISION_LOG.md).

Sections 1 to 7 describe the first round, which went live in the afternoon. Section 8 describes the second round, made
the same day after the owner had seen the first. The pictures show the site after both.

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

## 8. The second round

The owner looked at the live site and asked for changes to everything: the 3D groceries, the layout, the data page and
the other pages.

| Asked for | What it became |
|---|---|
| Groceries like real photos, in a real shop | Every scene is a photo-like picture of our own shop, path traced from our own models; no photo was used. When the live scene is ready, its groceries stand in the empty version of the same picture: same camera, same light, shadows on the same boards |
| Bigger and livelier, but also smaller and calmer | The landing page is large, and its groceries have weight: they stand, tip over, roll, and can be taken off the shelf, put back and thrown. Pages for reading keep one small shelf in the header |
| Fewer and bigger charts, more of them in 3D, more plots | The data page asks six questions. Each opens with its finding and one large 3D chart; 13 more plots are folded below |
| One filter for all charts | One department bar drives every headline, chart and table of the data page and stays in view |
| 3D inside the pages, charts instead of tables | 18 3D charts on seven pages. Tables are one click below the chart they belong to |
| Much less text | Headlines say the finding, rules and definitions are folded, and every model input has a plain name |
| A simpler menu | Seven entries instead of ten. The method, what drives a score, the data checks and the system page share "How it works". No address changed |

No model, label, metric or published number changed. The data page's new totals (seasons, customer groups, shared baskets,
spend before the first campaign) come from the same raw files, and none rests on fewer than 10 households.

**Problems found by testing, and fixed**

| Problem | Fix |
|---|---|
| Browsers allow only a few drawing contexts, and one page has six 3D charts | all charts of a page share one context and copy their picture to their own canvas |
| A chart that scrolled into view while the page was still starting could stay an empty box. A busy browser reports several changes in one go, and the code looked at the oldest | the last report counts, in all four places that watch the window |
| Until its first drawing, a 3D chart showed all its names in one heap in the corner | names stay hidden until the drawing says where they belong |
| A jump to a topic left its headline a third of the window down, or under the filter | it lands right below the filter, at every size |
| On small phones the hero picture was a strip and the Play button lay on the main button | a taller picture and a smaller button |
| At 200% text size the method page ran out of the window by 30 pixels | the list may break its lines |
| A turned chart stopped dead at the end of its turn | it gives a little and swings back |

**Measured** on the same computer, production build:

| | Result | Limit |
|---|---|---|
| Frame rate, every landing scene, 1440 × 900 and 390 × 844 | 59 to 60 a second | |
| Draw calls a frame, landing scenes | 23 to 53 | 70 |
| Frame rate while scrolling through the data page and the planner in six seconds | 59 to 60 a second | |
| Drawing while nothing moves on those pages | none | |
| Scripts at 390 px, read to the bottom: landing page | 307 KiB | 110% of this |
| The same: data page, own-brand model, planner, data checks | 349, 360, 355 and 355 KiB | 110% of this |
| The same: overview | 432 KiB | 110% of this |

The pages with 3D charts load about 146 KiB more than before, once the first chart is near. That is the price of 3D inside
the pages. A visitor who prefers less motion gets the flat charts and does not pay it.

| Tests | Result |
|---|---|
| Browser tests on the production builds (Chromium) | 234 of 234 pass, the three failures of the API among them, which ran against servers of their own |
| Every page in Firefox and in WebKit 27.2 (Safari's engine), desktop and phone size, read to the bottom | no errors, no sideways scroll; both run the live scene and all 18 3D charts |
| Unit tests of the web app | 409 pass, 2 skipped |
| Python tests | 309 pass |
| Scan of the public build | 963 private or data-derived markers, none found |

The 3D charts draw in software in these tests, like the scene. `eda.spec.ts` and `a11y-input.spec.ts` therefore also need the
computer to themselves (section 7); beside other work they run into their time limits.

**Not done.** No real phone and no Mac was used: Safari's engine ran here on Windows. The Docker run, Lighthouse and the
HawkScan scan were not run on this computer. The slides, the report, the guides and the demo script show the pages and the
page names of the first round.

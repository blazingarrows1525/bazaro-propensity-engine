# Interaction matrix — experience upgrade

Every control a visitor can see, on every route. The list was read from the running pages (links, buttons,
fields, disclosures and focusable regions), not from memory. It replaces
[`visual-upgrade/INTERACTION_MATRIX.md`](../visual-upgrade/INTERACTION_MATRIX.md) as the current one.

Touch was checked by **emulation only**. No real phone, tablet or screen reader was used.

## Rules that hold everywhere

| State | Rule |
|---|---|
| Hover | only on devices that hover; a fill, border or underline changes, never the layout |
| Keyboard focus | a visible 2 px ring on every stop |
| Pressed | darker fill or dimmed text, 1 px press on buttons |
| Busy | spinner, `aria-busy`, a second press is ignored |
| Touch | no hover state stays stuck after a tap; every control is at least 24 px in both directions, page buttons and form fields 36 to 48 px |
| Reduced motion | no press movement, arrow nudge, fade, glow or smooth scroll; the 3D scene is never requested |

## Every route

| Control | Action and response | Keyboard | Reduced motion | Guard |
|---|---|---|---|---|
| Skip to content | focus moves to the page content | first Tab stop | same | `app.spec` "skip link…" |
| Brand, header links, footer links | open their page or landing section; the section in view is underlined | Tab, Enter | instant jump | `links.spec`, `scroll-story` |
| Header menu (below 768 px) | opens a drawer; choosing a link closes it | Enter, Escape; focus is kept inside and returned | no slide | `app.spec`, `a11y-input` |
| Text link with an arrow | opens its page; the arrow moves a little | Tab, Enter | arrow still | `button.test` |
| Wide table or figure | scrolls sideways inside its own frame | focusable, arrow keys | same | `a11y-responsive` |

## Landing

| Control | Action and response | Mouse | Keyboard | Touch | Without the live scene | Guard |
|---|---|---|---|---|---|---|
| Explore the workspace, Read the methodology | open those pages | click | Enter | tap | same | `app.spec` "CTAs…" |
| The instrument | turns within limits | drag | not needed: the stops give every view | sideways drag; a vertical swipe scrolls the page | a drawing of the same parts | `a11y-input` "touch on the 3D hero" |
| Open / Close the instrument | takes the instrument apart into five named parts, and puts it back | click | Enter, Space | tap | switches between two drawings; phones show both, one under the other | `hero-scene` "the instrument opens…", `hero-ui.test` |
| Pause / Play | stops the sway; remembered for the visit | click | Enter, Space | tap | not shown, nothing moves | `hero-scene` "pause is remembered…" |
| Reset | closed instrument, first view, any drag undone | click | Enter, Space | tap | not shown | `hero-scene` |
| Five stops (Observe to Decide) | move the camera to that part, scroll to its chapter, focus its heading | click | arrows, Home, End, Enter | tap | no buttons: a numbered list says the same | `hero-scene`, `scroll-story` |
| Scrolling the chapters | the scene follows the chapter being read; the page scrolls normally | wheel | Page Down | swipe | drawings beside each chapter | `scroll-story` |
| Chapter 5 slider, and the − and + buttons | shows the share of purchases reached at that cut-off, **read from the same curve as the campaign planner and only at the ten points that were measured**, with the caveat | drag, click | arrows, Page keys, Home, End | drag, tap | values change without animation | `hero-scene` "the cut-off slider…", `hero-ui.test` |
| Target A and Target B cards | open their workspace pages | click anywhere on the card | one link per card | tap | same | `app.spec` G-07 |

The withheld public build shows the chapter 5 drawing with no figures.

## Methodology and Graphify

| Control | Action and response | Guard |
|---|---|---|
| On this page (10 links) | jump to the topic; the one being read is marked | `workspace-structure.test`, `links.spec` |
| Graph links | open the published graph or its GitHub source in a new tab | `links.spec` |

## Workspace: every page

| Control | Action and response | Keyboard | Touch | Guard |
|---|---|---|---|---|
| Sidebar links | open the page; the current one is filled | Tab, Enter | drawer below 1024 px | `app.spec` |
| On this page | jump to the section; the one being read is marked. Shown on six long pages | Tab, Enter | in the drawer; closes it and moves focus to the section | `app.spec` "the section links…", `workspace-structure.test` |
| Collapse sidebar | narrows it to icons | Enter, Space | — | `app.spec` |
| Breadcrumb | back to the overview | Enter | tap | `links.spec` |
| Refresh API status | asks the server again; busy until it answers; offline is named as such | Enter, Space | tap | `api.spec`, `audit-regressions.test` |
| Definition (ⓘ) | opens the metric's definition | Enter; Escape closes and returns focus | tap | `a11y-input` |
| View data table | shows the numbers behind a chart | Enter, Space | tap | `app.spec` |
| Charts | show values at the pointer | use the data table | tap opens; tap again, tap outside, scroll or Escape closes | `visual-qa` V-04, N-01 |

## Workspace: page controls

| Page | Control | Action and response | Guard |
|---|---|---|---|
| Overview | evidence links, Check again | open a target's page; repeat the four API checks | `api.spec` |
| Campaign planner | slider, number field, Reset to 10% | six outcomes and the gold point on the curve move together; an out-of-range value is flagged and not applied | `app.spec`, `audit-regressions.test` |
| Data quality | lineage parts (8) | pointing at, focusing or tapping a part dims the unrelated ones and says in words what feeds it and what it feeds | `app.spec` "a lineage part…", `lineage.test` |
| Scoring | model choice | switches the form and drops any pending answer | `api.spec` |
| Scoring | feature groups | open and close; each says how many fields are filled | `visual-qa` V-16 |
| Scoring | fields and their clear buttons | a cleared field is sent as missing; text that is not a number is an error; a value outside the observed range is flagged and sent as typed | `form-logic.test` |
| Scoring | Score | one real request; the answer appears beside the form, or is scrolled to on a phone; errors move focus to a summary | `api.spec` |
| Scoring | Reset to demo vector | restores the medians | `form-logic.test` |
| System | Check again | repeats the four checks for both models | `api.spec` |

On a public build without live scoring, the scoring form is replaced by a notice and no request is made
(`public.spec`).

## Deliberately absent

No search box, theme switch, custom cursor, smooth-scroll takeover, pinned section that traps the wheel, sound,
or button without an action.

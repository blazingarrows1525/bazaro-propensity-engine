# Interaction matrix (Loop 0 baseline and target)

Rule from the brief: every visible control maps to a real action and response. No fake search
bars, dead toggles, decorative buttons, or pointer cursors without an action.

**Current** is what was observed on 2026-11-26 (probe script and screenshots in
`screenshots/baseline/`, plus the named e2e tests, which passed in the baseline run). **Target**
is what later loops must deliver; it is a requirement, not a claim. Touch behaviour was checked
with Playwright touch emulation only; **real-device touch is NOT TESTED**.

Baseline checks that apply to the whole site:

- Elements with `cursor: pointer` and no action on the landing page: **none** (probe
  `pointerWithoutAction`, 1440 px).
- Every keyboard focus stop shows a visible indicator (e2e `app.spec.ts` "every keyboard focus
  stop shows a visible indicator"); on the primary CTA it is a 2 px solid outline at 2 px offset.
- No fake or non-functional control was found on any route.

## Landing page

| Element | Mouse | Keyboard | Touch | Current response | Target response |
|---|---|---|---|---|---|
| Primary CTA "Explore the workspace" | hover: background `#14213d` → `#22325a`; press: **no change** | Enter; reached at Tab stop 7; focus ring | tap navigates | navigates to `/app/overview` (e2e "CTAs lead to the workspace and the methodology") | add a pressed state and a short arrow nudge (off under reduced motion); same destination |
| Secondary CTA "Read the methodology" | hover: background white → `#eef1f4`; press: no change | Enter; focus ring | tap navigates | navigates to `/methodology` | same as primary, secondary styling |
| Header links (Product, Model evidence, Methodology) | hover: background tint only; no active-section state (`aria-current` absent on anchors) | Tab, Enter | tap | jump to `#objectives`, `#evidence`, or route | active-section indicator while scrolling; underline or tint on hover; same destinations |
| Header "Open workspace" | hover: background change | Tab, Enter | tap | `/app/overview` | pressed state |
| Mobile header menu (< 768 px) | — | Enter, Escape | tap | opens the navigation drawer | unchanged behaviour; motion polish only |
| Skip link | — | first Tab stop, Enter | — | focus moves to `#main` (e2e "skip link moves focus to the main content") | unchanged |
| 3D hero scene (≥ 768 px, motion allowed) | **pointer tilt only**, max 0.08 rad, no drag, cursor `auto` | **none**: canvas is `aria-hidden`, no focusable element in the hero | **none** (scene never mounts below 768 px) | slow continuous turn; nothing to discover | controlled interaction: drag or pointer to orbit within limits, clear affordance, all of it also reachable from external controls |
| Scene hotspots | **do not exist** | — | — | — | real HTML buttons positioned over the scene (or beside it on small screens); focus/Enter or tap shows an explanation; no number from the export in the public build |
| Pause / reset controls | **do not exist** | — | — | motion stops only through the OS reduced-motion setting (G-05) | visible Pause/Play and Reset buttons (Enter/Space), state announced, pause remembered for the session |
| SVG hero fallback | none | none | none | static illustration | the same hotspot explanations as a static list or annotated figure |
| Target A / Target B cards (section 01) | **no hover change**; not links | not focusable | none | static `article` | whole card (or its title) links to `/app/target-a` / `/app/target-b`, with hover depth and a focus ring; SYNTHETIC label kept on Target B |
| STEPS cards (section 02) | no hover change | not focusable | none | static | stay non-interactive, or become steps of the scroll story; must not look clickable if they are not |
| "See the explanations" link | colour change | Tab, Enter | tap | `/app/explainability` | arrow nudge, pressed state |
| Architecture diagram region | horizontal scroll at narrow widths | focusable region (`tabIndex=0`), arrow keys scroll | swipe scrolls | static SVG with `title`/`desc`; label overlap G-01 | fixed label, legible at 390 px |
| CTA band links | colour change | Tab, Enter | tap | workspace, methodology | pressed states |

## Workspace

| Element | Mouse | Keyboard | Touch | Current response | Target response |
|---|---|---|---|---|---|
| Sidebar links | hover: background tint; press: no change | Tab, Enter; `aria-current="page"` on the current page | tap | route navigation (e2e "sidebar links navigate and mark the current page") | pressed state; unchanged behaviour |
| Sidebar collapse | hover tint | Enter/Space; `aria-expanded`, `aria-controls="workspace-sidebar"` | tap | collapses the sidebar | unchanged; motion only |
| Mobile drawer (< 768 px) | — | Enter opens, Escape closes, focus trapped and returned | tap | opens a dialog named "Bazaro workspace" (probe and e2e "drawer opens, traps focus, closes on Escape and returns focus") | unchanged behaviour |
| API status "Check again" | hover tint | Enter/Space | tap | re-checks `/api/health?fresh=1`; offline and degraded states (BUG-02/04) | pressed and busy states; health semantics unchanged |
| Overview target panels | no hover change; panel is not a link | the "Target A model evidence →" link inside is | tap on the link | link to the target page | panel hover depth; the link stays the single action (no nested interactive elements) |
| KPI definition (ⓘ) buttons (8 on overview) | hover: background, colour and border change | Enter opens, Escape closes | tap opens | definition popover | unchanged behaviour; 24 × 24 px minimum target kept |
| Charts | Recharts tooltip on hover | data table alternative for every chart (e2e "charts have data tables") | tap shows the tooltip | value details | visible focus on chart regions where supported; tables stay |
| Planner slider | drag | arrow keys | drag | estimate updates; caveat stays (e2e "the slider and number field change the estimate; the caveat stays") | unchanged logic; output change animated only without reduced motion |
| Planner number field | type | full keyboard; can be cleared and retyped (BUG-01) | native input | synchronised with the slider | unchanged |
| Scoring form and model switch (local build) | focus, press | full keyboard | tap | validated score with reasons; stale results discarded (e2e api.spec) | control states only |
| Scoring (public build) | — | — | — | disabled; no prediction shown (e2e public.spec) | unchanged |

## After Loop 4 (2026-11-26)

Delivered against the Target column above:

- **CTAs, buttons and button-styled links:** hover lift (pointer devices only), a pressed state (1 px press and a darker fill), a busy state with a spinner that blocks a second submission, and an arrow nudge on hover. Under reduced motion the press translate and the nudge are off.
- **Text links with arrows:** one `ArrowLink` component with an underline on hover, dimming while pressed, and the arrow nudge.
- **Header, footer and sidebar links:** pressed states. The header underlines the section in view (Loop 3).
- **Definition (ⓘ) buttons:** a pressed state and an open state. Popovers fade and scale in and out.
- **Mobile drawer:** slides in and out. Focus trap, Escape and focus return are unchanged (e2e).
- **"Check again" and "Score with …":** busy and disabled while the request is in flight; enabled again after an error (unit test).
- **Target A / Target B cards (landing):** full-card links to their workspace pages, with hover depth (owner-approved G-07).
- **Overview target panels:** unchanged and still not links. The brief's "card hover only when interactive" wins over this matrix's "panel hover depth".
- **Landing sections:** fade up as they scroll into view. They are never hidden without JavaScript, under reduced motion, in print, or once any part is visible.
- **No fake controls:** e2e checks that every element with a pointer cursor on `/` and `/app/overview` belongs to a real control.

Still **NOT TESTED** on real touch devices; touch was checked with Playwright emulation only.

## After Loop 5 (workspace refinement)

- **Overview target panels:** four metrics in a 2 × 2 grid instead of 3 + 1. A wrapped metric label keeps its ⓘ button right after its last word.
- **Planner:** when the applied share changes (slider, field or Reset), the six outputs glow briefly. There is no glow on page load, for an invalid draft, or under reduced motion.
- **Charts:** the data-table disclosure shows a chevron that turns, open and pressed states, and reads "Hide data table" while open. Tooltips share one style. Data tables remain the keyboard and screen-reader alternative; charts stay unanimated.
- **Workspace page change:** a short fade inside `main` (`main` itself stays, so focus still lands on it).
- **Sidebar collapse:** the width eases. Neither of these moves under reduced motion.

## Not to add

No custom cursor, smooth-scroll hijacking, scroll-jacked pinning that traps the wheel, autoplay
audio, or decorative toggles. Any element that looks interactive must be one of the rows above.

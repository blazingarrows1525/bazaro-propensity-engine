# Initial visual gap register (Loop 0)

Every finding has one classification from the brief, a priority, its evidence, and the loop that
should handle it. Evidence files are in `screenshots/baseline/`. Observed 2026-11-26.

Classifications: **VW** confirmed visual weakness · **FB** confirmed functional bug · **A11Y**
confirmed accessibility problem · **PERF** confirmed performance problem · **SEC/PROV**
security or provenance risk · **PREF** subjective design preference · **ND** not a defect.

Priorities: **P1** fix in this upgrade · **P2** should fix · **P3** optional.

| ID | Finding | Class | Priority | Evidence | Loop |
|---|---|---|---|---|---|
| G-01 | The "private network" label (`architecture.tsx:42`, x = 474 in a 980-wide viewBox) runs into the FastAPI box text ("/health /models /score") at every width | FB (rendering) | P1 | `architecture-diagram-{1920,1440,1280,1024,768,390}.png`; probe found the label at the same relative position at all six widths | **Fixed in Loop 3**: the label is two centred lines inside the 48-unit gap (measured x 474–517 between the boxes at 470 and 520); unit test `diagrams/architecture.test.tsx`; `screenshots/loop3/architecture-1440.png` |
| G-02 | At 390 px the diagram keeps `min-w-[640px]` inside a scroll region, so its 11-unit text renders at about 7 px and most of it is off-screen until the visitor scrolls sideways | VW | P2 | `architecture-diagram-390.png`. The region is focusable and has `title`/`desc`, so it is not an accessibility failure | **Fixed in Loop 3**: below 640 px the diagram is a stacked list of the same five parts, with the same words; `screenshots/loop3/architecture-390.png` |
| G-03 | The hero scene is generic: primitive boxes and cylinders, a wire cube and dots under flat, even light. Nothing in it relates to Bazaro's evidence (signals → validation → calibrated score → decision), and a static screenshot reads as a placeholder | VW | P1 | `hero-webgl-t0.png`, `hero-webgl-t3s.png`, `hero-scene.tsx:82-101` | **Fixed in Loop 2**: Signal Observatory scene, `screenshots/loop2/landing-1440.png`, `stop1…5-*.png` |
| G-04 | Orbiting dots (radius 1.9–2.26) leave the frame and are cut off at the hero's rounded `overflow-hidden` edge | VW | P2 | `landing-local-1440.png` (spheres cut at the right edge near x ≈ 1336), `hero-webgl-t3s.png` | **Fixed in Loop 2**: no orbiting dots; the object sits inside the frame at every stop, `screenshots/loop2/` |
| G-05 | The hero turns continuously (`frameloop="always"`, `hero-scene.tsx:113`) for as long as it is on screen, in parallel with the page text, and the page offers **no pause, stop or hide control**. It stops only when the OS reduced-motion setting is on. W3C's Understanding 2.2.2 describes the required mechanism "in the sense of a pause button". The earlier audit counted the OS setting as meeting 2.2.2; this register takes the stricter reading | A11Y (WCAG 2.2.2, Level A, conservative reading) | P1 | probe `hero`: no focusable element in the hero, canvas `aria-hidden`; `ACCESSIBILITY_AUDIT.md` line 44 | **Fixed in Loop 2**: visible Pause/Play (remembered for the session) and Reset; e2e `hero-scene.spec.ts`; `screenshots/loop2/paused.png` |
| G-06 | Buttons and links change only `background-color` on hover; **no pressed state** (probe `activeChanges` is empty for both CTAs) and no elevation or arrow motion. `button.tsx` declares `transition-colors` only | VW | P1 | `state-primary-cta-{default,hover,active}.png`, probe `landing1440.primaryCta` | **Fixed in Loop 4**: buttons and button-styled links have hover lift, a pressed state (1 px press, darker fill) and a busy state; arrows nudge on hover (not under reduced motion); e2e `interaction-states.spec.ts`; `screenshots/loop4/` |
| G-07 | The Target A and Target B cards on the landing page are not links and do not respond to hover, although the brief's matrix expects them to open the target pages | VW | P2 | probe `cards`: `isLinkOrHasLink: false`, `hoverChanges: {}`; `state-card-hover.png` | **Fixed in Loop 4 (owner-approved)**: each Target card is a full-card link to its workspace page, with hover depth; SYNTHETIC label kept; e2e `app.spec.ts` |
| G-08 | Below the hero the landing is a uniform document: six numbered sections with the same type scale and white bordered cards, no visual progression, one diagram. 4,003 px at 1440, 7,737 px at 390. The project's own story (signals → validation → features → calibrated model → decision) is told only in text | VW (judgement backed by the full-page captures) | P1 | `landing-local-1440-full.jpg`, `landing-local-390-full.jpg`, probe `sections` | **Fixed in Loop 3**: five chapters (Observe → Decide) drive the pinned scene on wide screens; `screenshots/loop3/chapter1…5-1440.png`, e2e `scroll-story.spec.ts` |
| G-09 | Header anchor links have no active-section indicator while scrolling (`aria-current` absent on the landing) | PREF | P3 | probe `headerLinks` | **Fixed in Loop 3**: header links carry `aria-current="true"` and an underline for the section in view; e2e `scroll-story.spec.ts` |
| G-10 | Focus is visible everywhere (2 px solid outline, 2 px offset) | ND | — | `state-primary-cta-focus-visible.png`; e2e focus test | keep |
| G-11 | No element has a pointer cursor without an action; no fake controls | ND | — | probe `pointerWithoutAction: []` | keep |
| G-12 | `Permissions-Policy` includes `interest-cohort=()`, which Chromium 159 does not recognise, so every page load logs a console warning (50 in the probe run) | FB (minor, console noise) | P3 | `next.config.ts:33`; probe console log. Removing an obsolete directive weakens nothing, but it is a security-header change, so it needs owner approval | 6 (performance and accessibility), with approval |
| G-13 | `THREE.Clock … deprecated` warning on every canvas mount | ND for Bazaro code: it comes from `@react-three/fiber` 9.8.2 (`dist/events-*.esm.js`), not from `hero-scene.tsx` | P3 | probe console log; grep of the package | track upstream; do not upgrade for this alone |
| G-14 | The 3D chunk (238 KB encoded) is downloaded at ≥ 768 px in both builds; landing JS is 483 KB at ≥ 768 px and 245 KB on phones | ND (baseline and budget) | — | `BASELINE_AUDIT.md` §4.1 | budget for loop 2: the new scene must stay lazy and should not grow this chunk by more than about 10% without a documented reason |
| G-15 | Section 02 hard-codes dataset and pipeline counts (2,500 households, 711 days, 12 tables, 23 checks, 62 features) and shows them in the public build. They describe the dataset and pipeline, not results, and the public scan passes; but the withheld notice says the public build has "no numbers … computed from the data" | SEC/PROV (owner decision) | P2 | `app/(marketing)/page.tsx` `STEPS`; `landing-public-1440-full.jpg` | decision before loop 3; new 3D labels and hotspots must not add more numbers either way |
| G-16 | At phone widths the first screen is text only: the hero illustration starts below the fold (about y = 760 at 390 px) | PREF | P3 | `landing-local-390.png` | **Fixed in Loop 3**: below 768 px the picture sits between the headline and its supporting text; `screenshots/loop3/landing-390-first-screen.png`, e2e in `a11y-responsive.spec.ts` |
| G-17 | No horizontal overflow on any route at any of the ten widths | ND | — | probe `overflowX: false` everywhere | keep |
| G-18 | Reduced motion keeps the SVG fallback and mounts no canvas; phones never download the 3D chunk | ND | — | probe `reducedMotion`; e2e "reduced motion keeps the static fallback and mounts no canvas" | keep |
| G-19 | Workspace controls follow the same colour-only pattern: sidebar links change background tint only, no pressed state; KPI panels are static | VW | P2 | `state-sidebar-link-*.png`, `state-definition-button-*.png`, probe `workspace` | **Fixed in Loop 4**: sidebar, header and footer links and the definition buttons have pressed states; definition buttons show when their popover is open; "Check again" and scoring show a busy state and cannot double-submit. Overview panels stay still: they are not links (brief: card hover only when interactive) |
| G-20 | `scroll-behavior` is `auto`, so header anchors jump instantly | PREF | P3 | probe `htmlScrollBehavior: auto` | **Fixed in Loop 3**: smooth anchors only under `prefers-reduced-motion: no-preference`; route changes stay instant (`data-scroll-behavior="smooth"`) |

## Summary by class

| Class | IDs |
|---|---|
| Confirmed functional bug | G-01, G-12 |
| Confirmed accessibility problem | G-05 |
| Confirmed visual weakness | G-02, G-03, G-04, G-06, G-07, G-08, G-19 |
| Confirmed performance problem | none found in Loop 0 (mobile TBT 218–410 ms and F-11 are already recorded in `PERFORMANCE_AUDIT.md`) |
| Security or provenance risk | G-15 (owner decision) |
| Subjective design preference | G-09, G-16, G-20 |
| Not a defect | G-10, G-11, G-13, G-14, G-17, G-18 |

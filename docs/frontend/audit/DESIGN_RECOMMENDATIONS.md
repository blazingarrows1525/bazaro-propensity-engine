# Design recommendations (Phase 3)

This audit was given two reference lists of 39 visual styles. The question was which of them suit an
enterprise retail-analytics research tool whose first duty is to show numbers and caveats
honestly. Each style was judged against four criteria:

1. **Readability of data**: contrast, numerals and chart legibility.
2. **Trust**: does it look like evidence or like marketing?
3. **Accessibility**: WCAG 2.2 AA contrast, affordances and motion.
4. **Cost**: bundle size, rendering, maintenance.

## Verdict per style

| Style | Verdict | Where | Why |
|---|---|---|---|
| Swiss design | **Adopted (primary)** | everywhere | grid, strong type hierarchy, generous whitespace: the information hierarchy of a research report |
| Editorial | **Adopted (primary)** | methodology, long reading | measured line length (`68ch`), eyebrow labels, captions and sources under every figure |
| Minimalism | **Adopted** | workspace | one accent per target, no ornament that could be mistaken for data |
| Bauhaus | **Adopted (geometry)** | brand mark, hero, diagrams | square + quarter arc + dot = basket, outcome window, household |
| De Stijl | **Adopted (sparingly)** | diagrams, section rules | primary-coloured blocks for grouping; never behind numbers |
| Vector art | **Adopted** | SVG hero fallback, lineage and architecture diagrams | crisp at any size, tiny, accessible with text equivalents |
| Aurora | **Restrained** | landing hero only | three soft radial gradients behind the hero object, never behind text or data |
| Futuristic | **Restrained** | the single 3D hero | one slow procedural scene; off on small screens, reduced motion, Save-Data and no-WebGL |
| Isometric | **Restrained** | the oblique basket in the SVG fallback | explanatory, not decorative |
| Mid-century modern | Not adopted | – | warm palette could compete with the target colours |
| Glassmorphism | **Rejected for data surfaces** | – | translucent panels reduce text contrast over charts. The only use is the sticky header's `backdrop-blur-sm` over the page background, with a 95 % opaque fill |
| Neumorphism | Rejected | – | soft extrusions weaken control affordances and fail non-text contrast (1.4.11) |
| Skeuomorphism | Rejected | – | adds texture without information |
| Liquid chrome | Rejected | – | glossy gradients behind numbers distort perceived values |
| Cyberpunk, Vaporwave, Y2K, Psychedelic, Glitch | Rejected | – | neon contrast extremes and motion near numbers undermine trust; glitch effects on values would look like data errors |
| Maximalism, Anti-design, Brutalism, Memphis, Grunge, Graffiti | Rejected | – | deliberate visual noise conflicts with dense operational pages |
| Pop art, Collage, Paper cutout, Clay, 3D inflated, Pixel art, Retro | Rejected | – | playful registers suit consumer marketing, not a research prototype with caveats |
| Surreal, Bohemian, Victorian, Art Nouveau, Steampunk, Ukiyo-e, Handwritten | Rejected | – | ornament and script type reduce scanability and suggest a brand story the data does not support |

The implemented direction (`VISUAL_DIRECTION.md`, `DESIGN_SYSTEM.md`) already matches the verdict:
Swiss and editorial minimalism with Bauhaus geometry, one aurora wash and one 3D object on the
landing page only. **No restyling was done in this audit.** The checks below found no visual
defect that a style change would fix, and the brief forbids redesign for fashion.

## Measured checks behind the verdict

| Check | Result |
|---|---|
| Text contrast tokens (`tokens.test.ts`) | ink 15.4:1, muted 7.3:1, Target A 5.3:1, Target B 6.1:1, gold text 5.4:1, control borders 3.5:1 |
| axe WCAG 2.2 A/AA on 10 routes × 2 builds | no serious or critical violations |
| Overflow at 320, 360, 375, 390, 430, 768, 1024, 1280, 1440 and 1920 px | none, both builds |
| Focus indicator on the first 40 tab stops | present on every element |
| Colour as the only signal | provenance badges carry text and an icon; chart series differ by dash and marker; caveats carry the word "Caveat" |

## Recommendations (IDEA: intent, details, examples, adjustments)

| # | Intent | Details | Priority |
|---|---|---|---|
| D-1 | Make planner input errors visible | Done in BUG-01: the field keeps the typed text, marks it `aria-invalid`, and the hint turns red: "Enter a whole number from 1 to 100. Still showing 25%." | done |
| D-2 | Make offline visibly different from "API down" | Done in BUG-04: amber "Offline", and "Browser offline · API status unknown" on wide screens | done |
| D-3 | Document the withheld components in the design system | Done (BUG-11) | done |
| D-4 | Pixel-level visual regression | Add `toHaveScreenshot` baselines for 3 routes × 2 widths, masking only the build timestamp. Run in Docker for stable fonts | P2 |
| D-5 | Dark theme | Not requested and not needed for the research audience; tokens are ready (CSS variables) if it is ever wanted | not planned |

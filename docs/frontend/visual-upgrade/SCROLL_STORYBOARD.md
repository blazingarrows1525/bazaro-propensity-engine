# Scroll storyboard: the landing page as five chapters (Loop 1)

How the landing page turns into a scroll story driven by the Signal Observatory, without taking
over the scrollbar. This covers G-08 (the uniform landing), G-09 (no active-section indicator) and
G-16 (the phone's first screen is text only).

## Rules

- **Normal scrolling always.** No scroll hijacking, no wheel trapping, no scroll-linked animation
  on every frame.
- The scene changes **per chapter**. An `IntersectionObserver` with a threshold around 0.55 marks
  which chapter is in view, and the camera eases to that stop.
- Clicking a stop button scrolls to its chapter, smoothly only when motion is allowed. Focus moves
  to the chapter heading.
- The chapter text is the real content: normal HTML headings, paragraphs and links. The scene only
  illustrates it.
- No pinning on phones or under reduced motion. On wide screens the scene column uses CSS
  `position: sticky`, which is not scroll hijacking.

## Page order

| # | Section | Today | After Loop 3 |
|---|---|---|---|
| — | Hero | text and generic 3D | text and the Signal Observatory overview (stop 1 active), Pause/Reset, five stop buttons |
| — | Evidence | headline metrics (local) / withheld notice (public) | **unchanged** in content and position |
| 1 | **Observe** | section 01 "Blanket promotions treat every basket the same." with the Target A/B cards | same text and cards; the cards become links if the owner approves G-07 |
| 2 | **Validate** | section 05 "Built so the numbers can be trusted, and their limits seen." | moved up to chapter 2; same four rules, plus a link to Data quality |
| 3 | **Understand** | section 02 (pipeline steps) and section 03 "Every score shows what moved it." | combined as one chapter; step cards stay non-interactive; dataset counts only if the owner approves G-15 |
| 4 | **Estimate** | target definitions spread across sections 01 and 02 | a short chapter: two targets, two calibrated scores, REAL vs SYNTHETIC, kept apart; no metrics here (they stay in the evidence block) |
| 5 | **Decide** | section 04 "Rank first, then decide how far down to go." | same text and caveat; the cut-off slider lives here as an HTML control linked to the scene; link to the campaign planner |
| — | Architecture | section 06 diagram | unchanged except the G-01 label fix and better phone legibility (G-02) |
| — | Closing call to action | dark band | unchanged |

No wording about targets, labels, metrics or the caveat changes. Sections move and gain a chapter
number. A chapter is new only where the current page has no single place for it (Estimate).

## Layout by width

| Width | Scene | Chapters | Active-stop sync |
|---|---|---|---|
| ≥ 1024 px | right column, `position: sticky; top: header height + 24px`, 5:4 | left column, each at least about 70% of the viewport tall so one chapter is in focus at a time | yes: the chapter in view sets the stop; a stop button scrolls to its chapter |
| 768 to 1023 px | in the hero only (not sticky) | single column below | stop buttons scroll to chapters; chapters do not move the camera (the scene is off-screen) |
| < 768 px | static SVG in the hero, moved **above** the headline's supporting text so the first screen is not text only (G-16) | single column; each chapter starts with a small inline SVG vignette of its part of the object | none (no WebGL) |
| reduced motion, any width | static SVG | as at < 768 px | none |

## Header

The header's section links get an active indicator, an underline with `aria-current="true"`, which
follows the chapter in view (G-09). Anchor jumps use smooth scrolling only under
`prefers-reduced-motion: no-preference` (G-20).

## What each chapter shows in the scene

| Chapter | Stop | Scene change on entering | On leaving |
|---|---|---|---|
| 1 Observe | 1 | overview camera; signals at products a little larger | — |
| 2 Validate | 2 | camera above the ring; ring clearer and turning | ring back to normal |
| 3 Understand | 3 | side view; paths darken, history marks appear | paths fade back |
| 4 Estimate | 4 | face-on to the arch; marks grow; REAL/SYNTHETIC badges in the text | marks back to normal size |
| 5 Decide | 5 | view from above; gold plane clearer; marks below it grey; slider active | the plane keeps the visitor's setting |

## Tests to add in Loop 3

- Scrolling through the chapters sets each stop in order. Check `aria-pressed` on the stop buttons
  and the header's `aria-current`.
- A stop button moves focus to its chapter heading.
- No horizontal overflow at the ten widths.
- Under reduced motion, no canvas and no smooth scrolling.
- The public build: chapters render, the evidence block still shows the withheld notice, and the
  public output scan passes.

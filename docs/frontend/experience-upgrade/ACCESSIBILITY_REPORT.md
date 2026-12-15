# Accessibility report — experience upgrade

**Scope:** automated checks and scripted keyboard, touch and text-size checks in Chromium. **No person has tested
this with a screen reader or on a real phone or tablet.** Those checks are still pending, so this is not a
claim of conformance.

## Checked automatically on every run

| Check | Where | Result |
|---|---|---|
| axe, serious and critical rules | every route at desktop size, in both builds; landing and overview at ten widths (320 to 1920 px); the 3D hero; the phone layout | none found |
| axe, one extra sweep by hand on 2026-12-16 | every route at 320, 390, 768 and 1440 px after scrolling to the end, plus both score results | nothing serious in 48 checks; one heading level corrected |
| Lighthouse accessibility score | 8 pages, three runs each | 100 |
| Colour contrast | tokens, badges and sunken surfaces | pass |
| Keyboard | every stop reachable both ways, focus visible, nothing traps it | pass |
| 200 % text | every route at 1280 px | no sideways scroll, nothing cut |
| 320 px width (same as 400 % zoom) | every route | no sideways page scroll |
| Reduced motion | no WebGL requested, nothing fades or slides | pass |
| Touch (emulated) | stops, swipe, sideways drag, chart tooltips, no stuck hover | pass |

The exact test names are in [`INTERACTION_MATRIX_V2.md`](INTERACTION_MATRIX_V2.md).

## What changed for people using assistive technology

- **The 3D scene has a full alternative.** It is hidden from assistive technology; five named buttons, a text note and
  a spoken status line say the same. Without WebGL, on phones and with reduced motion, drawings replace it.
- **Opening the instrument is announced in words**, part by part.
- **Fewer interruptions.** The planner and the scoring page each announce one sentence, not six separate numbers.
- **Errors take you to them.** A failed check moves focus to its summary.
- **Colour never works alone.** REAL and SYNTHETIC are written out, simulated data is also dashed, and raises or lowers
  is written beside each contribution.
- **The lineage drawing can be used by keyboard**, and each part describes what feeds it.
- **Bars are HTML lists**, so their names and values are text. Other charts keep their data table.

## Pending: needs people or devices

| Check | Why it matters |
|---|---|
| NVDA with Chrome, VoiceOver with Safari | reading order, announcements and the two drawings have only been checked in the accessibility tree |
| A real iPhone, Android phone and tablet | touch feel, browser toolbars, system text size |
| Windows high-contrast mode | not tested |
| Voice control | names match visible labels by rule; not tried with a person |

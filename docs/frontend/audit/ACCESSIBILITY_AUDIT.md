# Accessibility audit (Phase 4)

Target: **WCAG 2.2 Level AA** as an engineering goal. This audit does **not** claim conformance:
automated checks pass, but the manual screen-reader pass (§5) has not been done.

## 1. Automated checks

| Check | Scope | Result (2026-11-26, final images) |
|---|---|---|
| axe-core 4.14, tags `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa` | 10 routes, local build | no serious or critical violations |
| same | 10 routes, **public** build (new in this audit) | no serious or critical violations |
| Lighthouse accessibility category | 9 pages (see `PERFORMANCE_AUDIT.md`) | see the table there |
| Reflow (1.4.10): no horizontal page scroll | 10 routes × 10 widths: 320, 360, 375, 390, 430, 768, 1024, 1280, 1440, 1920 | pass |
| Resize text to 200 % (1.4.4), at 1280 px | 10 routes (new test) | **failed on 8 routes before BUG-13**; pass on all 10 after |
| Visible focus on every tab stop (2.4.7) | first 30 stops on `/`, overview, planner, scoring (new test) | pass |
| Contrast tokens (1.4.3, 1.4.11) | `tokens.test.ts` | text ≥ 5.3:1 (ink 15.4:1); control borders 3.5:1 |

## 2. Keyboard and focus

| Item | How verified | Result |
|---|---|---|
| Skip link is the first tab stop and moves focus to `<main>` | e2e "skip link moves focus" | pass |
| Mobile drawer: focus trapped, Escape closes, focus returns to the menu button | e2e "drawer opens, traps focus…" (Radix Dialog) | pass |
| Navigating from the drawer closes it | e2e | pass |
| Planner slider operable with arrow keys; number field synchronised | e2e | pass |
| Planner number field: clearing and retyping works; invalid value announced | BUG-01 fix: `aria-invalid` and a polite live-region hint | pass |
| Scoring form: error summary with `role="alert"` lists each field | e2e "invalid input is explained" | pass |
| Definition popovers open with Enter or click, close with Escape, return focus | Radix Popover's documented behaviour; reachable in the focus walk | not separately tested |
| Back/forward and deep links | e2e (new) | pass |
| Sidebar collapse button states its expanded state and what it controls | `aria-expanded` + `aria-controls` (A11Y-01) | fixed |
| Focus not obscured by the sticky header (2.4.11) | `scroll-padding-top: 5rem`; focus walk shows the outline | pass |

## 3. Semantics and alternatives

| Item | Implementation |
|---|---|
| Landmarks | header, nav (Workspace, Breadcrumb, Main), main, footer; sidebar `aside` labelled |
| One H1 per page; Section H2; chart H3 | `PageHeader`, `Section`, `ChartFrame` |
| Charts | `role="img"` with a written summary, plus a native `<details>` "View data table" with the exact values; series also differ by dash and marker |
| Tables | `<caption>`; first column as row headers (`th scope="row"`); wide tables scroll inside a labelled, focusable region |
| Status messages (4.1.3) | API status `role="status" aria-live="polite"`; scoring result region `aria-live="polite"`; errors `role="alert"` |
| Provenance not by colour alone (1.4.1) | badges carry REAL / SYNTHETIC / EXTERNAL STUDY text plus an icon; caveats carry the word "Caveat" |
| Target size (2.5.8) | most controls 36–48 px; the ⓘ definition buttons are exactly 24 × 24 px (passes the minimum) |
| Motion (2.3.3, 2.2.2) | CSS entrance disabled by `prefers-reduced-motion`; hero uses `MotionConfig reducedMotion="user"`; the 3D scene never mounts under reduced motion; charts do not animate |
| Language | `<html lang="en-GB">` |

## 4. Findings

| ID | Finding | Status |
|---|---|---|
| BUG-01 | Planner field could not be cleared; invalid entries were silently clamped | fixed |
| BUG-04 | Offline state was announced as "API unreachable" (misleading status text) | fixed |
| A11Y-01 | Collapse button lacked `aria-controls` | fixed |
| BUG-13 | **Resize text (1.4.4)**: with text at 200 % on a 1280 px screen, 8 of 10 routes scrolled sideways (header labels, KPI grid, a fixed grid, long caption paths, check rows) | fixed; 10/10 pass |
| – | Public build had no automated axe coverage | added (`e2e/public.spec.ts`) |

axe found no serious or critical violation before or after the fixes. BUG-13 was invisible to axe;
only the new text-resize test found it. That is why the automated rule set is not treated as
proof of conformance.

## 5. Not verified: manual screen-reader pass

An automated agent cannot run NVDA or VoiceOver. The following are **unverified** until a person
checks them:

1. NVDA + Firefox or Chrome (Windows):
   - landing → workspace;
   - the sidebar and breadcrumb are announced;
   - Target B's SYNTHETIC banner is read before the first metric;
   - "View data table" expands and the table is navigable with the table commands.
2. NVDA: the planner slider value text ("20% of offers") and the field's error hint are announced.
3. NVDA: a scoring result is announced once (polite live region); errors interrupt (`role="alert"`).
4. VoiceOver (macOS Safari, iOS Safari): drawer open and close, focus return, and rotor headings.
5. Windows High Contrast / forced colours: focus outlines and badges remain visible.

Record results in this file when done (follow-up F-01).

## 6. Signal Studio upgrade, re-checked (Loop 6, 2026-11-27)

All checks are automated e2e tests in Docker (Playwright 1.65.1, Chromium; SwiftShader WebGL where the 3D hero is needed). Spec files are named in each row.

| Check | Result | Spec |
|---|---|---|
| axe (WCAG 2.2 A/AA tags) on `/` and `/app/overview` at all ten widths: 320, 360, 375, 390, 430, 768, 1024, 1280, 1440 and 1920 px | no serious or critical violations | `a11y-input.spec.ts` |
| axe on every route at 1440 px (local and public builds), the landing at 390 px, and the hero in WebGL mode | no serious or critical violations | `a11y-responsive`, `public`, `scroll-story`, `hero-scene` |
| Keyboard walkthrough of `/` with the 3D hero live, and of `/app/overview`, forwards (Tab) and backwards (Shift+Tab) over the whole page | every stop looks different focused than at rest (compared stop by stop; a resting shadow does not count); no focus trap (coming back to any stop but the first fails); Shift+Tab visits the same stops in reverse; all five stop buttons, Pause and Reset are reachable | `a11y-input.spec.ts` |
| Definition (ⓘ) popover | opens with Enter, closes with Escape, focus returns to its button | `a11y-input`, `a11y-responsive` |
| Busy buttons ("Check again", "Score with …", header refresh) | `aria-busy`, cannot be pressed twice, keyboard focus restored when the request settles | `interaction-states`, unit tests |
| 200% text: browser default font size 32 px set through Chrome's own font-size setting, which is what text zoom changes (not a root font-size override) | all 10 routes: no page-level sideways scroll; no text spilling out of KPI tiles, buttons or links (documented scroll regions excepted) | `a11y-input.spec.ts` |
| Ten widths: no page-level horizontal overflow | all routes, all ten widths | `a11y-responsive.spec.ts` |
| Reduced motion | no WebGL context is ever requested, so no canvas; no smooth scrolling, section fades, page fades, sidebar width animation, value glow, arrow nudge or press translate | `hero-lifecycle`, `a11y-responsive`, `scroll-story`, `app`, `interaction-states` |
| WebGL context loss | static picture with its stop list, focus kept on the hero, a polite status message; the 3D view returns on the next visit | `hero-scene`, `hero-lifecycle` |
| Touch (emulated): tap on a stop | opens its chapter | `a11y-input.spec.ts` |
| Touch (emulated) on the 3D scene, through Chrome's own touch events (CDP `Input.dispatchTouchEvent`) | a vertical swipe that starts on the canvas scrolls the page; a sideways drag turns the camera (the stop buttons, placed from the camera every frame, move) and does not scroll the page; the canvas sets `touch-action: pan-y` and every ancestor is `auto` | `a11y-input.spec.ts` |

**NOT TESTED:**
- **Real touch devices.** Touch is emulated in a headless desktop Chromium. Phones, tablets and touch laptops are unverified. (The first version of this report said synthetic touch scrolling did not work in this browser. That holds only for `Input.synthesizeScrollGesture`; Chrome's touch events do scroll, and the swipe tests above use them.)
- **Screen readers.** No screen reader was run. The checks in section 5 still apply, now including:
  - the hero's stop announcements: a stop chosen with a button or Reset is announced, and passive scrolling past chapters is not;
  - the "View data table" / "Hide data table" swap.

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

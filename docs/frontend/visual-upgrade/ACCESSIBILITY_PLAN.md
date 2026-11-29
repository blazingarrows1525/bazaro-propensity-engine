# Accessibility plan — Signal Studio upgrade

What the upgrade had to meet, how each requirement is checked, and where the results are. Compiled at
the final audit (Loop 9, 2026-11-28). The standard is WCAG 2.2 A/AA, as the brief's §11 and §17.3 ask.
Results are recorded in `docs/frontend/audit/ACCESSIBILITY_AUDIT.md` §6 (Loop 6), in
`docs/frontend/audit/VISUAL_QA_AUDIT.md` (Loop 8) and in `POST_IMPLEMENTATION_AUDIT.md` (the final run).

All checks are automated tests in Docker: Playwright 1.65.1 on Chromium, with axe-core, and SwiftShader
WebGL where the 3D hero must run. They are part of every `scripts/docker/verify.sh` run. Spec files
are under `apps/web/e2e/`.

## Requirements and how each is checked

| Requirement (brief) | How it is checked | Spec |
|---|---|---|
| No serious or critical axe violation (§17.3) | axe with WCAG 2.2 A/AA tags on every route at 1440 in both builds; `/` and `/app/overview` at ten widths (320–1920); the hero in WebGL mode; the phone scroll story; after a full scroll with reveals | `a11y-responsive`, `a11y-input`, `public`, `hero-scene`, `scroll-story` |
| Keyboard path (§11, §17.3) | Tab and Shift+Tab over whole pages with the 3D hero live; each stop must look different when focused; no trap; the stops by arrows and Enter; the definition popover by Enter and Escape | `a11y-input`, `hero-scene`, `a11y-responsive` |
| Focus visible (2.4.7) and not obscured (2.4.11) | Every focus stop on every route shows an indicator. The capture probe walks focus on every page and flags a missing or covered ring. Shift+Tab back into the scene never leaves focus under the evidence band. Pause and Reset stay clear of the sticky header on short laptop screens. | `app.spec`; `visual/probe.ts`; `visual-qa` A-05, V-03 |
| Reduced motion (§11, §17.3) | No WebGL context is requested and no canvas is mounted; no smooth scroll, fades, glow, nudges or drawer animation; the picture does not pin | `hero-lifecycle`, `a11y-responsive`, `scroll-story`, `app`, `interaction-states`, `visual-qa` V-15 |
| Touch alternatives (§5.2, §17.3) | Emulated touch through Chrome's own touch events: a tap on a stop opens its chapter; a vertical swipe on the scene scrolls the page; a sideways drag turns the camera; a tap opens and closes a chart tooltip; no stuck hover after a tap | `a11y-input`; `visual-qa` V-04, N-01; `interaction-states` |
| Text resize to 200 % (1.4.4) and reflow (1.4.10) | All routes at 1280 px with 200 % text and at ten widths: no page-level sideways scroll; wide tables scroll inside a labelled region | `a11y-responsive`, `a11y-input`, `visual-qa` V-13 |
| Contrast (1.4.3, 1.4.11) | axe on the page. For text over the WebGL canvas, which axe cannot see, the probe measures every text against the pixels actually drawn behind it (`e2e/visual/contrast.ts`, checked by `contrast.spec.ts`) | axe specs; `visual/probe.ts` |
| Target size (2.5.8) | The probe flags any target under 24 × 24 CSS px that the spacing exception does not cover | `visual/probe.ts` |
| Names, roles and announcements (4.1.2, 4.1.3) | axe; accessible names on the stop buttons; a polite status for loading and fallbacks; stop announcements only when a stop is chosen, not on passive scrolling | `hero-scene`, `hero-visual.test.tsx`, `hero-ui.test.tsx` |
| WebGL failure (§17.4) | Without WebGL or after a context loss: a static picture with its stop list, focus kept on the hero | `no-webgl`, `hero-scene`, `hero-lifecycle` |

## Results at a glance

- **Loop 6:** all checks above pass (`ACCESSIBILITY_AUDIT.md` §6).
- **Loop 8 probe, 100 page captures, before and after its fixes:**
  - missing focus rings: 0;
  - targets under 24 px: 0;
  - obscured focus stops: 52 before, 6 after. The six are "under the edge of the screen" flags that the
    reviewer saw scroll into view.
  - Fixed in that loop: V-05 (dead chart Tab stops), V-04 and N-01 (touch tooltips), A-05 (focus under
    the band) and V-03 (controls under the header).
- **Final run:** see `POST_IMPLEMENTATION_AUDIT.md`.

## Not tested, and how to test it

- **Screen readers.** No screen reader was run. PENDING a human pass with NVDA (Windows/Chrome) and
  VoiceOver (iOS/Safari), covering:
  - the landing's stop buttons and announcements;
  - the chapter headings;
  - the definition popovers;
  - the data-table disclosures;
  - the scoring form and its result.
- **Real touch devices.** Touch is emulated in desktop Chromium. Phones, tablets and hybrid touch
  laptops (where `(hover: none)` is false, so chart tooltips follow hover) are NOT TESTED.
- **High-DPI displays.** NOT TESTED.

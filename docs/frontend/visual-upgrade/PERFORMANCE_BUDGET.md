# Performance budget — Signal Studio upgrade

The limits the upgrade had to stay within, what enforces each one, and the latest measured value with
its source. Compiled at the final audit (Loop 9, 2026-11-28). All numbers are lab numbers from Docker
or one local machine. None is a field Core Web Vital (brief §17.4).

## Budgets

| Budget | Limit | Enforced by | Latest measured | Source |
|---|---|---|---|---|
| 3D chunk, encoded | ≤ 262,000 B | `e2e/hero-scene.spec.ts` "the 3D chunk stays within budget" (every `verify.sh` run) | 248,794 B | That test's `3d-chunk-encoded-bytes` annotation (`--reporter=json`), run on images built from `754b1b1`; the same on `f0bed6a` |
| Route JavaScript at 390 px, read to the bottom | ≤ 110 % of the 2026-11-27 size per route | `e2e/budgets.spec.ts` (every run, both builds) | Local: −2.8 % to +1.0 % (e.g. `/` 392 KiB against 398). Public: −4.1 % to −1.3 %. | `reports/verification/20261128T051649Z/e2e.log` (official run on `f0bed6a`) |
| No 3D download on workspace routes | 0 scene chunks | `budgets.spec.ts`; `a11y-responsive.spec.ts` "the 3D chunk loads only on the landing page" | 0 | Same run |
| Draw calls per frame | ≤ 40 | Measured, not asserted by a test | 34 per frame, idle at the top (10,211 draws/s over 900 frames in 3 s); 0 while paused | Real-GPU pass, RTX 3060, 2026-11-27 (`screenshots/loop8/gpu/frames.json`) |
| WebGL contexts and memory over 5 landing ↔ workspace round trips | ≤ 1 canvas, no leaked context, heap growth < 10 MB | `e2e/hero-lifecycle.spec.ts` (every run) | Pass; +1.8 MB heap in Loop 6 | Same run; `docs/frontend/audit/PERFORMANCE_AUDIT.md` |
| LCP, lab, mobile | ≤ 2.5 s | Lighthouse 13.6.0 in Docker, 3 runs per page (`verify.sh --lighthouse`) | ≤ 0.91 s on every page | Official run on `f0bed6a`; table in `docs/frontend/audit/VISUAL_QA_AUDIT.md` |
| CLS, lab | ≤ 0.1 | Same | 0.000 on every page | Same |
| TBT, lab, mobile | 200 ms mark (kept in view, not a gate) | Same | 15–354 ms (median); above 200 ms on chart-heavy pages | Same; follow-up F-03 |

The final audit's official run on `754b1b1` matched these byte and layout figures exactly. Its TBT medians
were higher on a 27 % slower host, by Lighthouse's own CPU benchmark (`POST_IMPLEMENTATION_AUDIT.md`,
"Final official run").

## Where the 3D cost is held down

- **Loading:** the scene's code is downloaded only on the landing, after hydration, and only when the
  hero nears the viewport. It is never server-rendered (`next/dynamic`, `ssr: false`, an
  IntersectionObserver).
- **When the scene does not run:** reduced motion, small screens, Save-Data, missing WebGL and a context
  loss all get the static SVG picture, and no WebGL context is ever requested.
- **Rendering:** once shown, the canvas stays mounted and stops drawing while more than 200 px
  off-screen. Paused mode renders only on demand. The device pixel ratio is capped at 1.5 below 1024 px
  and at 2 above.
- **Compiling:** every material compiles in the background at mount (A-01). So the first visit to a stop
  compiles no new WebGL program, which `e2e/visual-qa.spec.ts` "A-01" checks.
- **Geometry:** procedural, with tube geometries joined into single draw calls
  (`observatory/parts.tsx`).

## Against the pre-upgrade baseline

Route JavaScript is compared against the 2026-11-26 audit in `docs/frontend/audit/PERFORMANCE_AUDIT.md`
("Route-level JavaScript"; Lighthouse first-load scripts, landing +3.9 %, workspace +0.3–0.5 % in
Loop 6). The test budget above is set against the 2026-11-27 sizes, after the Loop 6 measurement method
was corrected.

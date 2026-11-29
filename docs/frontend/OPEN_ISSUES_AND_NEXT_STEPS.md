# Open issues and next steps

Current as of the 2026-11-26 audit. This file is the single list of what remains. Anything not
listed is either fixed (`BUG_FIX_REGISTER.md`) or verified (`FINAL_VERIFICATION_MATRIX.md`).

## Needs the owner (decisions or account access)

| ID | Item | Why it is open | Suggested action |
|---|---|---|---|
| O-1 | **Publication permission** for dataset-derived results | dunnhumby's terms do not clearly cover publishing derived aggregates | Ask dunnhumby (and X5 for the uplift section) in writing; then set `BAZARO_DATA_PUBLICATION=full` for Vercel production (`PUBLICATION_PERMISSION_REVIEW.md`) |
| O-2 | **Vercel AI-training opt-out** | not readable through the API used in this audit | Check it in the Vercel team settings |
| O-3 | ~~Two tracked 50-row samples~~ **Resolved 2026-11-29**: removed from the repository, git-ignored, local only; keyed by real household IDs | never in any build, but Vercel clones the repo | Follow the staged plan in `audit/DATA_EXPOSURE_AUDIT.md`. A history rewrite needs explicit approval |
| O-4 | **D-23 premium definition** | product decision | Unchanged; the UI keeps the caveat |
| O-5 | **Push and open a pull request** for this branch | pushing is outward-facing and was not pre-authorised in this task | After review: push `audit/frontend-reverse-engineering`, open a PR. CI then runs on GitHub for the first time |
| O-6 | **Deploy** the fixes to Vercel | deployment needs approval | Merging the PR to `master` deploys production. BUG-05 changes the public `/api/health` and `/api/models` status from 200 to 503 |

## Engineering follow-ups

| ID | P | Item | Notes |
|---|---|---|---|
| F-01 | P1 | **Manual screen-reader pass** (NVDA on Windows, VoiceOver on macOS/iOS) | Not possible for an automated agent. Script: `audit/ACCESSIBILITY_AUDIT.md` §5 |
| F-02 | P1 | **First CI run on GitHub** | `.github/workflows/ci.yml` was simulated locally (web job green; python 234 passed / 14 skipped). The `public` job's Docker steps match the local commands but have not run on a GitHub runner |
| F-03 | P2 | Throttled-mobile **total blocking time** above 200 ms on chart-heavy pages | Lab proxy for INP; see `audit/PERFORMANCE_AUDIT.md`. Options: render static SVG for the small bar charts on the server, or lazy-import Recharts per chart |
| F-04 | P2 | **Pixel-level visual regression** (`toHaveScreenshot`) | 3 routes × 2 widths in Docker; mask only the build timestamp |
| F-06 | P2 | **ESLint upgrade** (9.39.5 prints an end-of-support notice) | Move to the major supported by `eslint-config-next` 16.x in its own PR |
| F-07 | P2 | **CSP without `'unsafe-inline'`** | Revisit when Next.js Subresource Integrity (experimental since 16.2) is stable; keeps pages static |
| F-08 | P2 | **Container image scanning** (Trivy or Docker Scout) | Not installed; not run |
| F-09 | P2 | **Per-user rate limiting** for public scoring | Public scoring is live since 2026-11-29 (D-29) with request caps (5 records, 64 KB, 10 reasons) but no per-user limit; Vercel Hobby usage limits bound the cost (runbook §3) |
| F-11 | P2 | ~~Public build downloads chart code on withheld pages~~ **Fixed 2026-11-29** (`de303f2`) | The full page bodies moved to `src/views/`, and the withheld build swaps them for a stub. The four pages dropped about 120–130 KB gzip each and now load what the overview does. Guarded by `e2e/public.spec.ts` "F-11" (`audit/PERFORMANCE_AUDIT.md`) |
| F-10 | P2 | Mobile check **on Vercel itself** | Covered by Playwright on the identical build; the in-browser resize on Vercel did not take effect on 2026-11-23 |

## Not planned (by decision)

- Hosting the FastAPI service publicly: not needed for the demo since live scoring runs in the web
  service (D-29); it still needs licence, auth, rate limiting and private artefact storage (runbook §3).
- Dark theme: not requested.
- More 3D scenes: the brief limits 3D to the landing hero.

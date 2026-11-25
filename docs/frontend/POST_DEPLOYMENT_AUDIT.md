# Post-deployment audit: public website on Vercel

Audited 2026-11-23, right after the first production deployment. Every item below was checked in
this session. Nothing is claimed from memory.

## What is live

| Item | Value |
|---|---|
| Production URL | https://bazaro-propensity-engine-web.vercel.app |
| Vercel project | `bazaro-propensity-engine-web` (personal Hobby scope) |
| Production deployment | `dpl_F6UMbiW5xstCcDMSNtjZD3ewNudY`, state READY, target production |
| Source | `master` at merge commit `8c5c742` ([PR #2](https://github.com/blazingarrows1525/bazaro-propensity-engine/pull/2)) |
| Build | `npm run build:public` on Node 26.x, 42 s. Scan: "OK — 788 data-derived and private markers checked, none found" |
| Mode | Dataset-derived results withheld; live scoring disabled; no API connected |
| Streamlit dashboard | Unchanged and still running locally (Docker `dashboard` healthy) |

## Release path as run

1. Git identity set to `blazingarrows1525`. The six feature commits were re-authored onto
   `origin/master` with an identical tree. Backup branch:
   `backup/nextjs-frontend-pre-author-20261123013336`.
2. Docker gate on the release commit. Every Docker test suite passed and every service was healthy:

   | Check | Result |
   |---|---|
   | `web-tests` | ESLint, `tsc`, Vitest 105 passed |
   | `web-e2e` | Playwright 57 passed |
   | `tests` | pytest 248 passed |
   | `web-public` build scan | OK |

   api, dashboard, web and web-public were all healthy.
3. The branch was pushed and PR #2 opened.
4. Vercel project created with no initial deployment, then configured: root `apps/web`, build
   command, `BAZARO_HTTPS=true`.
5. **Incident.** An API-triggered deployment from the feature branch came back with target
   `production`. It was cancelled during its build (`dpl_GQH4…`, CANCELED) and never served.
   Previews were then produced by the Git integration on push.
6. **Preview QA.** Deployment `dpl_ES1g…`, commit `83f565f`; protected by Vercel Authentication and
   accessed through a temporary share link:
   - 10 routes returned 200 and unknown routes 404.
   - Withheld notices were on every results page.
   - No headline value or private marker appeared in the HTML or in any of the 45 JS chunks.
   - Client-side navigation through 9 routes made **0 `/api/` requests** and **0 cross-origin
     requests**, with no console errors.
   - The header showed "Public demo · live scoring disabled".
7. The Vercel check passed on the final PR commit `51caf81`, and PR #2 was merged (merge commit).
   That produced the production deployment above.

## Production checks (unauthenticated)

| Check | Result |
|---|---|
| `/`, `/methodology`, 8 workspace routes | 200; `/app` → 307 to the overview; `/app/nope` → 404 |
| "Results withheld" notice | present on landing, methodology, overview, Target A, planner, Target B, explainability, data quality |
| SYNTHETIC label | present (Target B and the navigation) |
| Headline values (`64.3%`, `8.40×`, `146,326`, `408,404`) | absent from all HTML and all 45 JS chunks |
| Private markers (`api:8000`, `BAZARO_API_*`, `household_key`, `.joblib`) | absent |
| SHAP figure | not served (404); no real image in the build |
| `POST /api/score/target_a` | 503 `not_configured` |
| `/api/models`, `/api/health` | 200 with `ok:false, code:not_configured`; no backend contacted |
| HTTP → HTTPS | 308 redirect |
| Security headers | CSP (`connect-src 'self'`, `frame-ancestors 'none'`), HSTS 1 year, COOP same-origin, nosniff, `X-Frame-Options: DENY`, Referrer-Policy, Permissions-Policy |
| Indexing | `robots.txt` disallows all and `X-Robots-Tag: noindex, nofollow`, because `NEXT_PUBLIC_SITE_URL` is unset (by design) |
| Per-deployment URLs | 302 to Vercel login (Vercel Authentication, `all_except_custom_domains`). Only the production domain is public |

## Independent review

This is a second pass over the deployed state and the decisions. It was a self-review by the same
agent, not a separate reviewer.

**P0 (blocks release): none found.** No dataset-derived value, row-level data, model file, secret
or machine path is in the public output.

**P1 (owner action recommended soon)**
1. **AI-training opt-out not verified.** Hobby content may be used for model training unless the
   team opts out. The setting cannot be read through the API used here. The owner should check it
   in the Vercel team settings.
2. **Whole-repo clone.** Vercel clones the full private repository to build, including committed
   reports and the two 50-row samples keyed by real household IDs. The project has
   `sourceFilesOutsideRootDirectory: false`. Whether that keeps files out of the build step was not
   tested; it does not stop the clone itself. The owner should consider removing the samples from
   Git. Purging history rewrites `master`, so that is the owner's decision.

**P2 (minor)**
1. `/api/models` and `/api/health` answer 200 with `ok:false` while `/api/score` answers 503.
   This is consistent with the local build's degraded states, but the status codes differ.
   **Fixed on branch `audit/frontend-reverse-engineering`** (BUG-05: 502/503/504 for errors). Not
   yet deployed.
2. The temporary share link on preview `dpl_ES1g…` lets anyone with the link view that preview
   until 2026-11-23 22:14. It carries the same withheld content as production.
3. Mobile layout was not re-checked on Vercel itself: the browser resize did not take effect. It
   is covered by Playwright on the identical build at 8 widths (320–1440 px).
4. The project's Node setting (24.x) is ignored in favour of `engines` (Node 26.x). It works, but
   the setting could be changed to match.
5. Search indexing is off. Setting `NEXT_PUBLIC_SITE_URL` to the production URL would allow `/` and
   `/methodology` to be indexed, if the owner wants that.

## Rollback

Promote the previous production deployment in the Vercel dashboard (none exists yet: this is the
first), or revert the merge commit on `master`. To take the site down, pause the project in
Vercel.

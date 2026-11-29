# Post-deployment audit: public website on Vercel

Two production releases are recorded here, each audited right after it went live: the Signal
Studio release (2026-11-29, below) and the first deployment (2026-11-23, further down). Every item
was checked in the session that deployed it. Nothing is claimed from memory.

## Release 2: Signal Studio (2026-11-29)

### What is live

| Item | Value |
|---|---|
| Production URL | https://bazaro-propensity-engine-web.vercel.app |
| Production deployment | `dpl_AW9RdZBDK3TKh8SPENxZY5hzunhu`, state READY, target production, built from `0f9f636` after the history rewrite below. The first build of the same files, from the same merge before the rewrite, was `dpl_89d9kLS1Gw2WBCeNafEhaPz8yTzS` (region `iad1`); the checks below ran on it |
| Source | `master` at merge commit `0f9f636` ([PR #9](https://github.com/blazingarrows1525/bazaro-propensity-engine-archive/pull/9), in the private archive), the same tree as the PR head `5777719` |
| Build | `npm run build:public` on Node 26.x (Next.js 16.4.6, Turbopack), 36 s. Scan: "OK — 788 data-derived and private markers checked, none found" |
| Mode | Unchanged: dataset-derived results withheld; live scoring disabled; no API connected |
| Rollback target | `dpl_EVGWhRb851uvAfT9BxVdHBV3MGa3` (Release 1 line, `master` at `09473e3`), marked as a rollback candidate |

### History rewrite (2026-11-29, owner's decision)

GitHub listed Claude as a contributor because 126 commits carried a `Co-Authored-By: Claude …
<noreply@anthropic.com>` trailer. It also listed two unrelated accounts, because 25 early commits used
placeholder identities (`your-email@example.com`, `noreply@example.com`) that GitHub links to them.
At the owner's request every branch was rewritten with `git filter-branch`:
- the trailer was removed from every commit message;
- the 25 placeholder commits were re-authored to the owner;
- commit IDs cited inside commit messages were mapped to the new IDs.

Each of the 141 rewritten commits was checked against its original: same tree, mapped parents, same
author and committer dates. The 8 branches were then force-pushed. Every commit ID cited in the
repository's files (40 files, 163 lines) was mapped to its new ID in one follow-up commit, so the
citations in this audit and the other documents name commits that exist.

What changed and what did not:
- No file content changed.
- GitHub's web merge commits lost GitHub's signature.
- Vercel's record of earlier deployments still shows the old commit IDs.
- The force-push to `master` rebuilt production from the same files (`dpl_AW9Rd…`, above). All 10
  pages still return 200, the new hero is served and scoring returns 503.
- A bundle of the history before the rewrite is kept outside the repository.

From now on, commits and PR descriptions carry no Claude attribution (`.claude/settings.local.json`).

### Clean repository (2026-11-29, owner's decision)

GitHub kept listing Claude among the contributors after the rewrite, from a cache it rebuilds on its own
schedule. At the owner's request the project moved to a fresh repository with the same history:
- The old repository was renamed `bazaro-propensity-engine-archive`, then made private and archived.
  Nothing was deleted: PRs #1–#11, their reviews and the CI runs are kept there.
- A new public repository took the original name, `blazingarrows1525/bazaro-propensity-engine`, so the
  links in this repository keep working. It received the full cleaned `master` (148 commits, tip
  `dd65f2b`) with unchanged commit IDs, so every commit cited in these documents exists in it.
- Before the push, all 148 commits were checked: none mentions Claude, and every author is the owner.
  The new repository lists one contributor, the owner. The old repository's other branches were all
  merged into `master` and were not carried over; they remain in the archive.
- The Vercel project (`bazaro-propensity-engine-web`, same settings and production URL) was
  disconnected from the old repository and connected to the new one with `vercel git connect`. The
  last production deployment built from the old repository is `dpl_7bhLK5VUhH4Na7b5yrWCSLyrTTes`
  (PR #11, F-11). The first from the new repository is the merge of the PR that adds this section.
- CI needed no change: the workflows use no secrets or variables.

### Release path as run

1. The release check on the last code commit `624431f` (`bash scripts/docker/verify.sh --lighthouse`,
   clean tree) passed every step: 7 of 7 images, web-tests 242, pytest 257, e2e 197 passed / 3
   skipped, resilience 4/4, image audit 0 findings, Lighthouse 27/27 usable
   (`docs/frontend/visual-upgrade/POST_IMPLEMENTATION_AUDIT.md`, "Release run").
2. The Vercel preview of the PR head `5777719` (`dpl_4UAwj3Drk9z7LtCjFpNKUP24Jyyw`) was READY,
   returned 200, served the new phone hero and kept the withheld notices.
3. CI on `5777719`: images, public, python and web passed; Vercel passed. GitHub reported the PR
   as mergeable and clean.
4. The owner approved the merge. PR #9 was merged with a merge commit (2026-11-29 07:57 UTC), pinned
   to the head `5777719`. Vercel built production from `0f9f636`; the production domain served the
   new hero about a minute after the merge.

### Production checks (unauthenticated, 2026-11-29)

| Check | Result |
|---|---|
| `/`, `/methodology`, 8 workspace routes (overview, Target A, Target B, planner, scoring, explainability, data quality, system) | 200; `/app` → 307 to the overview; `/app/nope` → 404 |
| New release on the domain | the phone hero classes and "Explore the workspace" present in the served HTML |
| "Results withheld" notice | present on landing, methodology, overview, Target A, Target B, planner, explainability, data quality and system (scoring shows "live scoring disabled" instead, as in Release 1) |
| SYNTHETIC / REAL labels | SYNTHETIC on Target B, REAL on Target A |
| Headline values (`64.3%`, `8.40×`, `146,326`, `408,404`) | absent from the HTML of all 10 pages and all 23 JS chunks they load (1.45 MB) |
| Private markers (`api:8000`, `BAZARO_API_`, `household_key`, `.joblib`, local paths) | absent from the same files; source maps not served (403) |
| `POST /api/score/target_a` and `target_b` | 503 `not_configured` for a body that passes the input check; 400 `invalid_input` for one that does not |
| `/api/models`, `/api/health` | 503 `not_configured`, so the Release 1 P2 status-code item (BUG-05) is fixed on production; `/api/healthz` 200 |
| HTTP → HTTPS | 308 redirect |
| Security headers | CSP (`connect-src 'self'`, `frame-ancestors 'none'`, `base-uri 'self'`, `form-action 'self'`), HSTS 1 year, COOP same-origin, nosniff, `X-Frame-Options: DENY`, Referrer-Policy, Permissions-Policy |
| Indexing | `robots.txt` disallows all; `<meta name="robots" content="noindex, nofollow">` on the landing; `X-Robots-Tag: noindex, nofollow` on `/app/*` and `/api/*` |
| Phone first screen (V-07), Playwright against the production domain | the device-list sweep, the five named phones and the picture-order test: 7 of 7 passed. The main button ends 13 px above the fold on the iPhone 16e (390×651), 19 px on the iPhone 15, 23 px on the iPhone SE; tablet and desktop keep the 60 px headline |

The rest of `visual-qa.spec.ts` was also run against the domain by mistake (a loose title
filter): 35 passed and 12 failed. All 12 need what this build withholds by design: the result
charts on Target A and explainability, and the scoring form, which needs a connected model.
Those tests belong to the local Docker build with data, where they passed in the release run.

### Lighthouse on the production domain (2026-11-29 08:15–08:19 UTC)

Lighthouse 13.6.0 with the presets of `scripts/frontend/lighthouse.sh`, run from the `web-e2e`
image against the live URL, 3 runs per page, medians; 15 of 15 runs usable; host benchmark index
1,985. These runs include the real network to Vercel's edge (root document 30 ms), so they are a
live spot check, not a replacement for the lab runs on the containers.

| Page | Performance | Accessibility | FCP | LCP | TBT | CLS |
|---|---|---|---|---|---|---|
| Landing, desktop | 100 | 100 | 0.30 s | 0.30 s | 40 ms | 0 |
| Landing, mobile | 89 (89–90) | 100 | 1.01 s | 1.01 s | 436 ms | 0 |
| Overview, mobile | 93 (90–94) | 100 | 0.94 s | 0.94 s | 331 ms | 0 |
| Target A, mobile | 91 (90–92) | 100 | 0.93 s | 0.93 s | 376 ms | 0 |
| Campaign planner, mobile | 90 (90–91) | 100 | 0.93 s | 0.93 s | 405 ms | 0 |

LCP stays near a second and CLS at 0 on every page; the landing is within two points of the lab
release run (91 mobile, 100 desktop). Mobile TBT stays above 200 ms, as in the lab (follow-up
F-03).

## Release 1 (2026-11-23)

### What went live

| Item | Value |
|---|---|
| Production URL | https://bazaro-propensity-engine-web.vercel.app |
| Vercel project | `bazaro-propensity-engine-web` (personal Hobby scope) |
| Production deployment | `dpl_F6UMbiW5xstCcDMSNtjZD3ewNudY`, state READY, target production |
| Source | `master` at merge commit `113ff07` ([PR #2](https://github.com/blazingarrows1525/bazaro-propensity-engine-archive/pull/2), in the private archive) |
| Build | `npm run build:public` on Node 26.x, 42 s. Scan: "OK — 788 data-derived and private markers checked, none found" |
| Mode | Dataset-derived results withheld; live scoring disabled; no API connected |
| Streamlit dashboard | Unchanged and still running locally (Docker `dashboard` healthy) |

### Release path as run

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
6. **Preview QA.** Deployment `dpl_ES1g…`, commit `b081a29`; protected by Vercel Authentication and
   accessed through a temporary share link:
   - 10 routes returned 200 and unknown routes 404.
   - Withheld notices were on every results page.
   - No headline value or private marker appeared in the HTML or in any of the 45 JS chunks.
   - Client-side navigation through 9 routes made **0 `/api/` requests** and **0 cross-origin
     requests**, with no console errors.
   - The header showed "Public demo · live scoring disabled".
7. The Vercel check passed on the final PR commit `29028d7`, and PR #2 was merged (merge commit).
   That produced the production deployment above.

### Production checks (unauthenticated)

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

### Independent review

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

To undo Release 2, promote `dpl_EVGWhRb851uvAfT9BxVdHBV3MGa3` (the last Release 1 line deployment,
`master` at `09473e3`) in the Vercel dashboard, or revert merge commit `0f9f636` on `master` with
`git revert -m 1 0f9f636`, which deploys the previous code. To take the site down, pause the
project in Vercel. (When Release 1 shipped there was no earlier production deployment to promote.)

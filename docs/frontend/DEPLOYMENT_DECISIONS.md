# Deployment decisions: public website on Vercel

Terms reviewed 2026-11-23. Re-check them before changing plan, team or use.

## Owner decisions (from the release prompt)

| Decision | Value |
|---|---|
| Host | Vercel, personal **Hobby** plan, new project in the owner's personal scope |
| Use | Personal, non-commercial portfolio and training project |
| Public deployment | Authorised |
| Live scoring | On the production site since 2026-11-29 by the owner's decision: the web service runs a sealed copy of both models, key only in Vercel (`PUBLICATION_PERMISSION_REVIEW.md`). No FastAPI connection. Previews and the `web-public` image stay without it |
| Dataset-derived results | Published on the production site since 2026-11-29 by the owner's decision, without written permission on file (`PUBLICATION_PERMISSION_REVIEW.md`). Previews and the `web-public` image stay withheld |
| Streamlit dashboard | Kept until the web frontend is accepted |

## Vercel terms reviewed

| Source | URL | Finding |
|---|---|---|
| Terms of Service (last updated 19 Oct 2026) | https://vercel.com/legal/terms | Hobby is for "personal or non-commercial use". "Commercial" is not defined. Content on Hobby may be used to train AI/ML models and shared with third parties. The opt-out is "adjusting your Team account settings"; no menu path is documented. |
| Hobby plan docs (updated 2026-11-12) | https://vercel.com/docs/plans/hobby | Personal, non-commercial projects. Usage limits apply. |
| Root directory | https://vercel.com/docs/builds/configure-a-build | Files outside the root directory are available to the build by default. A project setting, "Include files outside the root directory in the Build Step", can turn that off. |

The owner states the use is personal and non-commercial. This review does not judge that beyond
recording it.

## Project configuration

| Setting | Value | Why |
|---|---|---|
| Project | new, linked to the private repo `blazingarrows1525/bazaro-propensity-engine` | No duplicate app or repo |
| Root directory | `apps/web` | The app's own `package.json` and lockfile |
| Framework | Next.js | |
| Build command | `npm run build:public` | `next build` plus the fail-closed output scan |
| Production branch | `master` | Production only after the PR is merged |
| `BAZARO_HTTPS` | `true` | Served over HTTPS, so HSTS and COOP are sent |
| `BAZARO_DATA_PUBLICATION` | `full` on Production only, since 2026-11-29; unset elsewhere | The owner's decision; the code default stays withheld |
| `NEXT_PUBLIC_BAZARO_DEPLOYMENT` | unset (public) | Fail-closed default: no API request is ever made |
| `BAZARO_API_ORIGIN`, `BAZARO_API_ACCESS_TOKEN` | **unset** | No backend is connected |
| Any other `NEXT_PUBLIC_*` | none | Nothing secret in the browser |

## Project as created (2026-11-23, read back from the Vercel API)

- Project `bazaro-propensity-engine-web` in the owner's personal Hobby scope. It is linked to the
  GitHub repo, with production branch `master` and root directory `apps/web`.
- Build command `npm run build:public`, framework Next.js. The project setting says Node 24.x, but
  Vercel follows the app's `engines` field (`>=24 <27`) and builds with Node 26.x, the same major
  version as the Docker image (build log warning).
- `sourceFilesOutsideRootDirectory: false` was set when the project was created.
- Environment variables: only `BAZARO_HTTPS=true` (production and preview).
- Vercel Authentication was on as created: `ssoProtection.deploymentType = all_except_custom_domains`.
- The project was created with no initial deployment. A deployment triggered through the API from
  the feature branch was assigned target `production`. It was cancelled during its build, before
  it served anything, so that production comes only from `master` after the PR is merged. Previews
  come from the Git integration on push.

## Residual risks and recommendations for the owner

1. **Model-training opt-out.** Under the terms, content on Hobby may be used for AI/ML training.
   The site shell contains no dataset-derived values, but the repository, including source and
   docs, is cloned into Vercel's build environment. Recommendation: opt out in the Vercel team
   settings.
2. **Repository clone.** The Git integration clones the whole private repository to build it. That
   includes committed reports and two 50-row samples keyed by real household IDs, even though none
   of it reaches the deployed output (the scan checks this). Recommendations:
   - turn off "Include files outside the root directory in the Build Step";
   - consider removing the samples from Git. Purging them from history would rewrite the shared
     `master` branch, so that is the owner's decision.
3. **Preview deployments** are built in the same withheld mode, so they carry the same content as
   production. Whether they need a Vercel login depends on the project's Deployment Protection
   setting. The audit records the setting that is actually in effect.

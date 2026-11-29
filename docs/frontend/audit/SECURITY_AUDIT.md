# Security audit: frontend and BFF (Phase 7)

A risk-based review against OWASP Top 10:2025, with OWASP ASVS 5.0.0 used as a checklist. This is
**not** a certification or a penetration test. Reviewed 2026-11-26 on the audit branch. Every
"verified" item was checked with a command, a test or an HTTP request in this session.

## Summary

| Area | Result |
|---|---|
| P0 (exploitable vulnerability or data leak) | **none found** |
| Fixed in this audit | BUG-05 (status-code consistency), BUG-06 (request body read was not bounded when `Content-Length` was absent) |
| Accepted with rationale | CSP `'unsafe-inline'` (ADR-08); no rate limiting on the local-only scoring BFF |
| Owner actions | Vercel AI-training opt-out; decide on the two tracked 50-row samples (see `DATA_EXPOSURE_AUDIT.md`) |

## OWASP Top 10:2025 mapping

| Category | Relevance here | Controls in place | Status |
|---|---|---|---|
| A01 Broken Access Control (incl. SSRF) | The BFF forwards to an upstream API | Upstream origin comes from a server-only env var, never from the request. Target is an exact allowlist (`z.enum`). Paths are fixed (`/health`, `/models`, `/score/{target}`). Path tricks return 404 (unit tests) | verified |
| A02 Security Misconfiguration | Headers, indexing, source maps | CSP, nosniff, `X-Frame-Options: DENY`, `frame-ancestors 'none'`, Referrer-Policy, Permissions-Policy. HSTS and COOP on HTTPS builds. `poweredByHeader: false`. `X-Robots-Tag: noindex` on `/app` and `/api`. No browser source maps in production (Next default) | verified on local and production |
| A03 Software Supply Chain Failures | npm dependencies | lockfile + `npm ci`; exact versions in `package.json`; `npm audit` 0 vulnerabilities (670 packages); new CI runs `npm audit --omit=dev --audit-level=high` | verified (see `DEPENDENCY_AUDIT.md`) |
| A04 Cryptographic Failures | no secrets or crypto in the frontend | no cookies, no auth, no tokens; HTTPS on Vercel with HSTS | n/a / verified |
| A05 Injection | user input in the scoring form | Zod validation of every request (feature names `^[a-z][a-z0-9_]*$`, ≤ 64 chars; values finite numbers, strings ≤ 64, booleans or null). React escapes output. **No `dangerouslySetInnerHTML`, `eval` or `new Function`** in `src` | verified |
| A06 Insecure Design | public deployment | fail-closed public build: data withheld and scoring disabled by default, with a build-failing output scan | verified |
| A07 Authentication Failures | no authentication exists | public live scoring is deliberately **not** offered (runbook §3) | n/a |
| A08 Software or Data Integrity Failures | model bundles | API loads a bundle only if its SHA-256 matches `MANIFEST.json`; otherwise the version is withheld | verified (resilience test) |
| A09 Security Logging and Alerting Failures | local prototype | upstream errors are not logged to the browser; Docker logs hold server detail | accepted for a prototype |
| A10 Mishandling of Exceptional Conditions | error paths | every upstream failure maps to a fixed public message; paths are stripped by `sanitise()`; **BUG-05** made the HTTP status consistent across routes; `error.tsx` shows no stack trace | fixed and verified |

## BFF and API checks (brief §10.3)

| Requirement | Evidence |
|---|---|
| `BAZARO_API_ORIGIN` server-only, http(s) only, path dropped | `apiOrigin()` unit test; e2e greps every JS response for `api:8000` and `BAZARO_API_ORIGIN` |
| Exact target allowlist | `route.test.ts`: `target_c`, `..%2Fhealth`, `target_a/../../x` → 404 |
| Size bounded before parsing | 64 KB `Content-Length` check, then **bounded streaming read** (BUG-06): a 1 MB chunked upload is refused after reading at most 64 KB + one chunk (`bff-status.test.ts`) |
| Record count and `top_k` | BFF ≤ 5 records, `top_k` ≤ 10; FastAPI allows ≤ 1000 and ≤ 20, so the BFF is the stricter gate |
| Schema validation in and out | `ScoreRequest` in; `UpstreamHealth`, `UpstreamModels`, `UpstreamScore` out; a wrong target is rejected |
| Error text sanitised | `sanitise()` strips Windows and POSIX paths and truncates to 200 chars (unit tests) |
| Timeouts | health/models 3 s, score 10 s (`AbortSignal.timeout`) |
| No caching | `Cache-Control: no-store` on every BFF response (unit + e2e) |
| Health/model cache TTL | 15 s / 60 s server cache; `?fresh=1` bypasses it ("Check again") |
| Public build cannot enable scoring by an env var | Public mode is chosen at **build** time (`NEXT_PUBLIC_BAZARO_DEPLOYMENT` must be exactly `local`), and the public build has no `BAZARO_API_ORIGIN`. Setting the origin at runtime would still show "scoring disabled" in the UI, and Vercel has no route to the private API |
| No cross-origin calls from the browser | CSP `connect-src 'self'`; probe R6 found no external requests on any route in either build |
| Health semantics | `/api/health` → 200 only when the API answered (body `state: healthy | degraded`); the UI says "degraded (at least one model not loaded)", never "healthy", in that case. 502/503/504 otherwise (BUG-05) |

## Content Security Policy

```
default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline';
img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; worker-src 'self' blob:;
object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'
```

`'unsafe-eval'` is added only when `NODE_ENV` is not `production`; the e2e test asserts that it is
absent. `'unsafe-inline'` for scripts remains (ADR-08):

- Next.js inlines its bootstrap, and nonces would force every page to render on each request.
- The experimental Subresource Integrity mode (Next.js 16.2+) could keep pages static with
  hashes. It is experimental, so it is not adopted now.

**Residual risk is low.** There is no user-generated HTML, no `dangerouslySetInnerHTML` and no
third-party script, and every origin other than `'self'` is blocked. Re-evaluate when SRI is stable
(follow-up F-07).

## Other checks

| Check | Result |
|---|---|
| `NEXT_PUBLIC_*` values | only `NEXT_PUBLIC_BAZARO_DEPLOYMENT` and `NEXT_PUBLIC_SITE_URL`; neither is secret |
| Secrets in the repository | `git ls-files` contains no `.env`, key or token file; `.env.example` holds no values |
| Open redirects | the only redirect is the fixed `/app` → `/app/overview`; no redirect reads user input |
| External links | none in the app; no `target=_blank` without `rel` |
| CSRF | the only state-changing route (`POST /api/score`) changes no state and needs no credentials (no cookies exist). Cross-site form posts are blocked by the JSON content type and `form-action 'self'` |
| Rate limiting | none on the BFF. Accepted because scoring exists only in the local Docker build; required before any public scoring (runbook §3) |
| Production probes (2026-11-26) | `/.env`, `/.git/config`, `/package.json`, `/next.config.ts`, export JSON, samples, manifest, SHAP figure → all 404 |
| Clickjacking | `X-Frame-Options: DENY` and `frame-ancestors 'none'` |

## Docker images (Loop 7, 2026-11-27)

`scripts/docker/audit_images.sh` reads each image's final filesystem (as root, with no network), its config and its build history. It runs in `scripts/docker/verify.sh` and in CI.

**Scope:** it skips OS and package folders: `/usr`, `/etc`, `/var`, `/lib*`, `/bin`, `/sbin`, `/boot`, `/ms-playwright`, `/root/.npm`, `/root/.cache`, and every `node_modules`, `site-packages`, `dist-packages` and `__pycache__`. Data copied there on purpose would go unseen. A tool the scan needs that the image lacks counts as a finding, so a missing tool is never mistaken for a clean image.

| Rule | What it looks for |
|---|---|
| Model files | `*.joblib`, `*.pkl`, `*.pickle`, `*.onnx`; anything but `.gitkeep` in `artifacts/models/` |
| Raw data | `*.parquet`; the dunnhumby tables as data files |
| Household rows | in any file, of any name or size, the first line of the first 4 KiB (minus a byte-order mark) is either a delimited header naming a row key or a JSON record holding one. The row keys are dunnhumby `household_key`, X5 `client_id`, and UCI `CustomerID` / `customer_id` |
| Archives and databases | `*.zip`, `*.gz`, `*.tar*`, `*.bz2`, `*.xz`, `*.7z`, `*.xlsx`, `*.xls`, `*.db`, `*.sqlite*`, `*.feather`, `*.h5`, `*.hdf5`, `*.npz`, because a first-line check cannot read their rows |
| Secrets | `.env*` (except `.env.example`), keys, `kaggle.json`, `id_rsa*`, `.git-credentials`, an `.npmrc` with `_authToken`; secret-looking environment variables, labels and history lines |
| Git history | a `.git` directory |
| What a browser receives (both web images) | `api:8000`, `BAZARO_API_*`, `.joblib`, `.parquet`, `household_key` or a host path in static chunks, public files, prerendered HTML and RSC payloads; any source map |

**Result:** 0 findings in all seven images (`bazaro-api`, `bazaro-dashboard`, `bazaro-pipeline`, `bazaro-web`, `bazaro-web-public`, `bazaro-web-test`, `bazaro-web-e2e`), all built from commit `eac1f68`. The self-test matched both canaries exactly. This comes from the official `verify.sh` run of 2026-11-27, 04:06 UTC, after the Loop 7 review fixes.

**Before Loop 7**, `bazaro-dashboard:1.0` carried both household-keyed samples; that is fixed (see `DATA_EXPOSURE_AUDIT.md`, R-01).

**Checking the audit itself:** `scripts/docker/audit_selftest.sh` builds two throwaway canary images and expects exactly their planted findings, no more and no fewer. It runs in `verify.sh` and in CI.
- One canary holds 25 planted violations, one per rule, including files built to slip past a naive scan: a 70 MiB file, a byte-order mark, JSON lines, X5 and UCI row keys, and compressed files.
- The other holds a household CSV but has no `head`, so the scan cannot read it. That must be reported, not passed.

Before the Loop 7 review fixes, the first canary showed nine of these slipping through, and the second passed in silence.

**Provenance:** every image records the commit it was built from (`org.opencontainers.image.revision`). `verify.sh` refuses images built from another commit.

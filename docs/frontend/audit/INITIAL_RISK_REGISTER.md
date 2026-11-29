# Initial risk and issue register (Phases 0–2)

Recorded 2026-11-26 against the baseline images built from `9397d71`. Each row is classified once.
Only rows marked **Confirmed** have a reproduction. Everything else is a risk, a design concern or
an enhancement, and is not called a bug.

Priority scale (from the audit brief): **P0** data leak, security hole, wrong REAL/SYNTHETIC
provenance, broken API contract, severe accessibility blocker, crash. **P1** core control defect,
major responsive issue, missing fallback, misleading display. **P2** minor polish and
maintainability.

## Confirmed defects

| ID | Class | P | Finding | Reproduction (baseline) |
|---|---|---|---|---|
| BUG-01 | Confirmed bug | P1 | Campaign planner: the number field cannot be cleared. Every empty or partial value is forced to 1 immediately, so deleting "10" and typing "25" gives **100** | Playwright probe R1: `Backspace ×2`, type `25` → field shows `100` |
| BUG-02 | Performance issue | P2 | Health is polled once per widget. The System page runs two timers (header + panel) and fires two `/api/health` requests on load. An older timer result can also overwrite a fresh "Check again" result | probe R2: 2 requests in the first 1.5 s (expected 1) |
| BUG-03 | Confirmed bug | P1 | Scoring: a score that arrives after the user switched model (or pressed Reset) is still shown under the newly selected model's form | probe R3: Target A request delayed 2.5 s, switch to Target B → a "Score result" region appears |
| BUG-04 | Confirmed bug (resilience) | P2 | With the browser offline, the header and panels say "API unreachable", blaming the API for a client-side network loss | probe R4: `context.setOffline(true)`, refresh → no "offline" status |
| BUG-05 | API contract inconsistency | P2 | `/api/health` and `/api/models` answer **HTTP 200** with `{ok:false}` for `not_configured`, `unreachable` and `waking`, while `/api/score` uses 503/502/504 for the same conditions | probe R5: public build → both return 200 |
| BUG-06 | Security hardening | P2 | `/api/score` reads the whole request body before applying the 64 KB cap when no `Content-Length` is sent (chunked upload). The cap is enforced, but only after buffering | code review of `route.ts`; reproduced in a unit test that counts bytes read from a streamed body |
| BUG-07 | Performance issue | P2 | `webglAvailable()` creates a WebGL context to test support and never releases it. Browsers cap live contexts (about 16), and an unreleased probe context counts against that cap | code review of `hero-visual.tsx`; unit test with a mocked canvas |

## Maintainability and documentation gaps

| ID | Class | P | Finding |
|---|---|---|---|
| BUG-08 | Maintainability risk | P1 | No CI: `.github/workflows/` is empty, so lint, types, unit tests, the export privacy tests and the public-build scan run only when someone runs Docker by hand |
| BUG-09 | Maintainability risk | P2 | `apps/web/.env.example` documents only `BAZARO_API_ORIGIN`, not the publication, deployment, HTTPS and site-URL switches |
| BUG-10 | Maintainability risk | P2 | `Dockerfile.web` build-stage `ENV` lost its line continuations and became one long line. It is valid, but hard to read |
| BUG-11 | Visual/design-doc drift | P2 | `DESIGN_SYSTEM.md` does not list `WithheldNotice` / `WithheldPage` or the two diagrams |

## Risks needing owner action or further proof (not code defects)

| ID | Class | Risk | Status |
|---|---|---|---|
| R-01 | Data exposure (owner) | Two 50-row CSV samples keyed by real household IDs are tracked in the private repository, and Vercel clones the repository to build | Not in any build output (scanner and Docker build context). Removal from history would rewrite `master`, so that is the owner's decision. Safe plan in `DATA_EXPOSURE_AUDIT.md` |
| R-02 | Hosting (owner) | Vercel Hobby AI-training opt-out cannot be read through the API | Owner must check it in the Vercel dashboard |
| R-03 | Hosting | Preview share link created on 2026-11-23 | **Verified expired** on 2026-11-26: the link now redirects (302) to the Vercel login |
| R-04 | Security design | CSP allows `'unsafe-inline'` scripts and styles (ADR-08) | Kept. Nonces force per-request rendering; Next.js SRI hashes are experimental. Recorded in `SECURITY_AUDIT.md` |
| R-05 | Performance | Throttled-mobile TBT was 370–620 ms in the 2026-11-23 lab run (Recharts and Radix hydration) | Re-measured in `PERFORMANCE_AUDIT.md` |
| R-06 | Supply chain | ESLint 9.39.5 prints an end-of-support deprecation notice on install | `npm audit`: 0 vulnerabilities in 670 packages. The upgrade is tracked, not forced |
| R-07 | Accessibility | No manual screen-reader pass (NVDA / VoiceOver) has been done | Cannot be done by an automated agent. Listed as unverified in `ACCESSIBILITY_AUDIT.md` |
| R-08 | Product (owner) | D-23, the premium definition, is still open | The UI keeps the caveat; this audit does not change it |

## Checked and found sound (no action)

| Check | Evidence |
|---|---|
| Console errors, hydration warnings, external requests on all 10 routes, both builds | probe R6: none |
| Horizontal overflow at 360 and 1920 px (the existing suite covers 320, 375, 390, 430, 768, 1024, 1280, 1440) | probe R7: none |
| Deep links, query strings, back/forward, `/app/` redirect | probe R8: pass |
| Landing anchors `#objectives` / `#evidence` exist once; no duplicate ids on the public landing | probe R9: pass |
| Visible focus indicator on the first 40 tab stops of the overview | probe R10: pass |
| axe WCAG 2.2 A/AA on all 10 public-build routes | probe R11: 10/10 no serious or critical |
| `npm audit` | 0 vulnerabilities (prod 154, dev 478 packages) |
| BFF limits within FastAPI's (5 ≤ 1000 records, `top_k` 10 ≤ 20) | `src/bazaro/api/app.py` lines 35–42 |
| No `dangerouslySetInnerHTML`, `eval`, `new Function` | grep over `apps/web/src` |

## Found after this register

The later audit passes found two more defects. Both are fixed and recorded in `../BUG_FIX_REGISTER.md`:

- **BUG-12**: stale cached model metadata after a failure. It was spotted while planning the API-down fault scenario.
- **BUG-13**: reflow with text at 200 %. The new text-resize test found it during the final verification.

# Resilience and failure-injection report (Phase 8)

Run 2026-11-26 on the final images against the real Docker stack (`api`, `web`, `web-public`). The
checks combine three layers:

1. **Real containers**, for the API being stopped, a missing model, a checksum mismatch and a slow
   start. Each scenario is set up from the host, then `e2e/resilience.spec.ts` runs with a
   matching `SCENARIO` value.
2. **Browser**, for offline, no WebGL, reduced motion, resizing, rapid clicks and navigation during
   a request (Playwright in Docker).
3. **Unit-level upstream injection** (Vitest with an injected `fetch`), for HTTP 500/502/503/504,
   malformed JSON, a wrong target, timeouts and path leaks.

## Results

| # | Failure | How injected | Expected safe behaviour | Observed | Result |
|---|---|---|---|---|---|
| 1 | API stopped | `docker compose stop api` | analytics work; status not healthy; scoring shows no score | `/api/health` → **504 `waking`**: Docker DNS for the stopped service hangs until the 3 s timeout. Overview, Target A and the planner load (200). System shows "API not answering"; scoring shows "Model metadata is not available" + **Try again**; `/api/score` → 504; no probability anywhere | pass |
| 2 | API starts slowly | `docker compose up --force-recreate api`, polled every second | bounded wait, honest state, recovers by itself | t+1 s: 502 `unreachable`; t+2 s onwards: 200 healthy. No spinner beyond the 3 s timeout | pass |
| 3 | API 500 / 502 / 503 / 504 | unit injection | generic message, mapped status | 500 → 502 `upstream_error`; 502 → 502; 503 → 503 `model_unavailable`; 504 → 502. No traceback, path or HTML in the body | pass |
| 4 | Malformed JSON | unit injection | schema rejection | 502 `upstream_error` | pass |
| 5 | Valid shape, wrong target | unit injection | refused | 502 "The API answered for a different target" | pass |
| 6 | Health OK but a model unavailable | `BAZARO_MODEL_DIR` → empty folder | "degraded", never "healthy"; no score | health 200 `state: degraded`, both models "model file not found". System shows "degraded (at least one model not loaded)"; scoring shows "… is not loaded in the API" and no Score button; `/api/score` → 503; no internal path shown | pass |
| 7 | Model manifest missing | API test `test_without_manifest_the_version_is_unverified_not_guessed` (`tests/api/test_manifest.py`) | no version claimed | version `null`, status `unverified`, which the UI shows as "version not confirmed"; part of the Python suite (248 passed) | pass |
| 8 | Checksum mismatch | a `MANIFEST.json` with all-zero SHA-256 mounted over the real one | model refused; no verified version | both models: "artifact checksum does not match the model manifest", not unpickled; System shows "degraded"; nothing says "verified"; `/api/score` → 503 | pass |
| 9 | Static export missing or invalid | Zod validation in `lib/data` at build | build fails; never zeros | `next build` throws "does not match its schema" (`export.test.ts`, CI full build) | pass |
| 10 | Public export contains a forbidden marker | scanner negative test | public build fails | scanning a full-data build as public: 774 hits, exit 1 | pass |
| 11 | Browser offline | `context.setOffline(true)` | offline state, no false API state | header: "Browser offline · API status unknown"; recovers to healthy on reconnect (BUG-04) | pass |
| 12 | WebGL disabled | `--disable-webgl --disable-3d-apis` | SVG fallback, no errors | `data-hero-reason="no-webgl"`, no canvas, no page errors | pass |
| 13 | Reduced motion | `reducedMotion: "reduce"` | fallback, no canvas | `data-hero-reason="reduced-motion"`, no canvas | pass |
| 14 | Viewport resized during loading | 1440 → 390 px after load | switch to the fallback | `small-screen` fallback, canvas removed, no errors | pass |
| 15 | Malformed or oversized scoring input | `{not json`, a 70 KB body, a 1 MB chunked body | 400 / 413; safe text | 400, 413, 413 after reading ≤ 64 KB + one chunk (BUG-06); no paths in the body | pass |
| 16 | Rapid refresh and retry | 5 fast clicks on Score, 5 on Refresh | one consistent result; controls re-enabled | one result region; buttons enabled; no errors | pass |
| 17 | Client navigation during a pending request | score request held 2 s, navigate to Overview | no error, no late update | no page error (the request is aborted on unmount) | pass |
| 18 | Late response after switching model | score request held 2 s, switch to Target B | no stale result | aborted; no result region (BUG-03) | pass |
| 19 | Stale cached metadata after a failure | unit: success, then a failed fresh check | no stale "available" | next request asks again → `unreachable` (BUG-12) | pass |

Acceptance (brief §12):

- no uncaught exception in user paths;
- no endless loading: timeouts are 3 s and 10 s;
- no false "healthy";
- no fake result;
- no raw internal exception in the browser;
- analytics keep working when the API fails;
- every error state says what to do next (Try again, Check again, `docker compose ps` / `logs`).

**All met.**

## Notes

- **504 vs 502 when the API container is stopped.** Inside the Compose network, the name `api`
  stops resolving. The lookup can hang until the BFF's 3 s timeout, so the state is reported as
  "not answering · may be starting" rather than "unreachable". Both are honest; the web server
  cannot tell a stopped container from a slow one.
- **Model-file error text.** "model file not found" and "artifact checksum does not match the
  model manifest" are shown on System health. They contain no path; `sanitise()` would strip one.

## How to re-run

```bash
bash scripts/docker/resilience.sh   # all four scenarios in order, then restores the normal API
```

The runner needs the stack up (`docker compose up -d --wait api web`) and the model bundles named in `artifacts/models/MANIFEST.json`; it stops with a clear message if they are missing.
- Each scenario is checked by the Playwright suite baked into the `web-e2e` image (`SCENARIO=<name>`, `--retries=0`). A scenario counts as passed only if at least one of its tests ran and none failed.
- Logs go to `reports/qa/logs/resilience-<UTC time>/` (gitignored).
- The normal API is put back at the end, also after a failure or an interrupt.

The overrides are committed in `docker/resilience/` (Loop 7; before that the re-run named override files that were never in the repository):

| Scenario | How the API is changed |
|---|---|
| `healthy` | the normal stack |
| `api-down` | `docker compose stop api` |
| `model-missing` | `docker/resilience/model-missing.yml` sets `BAZARO_MODEL_DIR=/app/no-models-here` |
| `checksum-mismatch` | `docker/resilience/checksum-mismatch.yml` binds a copy of the manifest with every `sha256` zeroed over the real one. The runner writes that copy to `artifacts/resilience/` (gitignored), so no model metadata is duplicated in git. |

One scenario by hand, for example (for `checksum-mismatch`, run the runner once first so the mismatch file exists: on Docker Desktop a missing bind source becomes an empty folder):

```bash
docker compose -f docker-compose.yml -f docker/resilience/model-missing.yml up -d --wait --force-recreate api
docker compose --profile tools run --rm --no-deps -e SCENARIO=model-missing web-e2e npx playwright test e2e/resilience.spec.ts --retries=0
docker compose up -d --wait --force-recreate api   # restore
```

After switching by hand, call `/api/health?fresh=1` once (or wait 15 s), because the BFF caches
health for 15 seconds by design.

**Last run (2026-11-27, Loop 7):** healthy 4 passed, api-down 1, model-missing 1, checksum-mismatch 1, and the API restored to its normal configuration. A run stopped with SIGTERM while switching to model-missing also restored it (exit 130).

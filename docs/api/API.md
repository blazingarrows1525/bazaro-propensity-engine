# Bazaro scoring API

A FastAPI service that scores households for both targets and explains every score. It always
runs in Docker, including on a laptop (decision D-17).

| Target | Question | Provenance |
|---|---|---|
| `target_a` | P(household buys a private-label product in the target category within 30 days of coupon exposure) | **real** dunnhumby data |
| `target_b` | P(eligible non-member joins Bazaro Plus within 90 days) | **SYNTHETIC** labels on real households |

Every response states its provenance. Target B responses also carry a disclaimer that the scores
are not predictions of real membership signups.

## Run it

Prerequisites: Docker Desktop running, and the model bundles in `artifacts/models/`. They are
gitignored because they derive from licensed data. Rebuild them with `scripts/train_gbm.py` and
`scripts/train_target_b.py`.

```bash
docker compose up --build -d
```

Interactive docs are then at http://localhost:8000/docs. The same command also starts the dashboard at http://localhost:8501 (see `docs/dashboard/DASHBOARD.md`). If port 8000 is taken, choose another host port:

```bash
BAZARO_PORT=8010 docker compose up --build -d
```

Check a running container against the models scored locally:

```bash
python -I scripts/smoke_test_api.py --url http://localhost:8010
```

Stop it:

```bash
docker compose down
```

The image holds code and the committed evaluation JSON only. The model folder is mounted
read-only, and the service runs as a non-root user with a container health check. Package
versions in `requirements-api.txt` are pinned to the versions that trained the bundles, because
the bundles are pickled LightGBM and scikit-learn objects.

## Endpoints

### `GET /health`
```json
{"status": "ok",
 "models": {"target_a": {"loaded": true, "version": "2.0", "version_status": "verified", "provenance": "real", "error": null},
            "target_b": {"loaded": true, "version": "2.0", "version_status": "verified", "provenance": "SYNTHETIC", "error": null}}}
```
`status` is `degraded` when a model is not loaded. That model's endpoint then returns 503, and
the other model keeps working. HTTP 200 alone does not mean every model is loaded: read `status`
and each model's `loaded`. `error` is a short public-safe reason (`model file not found`,
`artifact checksum does not match the model manifest`, `library version mismatch ...`); it never
contains a file path.

### Model versions and the artifact manifest
Versions come from `artifacts/models/MANIFEST.json`, not from code. The training scripts write it
when they save a bundle (`scripts/write_model_manifest.py` writes it for existing bundles). Each
entry records the model version, the bundle's SHA256 and size, and the LightGBM and scikit-learn
versions it was pickled with. At start-up the API checks every bundle **before** unpickling it:

| Manifest entry | Result |
|---|---|
| matches checksum and library versions | loaded, `version_status: "verified"`, version shown |
| missing (no manifest, or no entry) | loaded, `version: null`, `version_status: "unverified"` |
| checksum or library mismatch | not loaded; health `degraded`, scoring 503 |

The manifest contains hashes and versions only, so it is committed; the bundles stay gitignored.

### `GET /models`
For each loaded target, this returns the version, `version_status`, the first 12 characters of
the bundle's SHA256, question, provenance, disclaimer, model card path, the ordered feature list,
the allowed values of each categorical feature, and the test-fold metrics from the committed
reports. A model that did not load is absent here; `GET /health` still lists it.

All three endpoints have typed Pydantic response models (`HealthResponse`, `ModelMetadata`,
`ScoreResponse`), so `/openapi.json` describes the exact shapes the frontend relies on.

### `POST /score/{target}`
Request body:

| Field | Type | Rules |
|---|---|---|
| `records` | list of `{feature: value}` objects | 1 to 1,000 records; feature names from `GET /models` |
| `top_k` | integer | 0 to 20 reasons per record, default 5 |

Response for each record, in input order:

| Field | Meaning |
|---|---|
| `probability` | calibrated probability (isotonic) |
| `raw_log_odds` | uncalibrated model score |
| `base_log_odds` | the model's average score; `base_log_odds` plus all contributions equals `raw_log_odds` |
| `reasons` | the `top_k` features with the largest TreeSHAP contribution: feature, value, `contribution_log_odds`, `raises` or `lowers` |
| `missing_features` | features not sent or sent as `null`; they are scored as missing, which the model handles natively |
| `warnings` | for example, a categorical value never seen in training, scored as unknown |

Errors:

| Code | When |
|---|---|
| 404 | unknown target |
| 422 | empty `records`, more than 1,000 records, an unknown feature name (the error names it), text in a numeric feature, or `top_k` outside 0 to 20 |
| 503 | that target's model file is not loaded |

Example:
```bash
curl -s -X POST localhost:8000/score/target_b -H "Content-Type: application/json" \
  -d '{"records":[{"cust_n_baskets_90":30,"cust_coupon_line_share_365":0.2}],"top_k":3}'
```

## Through the web app (BFF)

The Next.js web app (`apps/web`) never lets the browser call this API. Its server-side route
handlers proxy fixed paths only, with the API origin in the server-only `BAZARO_API_ORIGIN`
(`http://api:8000` in Docker; unset in the analytics-only build):

| Web route | Upstream | Limits |
|---|---|---|
| `GET /api/health[?fresh=1]` | `GET /health` | 3 s timeout, 15 s cache; maps to healthy / degraded / unreachable / waking / not configured |
| `GET /api/models` | `GET /models` | 60 s cache; `model_card` paths are not forwarded |
| `POST /api/score/target_a`, `/api/score/target_b` | `POST /score/{target}` | fixed target allowlist, 1–5 records, `top_k` ≤ 10, 64 KB body, 10 s timeout, never cached; provenance and disclaimer passed through unchanged |

Responses to the browser are `{"ok": true, "data": …}` or `{"ok": false, "code", "message"}` with
public-safe text only. The response contract is snapshotted from `/openapi.json` by
`scripts/export_api_contract.py` into `apps/web/src/types/` and checked by tests on both sides.

## Testing

- **Unit and integration tests:** `tests/api/test_app.py` and `tests/api/test_manifest.py`. They
  use fixture models trained in a temporary folder, and cover the manifest (verified, unverified,
  checksum and library mismatch, no paths in errors, typed OpenAPI schemas). Two tests use the real
  bundles when they exist: the real Target A model gives the same probabilities through the API as
  when called directly, and the real bundles match the committed manifest.
- **Container smoke test:** `scripts/smoke_test_api.py` checks a running container. Its last run
  gave identical scores to local scoring, with a largest difference of 0, for 50 real Target A
  rows and 50 Target B rows.

## Limits
- The API scores feature vectors. It does not compute features from raw transactions or look up
  a household by ID. The feature definitions are in `docs/features/FEATURE_DICTIONARY.md`.
- No authentication: it is a local prototype and must not be exposed to the internet as it is.
- Target A scores are propensity, not uplift (see its model card).

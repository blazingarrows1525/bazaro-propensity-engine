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
 "models": {"target_a": {"loaded": true, "version": "1.1", "provenance": "real"},
            "target_b": {"loaded": true, "version": "1.0", "provenance": "SYNTHETIC"}}}
```
`status` is `degraded` when a model file is missing. That model's endpoint then returns 503,
and the other model keeps working.

### `GET /models`
For each loaded target, this returns the version, question, provenance, disclaimer, model card
path, the ordered feature list, the allowed values of each categorical feature, and the
test-fold metrics from the committed reports.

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
| `missing_features` | features not sent; they are scored as unknown, which the model handles natively |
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

## Testing

- **Unit and integration tests:** `tests/api/test_app.py` has 16 tests. They use fixture models
  trained in a temporary folder, plus one test that checks the real Target A model gives the same
  probabilities through the API as when called directly.
- **Container smoke test:** `scripts/smoke_test_api.py` checks a running container. Its last run
  gave identical scores to local scoring, with a largest difference of 0, for 50 real Target A
  rows and 50 Target B rows.

## Limits
- The API scores feature vectors. It does not compute features from raw transactions or look up
  a household by ID. The feature definitions are in `docs/features/FEATURE_DICTIONARY.md`.
- No authentication: it is a local prototype and must not be exposed to the internet as it is.
- Target A scores are propensity, not uplift (see its model card).

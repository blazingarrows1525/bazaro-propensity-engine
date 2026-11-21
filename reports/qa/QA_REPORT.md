# Final integration and QA (Day 20)

Run on 2026-11-21. Result: **passed.** Everything rebuilt from the raw dunnhumby files reproduced
the committed results exactly, the containers served identical scores, and all tests passed.

## 1. Clean rebuild from raw data

All derived data was moved out of the repository first: the canonical database, features,
labels, synthetic Target B data and model bundles. Then one command rebuilt everything:

```bash
python -I scripts/run_pipeline.py
```

| Step | Seconds | Result |
|---|--:|---|
| 1. Canonical database (23 integrity checks) | 105.8 | passed |
| 2. Target A labels | 8.2 | passed |
| 3. Target A features and leakage audit | 86.8 | passed |
| 4. Baselines | 14.6 | passed |
| 5. LightGBM | 27.9 | passed |
| 6. Explanations | 14.6 | passed |
| 7. Rolling-origin check | 78.4 | passed |
| 8. Premium sensitivity | 45.8 | passed |
| 9. Target B data (SYNTHETIC) | 21.2 | passed |
| 10. Target B models | 5.2 | passed |
| **Total** | **408.5** | **passed** |

Timings and exit codes: `reports/qa/pipeline_run.json`. Logs: `reports/qa/logs/`, which is gitignored.

## 2. Reproducibility

The rebuilt reports were compared line by line with the committed ones.

| Report | Differences |
|---|---|
| Data quality, features, leakage audit | timing fields only |
| Baselines, LightGBM | fit times only; every metric identical |
| Model evaluation, rolling origin, premium sensitivity | none |
| Target B build report, Target B model report | none (the fixed seed reproduces the synthetic data exactly) |
| SHAP beeswarm figure | file bytes only; the SHAP values in the evaluation JSON are identical |

## 3. Serving

| Check | Result |
|---|---|
| `docker compose up --build` | both images built; both containers healthy |
| `scripts/smoke_test_api.py` | passed: health ok; 50 real Target A rows and 50 Target B rows score identically through the API and locally (largest difference 0); bad input returns 422; unknown target returns 404 |
| Dashboard in a browser | all five pages loaded; live scoring worked for both targets |

Smoke-test output: `reports/qa/smoke_test.txt`.

## 4. Tests

```bash
python -m pytest
```

126 passed and none skipped, so every test that needs the real rebuilt data ran. Output:
`reports/qa/pytest_summary.txt`.

## 5. Issues found and fixed during the final phase (Days 17 to 20)

| Issue | Fix |
|---|---|
| Canonical coupon bridge dropped 7,238 coupon-campaign links (B-03) | Bridge keyed on coupon, product and campaign; Target A retrained, with every metric moving in the third decimal only |
| Docs claimed a failure test for every Target B integrity check, but 4 of 13 had none | The 4 missing tests were added |
| The progress tracker counted 11 integrity checks instead of 13 | Corrected |
| Dashboard labels were cut off and the rolling-origin chart was cramped | Layout fixed and checked in a browser |
| Port 8000 is used by another service on this machine | The host port is configurable: `BAZARO_PORT` |

## 6. Known limits (unchanged)

- Target B is synthetic, and its metrics describe the simulation only.
- 97.6% of the Target A test fold is one TypeA campaign wave.
- Calibration needs recent data: at the earliest rolling origin the ECE is 0.023.
- The API and dashboard are local prototypes with no authentication.

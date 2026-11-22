# Bazaro dashboard (legacy Streamlit)

> **Status: legacy reference.** The Next.js web app (`apps/web`, http://localhost:3000) now covers
> every page of this dashboard (overview, Target A, campaign planner, Target B, scoring) and adds
> methodology, explainability, data quality and system health. This dashboard stays available
> until the owner accepts the web app as its replacement; it is not removed.

A Streamlit dashboard that runs in Docker beside the scoring API. Target A (real data) and
Target B (SYNTHETIC labels) are shown on separate pages and in separate panels, never combined.
Every Target B view opens with a SYNTHETIC banner.

## Run it

```bash
docker compose up --build -d
```

- Dashboard: http://localhost:8501
- API: http://localhost:8000/docs

If a port is taken, set the host ports, for example:

```bash
BAZARO_PORT=8010 BAZARO_DASHBOARD_PORT=8502 docker compose up --build -d
```

The dashboard waits for the API's health check before it starts, and reaches the API over the
Docker network at `http://api:8000`, whatever the host port. Stop both containers with:

```bash
docker compose down
```

## Pages

| Page | What it shows | Source |
|---|---|---|
| Overview | What each target asks, where its data comes from, and the headline test metrics in two separate panels | committed reports |
| Target A · Model quality | Lift by decile, calibration, LightGBM against logistic by segment, rolling-origin results by origin, premium-definition comparison, top SHAP drivers | committed reports |
| Target A · Campaign planner | A budget slider: offers targeted, expected purchases against random targeting, share of purchases reached, hit rate; variation between campaign waves; new versus habitual buyers | committed reports (test-fold decile table, rolling-origin JSON) |
| Target B · Membership (SYNTHETIC) | Provenance, synthetic membership status, signup rate by scoring day, model comparison with bootstrap intervals, learned drivers against the generator's, integrity-check summary | committed reports |
| Score households | Live scoring through the API with the top reasons. Target A uses real observations from the committed 50-row sample, with the three strongest drivers adjustable. Target B takes five behaviour inputs. | API |

## Data and privacy
The image holds code, the light theme, and committed aggregate reports only: the evaluation
JSON, the Target B build report, and the 50-row Target A feature sample. It holds no
transaction rows and no model files. Scoring goes through the API.

## Reading the campaign planner
The planner uses the out-of-time test fold, which is a single TypeA wave. Within a decile it
assumes every offer converts at that decile's rate. Expected purchases include households that
would have bought anyway: propensity is not uplift, so the planner does not estimate the
incremental effect of a coupon.

## Tests
`tests/dashboard/test_dashboard.py` holds 14 tests. They cover the budget planner, report loading
and the rolling-origin tables, and render every page headlessly with Streamlit's test harness.
One test checks that the scoring page shows a clear message when the API is unreachable.
The dashboard was also checked in a browser against the running containers: every page loaded,
and live scoring for both targets returned results with reasons.

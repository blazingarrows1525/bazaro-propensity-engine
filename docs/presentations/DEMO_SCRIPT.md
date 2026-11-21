# Demo script (about 10 minutes)

Use this with the 12-slide deck. Switch to the live demo after slide 10, "Scored live, always
in Docker", then return to slides 11 and 12. The expected values below come from the final QA
run on 2026-11-21.

## Before the session (5 minutes ahead)

1. Start Docker Desktop.
2. Start both services. Use port 8010 for the API if port 8000 is taken on the demo machine:

   ```bash
   BAZARO_PORT=8010 docker compose up -d
   ```

3. Check that both containers show `healthy`:

   ```bash
   docker ps
   ```

4. Open http://localhost:8501 (dashboard) and http://localhost:8010/docs (API) in two browser tabs.
5. Optional confidence check, which takes about 10 seconds:

   ```bash
   python -I scripts/smoke_test_api.py --url http://localhost:8010
   ```

## The walk-through

| Minute | Where | Do | Say |
|---|---|---|---|
| 0–1 | Dashboard, Overview | Point at the two panels and the two badges | “Target A is real data; Target B is synthetic and always labelled. They are never mixed.” |
| 1–3 | Target A · Model quality | Show lift by decile and the calibration line on the diagonal; scroll to the rolling-origin charts | “All three brief targets met on unseen campaigns. Calibration needs recent data: see the first origin.” |
| 3–5 | Target A · Campaign planner | Slider at 10%: 14,633 offers, 6,274 expected purchases, 64% of all purchases, 42.9% hit rate. Move it to 20%. | “The first tenth captures most of the value; after that each extra offer adds less. This is propensity, not uplift.” |
| 5–6 | Target B · Membership (SYNTHETIC) | Read the banner aloud; show the signup rate over time and the learned drivers | “The model finds the drivers the generator planted. That is all this shows.” |
| 6–8 | Score households, Target A | Sample #0 (household 1, campaign 13) scores **0.2%**. Set private-label lines ever to 20 and days since the last one to 10: about **9.2%**. Change the days to 200: about **4.3%**. | “Each score comes with its reasons. Recent private-label buying in the category drives it.” |
| 8–9 | Score households, Target B | Default inputs (20 baskets) score **15.0%**. Set baskets to 3: about **4.3%**. | “Same mechanics, synthetic labels: the disclaimer travels with every response.” |
| 9–10 | API docs tab | Open `POST /score/{target}` and show a response with `probability`, `reasons` and `provenance` | “Any system can call this; provenance is part of the contract.” |

## If something fails

| Problem | Fallback |
|---|---|
| A container is not healthy | `docker compose logs api` or `docker compose logs dashboard`; restart with `docker compose up -d` |
| Port already in use | Set `BAZARO_PORT` or `BAZARO_DASHBOARD_PORT` to a free port |
| Model files missing (API health shows `degraded`) | Rebuild with `python -I scripts/run_pipeline.py`, which takes about 7 minutes |
| No time to recover | Present the screenshot on slide 10 and the figures in `reports/figures/model/` |

## Likely questions

| Question | Short answer |
|---|---|
| Is Target B real? | No. It is a labelled simulation on real households, approved by the mentor because no real membership data exists. It proves the pipeline, not real behaviour. |
| Could the model be cheating? | Features use only days before each cutoff. Tests change every future row and require identical features, and the test fold was scored once. |
| Does a coupon cause the purchase? | Target A cannot say, because it is propensity. The uplift module tested this on a real randomised SMS campaign (X5 RetailHero, a separate study): an uplift model reached +8.1 points in its top 30% against +3.3 on average, and ranking by propensity did no better than random. |
| Why LightGBM over logistic? | Similar ranking, much better calibration (ECE 0.003 against 0.012), and native handling of missing history. |
| Will it work for Bazaro? | The pipeline transfers. The numbers come from a US grocer and must be re-measured on Bazaro’s data. |

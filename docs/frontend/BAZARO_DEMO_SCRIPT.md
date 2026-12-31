---
title: "Bazaro Propensity Engine — 7-minute demo script"
subtitle: "What to click, what to say, what the audience should see"
label: "Research prototype · internal document"
build: "redesign V3, master fe8fbbb (text first written for master 9397d71)"
date: "2026-11-26, interface updated 2026-12-22"
---

# Before you start (2 minutes, off camera)

1. Start the stack: `docker compose up -d --build`. Wait until `docker compose ps` shows `api`,
    `dashboard` and `web` as **healthy**.
2. Open http://localhost:3000 (or your `BAZARO_WEB_PORT`) in a desktop browser at least 1280 px
    wide.
3. Check the header on any workspace page. It should say **"API healthy · 2/2 models loaded"**.
    If it does not, use the *fallback path* at the end of this script.
4. Close other tabs, set zoom to 100 %, and turn off notifications.

> Say "**research prototype**" at least once. Never call Target B results real, and never say a
> score shows what a coupon *causes*.

# Script

The timed rows are the 7-minute demo. The two optional rows show the pages added in December 2026.

| Time | Route / action | What to say | What the audience should see |
|---|---|---|---|
| 0:00–0:40 | **Landing page** `/` | "Bazaro is a research prototype. It asks which households are most likely to respond to a coupon, so a limited budget goes to the most promising people first. It runs on a real US grocery dataset from dunnhumby." | Heading "Turn retail signals into sharper campaign decisions."; twelve groceries in 3D (pick one up and throw it); below them the evidence signs with the blue **REAL** badge |
| 0:40–1:20 | Click **Methodology** in the top menu | "There are two targets. Target A uses real data: will a household buy private label in the promoted category within 30 days of a coupon? Target B is a membership programme we *simulated*, because the data has none. We test on later campaigns than we train on, so the model never sees the future." | The two target definitions, the 30-day window `[C, C+30)`, and the REAL / SYNTHETIC / EXTERNAL STUDY labels |
| 1:20–2:00 | Click **Open workspace** → **Overview** | "The two targets live in separate panels on purpose. We never combine a real model and a simulated one into one score." | Two panels, one blue, one plum and SYNTHETIC; the caveat "propensity is not uplift"; the live API status in the header |
| Optional, +0:40 | Sidebar → **Data exploration (EDA)**; choose a department on the left, then turn the week | "This is the real shopping data before any model: two years, 2,500 households, $8.1 million of sales. The busiest hour is Sunday 4 pm, and the first five days of a month sell 9.3 % more than an average day. These are patterns, not causes." | The **REAL** badge; the first charts follow the department; the week as a 3D city; click **View as a table** under a chart to show the numbers |
| 2:00–2:50 | Sidebar → **Target A — Trade-up** | "The base rate is how often a purchase happened at all. The lift chart shows the top-scored tenth buys far more often than average. Calibration means a predicted 20 % really happens about 20 % of the time. One open decision: private label is not automatically premium, and the page says so." | REAL badges on every chart; the lift-by-decile chart; the "premium definition is not decided" caveat; click **View data table** under a chart to show the numbers |
| 2:50–3:35 | Sidebar → **Target B — Membership (SYNTHETIC)** | "Everything here is simulated on real shopping histories. A good score proves the pipeline can learn the process we wrote. It says nothing about real sign-ups." | The purple **SYNTHETIC** banner above the first number; SYNTHETIC on every badge |
| 3:35–4:20 | Sidebar → **Campaign planner**; drag the slider to about 20 %, then type **30** in the number field; press **Reset to 10%** | "If we had targeted the top 20 % of offers by score, this is how many past buyers we would have reached, compared with random targeting. It is a historical scenario, not a forecast of extra sales." | The cards and the gold point on the curve move; the caveat "not a causal estimate of coupon impact" stays visible |
| Optional, +0:30 | Same page, further down → **The best list for each offer** | "The brief asks for the right list for each offer. With these example values, milk and cheese are worth sending to everyone, beef only to the top 30 %. Planned one by one, the 27 offers come to $2,026, against $1,626 for contacting everyone. It is a scenario, not a forecast." | Four sliders with example values; 27 offers, each with the length of its list and an amount; the words "Scenario-estimated" above them |
| 4:20–5:00 | Sidebar → **Explainability** | "These charts show which inputs the model leans on. That is attribution: how the model reaches a score, not why customers behave as they do." | SHAP bar chart (REAL), Target B gain chart (SYNTHETIC), and the "attribution, not causation" caveat |
| 5:00–5:50 | Sidebar → **Data quality** | "This is where the data comes from, what we checked, and how it flows. X5 is a separate external study, never joined to dunnhumby." | Integrity checks table; lineage diagram showing X5 apart |
| 5:50–6:40 | Sidebar → **Scoring playground** → press **Score with Target A — premium trade-up** | "This sends one feature vector to the live model through the web server. It is not a customer lookup: the starting values are aggregate medians, labelled as not a real household. Here is the probability, the model version and the main contributions." | "Demo feature vector — aggregate medians, not a real household"; the result card with the probability on a dial, "provenance: real" and the disclaimer. Optional: switch to Target B and score to show the SYNTHETIC banner *inside* the result |
| 6:40–7:30 | Sidebar → **System health**, then wrap up | "System health separates 'the API answered' from 'all models loaded', and shows versions only after checking each model file's fingerprint. Everything runs in Docker and is covered by unit, browser, accessibility and Python tests. Open limits: the premium definition, Target B being synthetic, and publication permission for the public site." | "API health endpoint responded · overall state: all models loaded"; "model v2.0 (verified against the artifact manifest)" |

# Fallback path: API or models unavailable

Use this if the header says **API unreachable**, **API not answering**, **degraded** or
**Offline**. Do **not** pretend a score exists.

1. Run the analytics pages exactly as above. They do not need the API.
2. On **Scoring playground**, show the honest state:
    - "Model metadata is not available" with **Try again**, or
    - "… is not loaded in the API".

    Say: "The page shows no score rather than a made-up one."

3. On **System health**, read the state aloud: "unreachable" or "degraded (at least one model not
    loaded)". Then explain the fix: `docker compose ps`, `docker compose logs api`.

4. Optional: use the **public website**, https://bazaro-propensity-engine-web.vercel.app. It shows the
    same results and scores inside its own web server, so it does not need the local API.

# One-page quick checklist {: .newpage }

- [ ] Stack healthy (`docker compose ps`); header says "API healthy · 2/2 models loaded"
- [ ] Landing: research prototype; REAL evidence badge
- [ ] Methodology: two targets, the 30-day window, testing on later campaigns
- [ ] Overview: separate panels; no combined score
- [ ] Optional, data exploration: one department, the week in 3D; patterns, not causes
- [ ] Target A: base rate, lift, calibration; premium definition undecided
- [ ] Target B: SYNTHETIC banner above the first number; not real sign-ups
- [ ] Planner: slider and typed value; the "not a causal estimate" caveat
- [ ] Optional, the best list for each offer: scenario-estimated, example values
- [ ] Explainability: attribution, not causation
- [ ] Data quality: checks and lineage; X5 separate
- [ ] Scoring: demo vector is not a real household; result shows provenance and disclaimer
- [ ] System health: responded vs all models loaded; verified versions
- [ ] Close: Docker, tests, open limits (D-23, synthetic Target B, publication permission)
- [ ] If the API is down: use the fallback path and never show a fake score

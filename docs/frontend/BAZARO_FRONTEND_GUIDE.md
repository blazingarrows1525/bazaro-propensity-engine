---
title: "Bazaro Propensity Engine — Frontend and system walkthrough"
subtitle: "An easy-language guide for trainees, mentors and reviewers"
label: "Research prototype · internal document"
build: "redesign V3, master fe8fbbb (text first written for master 9397d71)"
date: "2026-11-26, interface updated 2026-12-22"
---

# How to read this guide

This guide explains the Bazaro web application in plain language. It covers:

- what the app is for and how its pages work;
- how numbers travel from the data to the screen;
- what happens when something goes wrong;
- how to run and demonstrate it with Docker.

You do not need to know Next.js or React to follow it.

> **Internal document.** The screenshots were taken on the public website on 2026-12-22. They show
> aggregate results computed from the dunnhumby data. The project owner decided to show these results
> on the public website on 2026-11-29. There is no written permission from the data owner on file, so
> do not post the screenshots anywhere else.

# 1. What Bazaro is

**The business question.** A retailer runs coupon campaigns. Bazaro asks *which households are
most likely to respond* so that a limited campaign budget goes to the most promising people first.
That kind of score is called a **propensity**: a probability that someone will do something.

**Two targets, kept apart on purpose.**

| | Target A — premium trade-up | Target B — membership |
|---|---|---|
| Question | Will this household buy a private-label product in the promoted category within 30 days of a coupon? | Will this household join a membership programme within 90 days? |
| Data | **REAL**: dunnhumby *The Complete Journey*, a US grocer (relative days, US dollars) | **SYNTHETIC**: a simulated programme layered on the same real households |
| What a good result proves | the model ranks real buyers well | the pipeline can learn a process we invented, nothing more |

**Real and synthetic.** The public dataset contains no membership programme. Target B's
membership events are therefore *simulated* by a documented generator. A household that never
"joins" in the data has not refused anything: the data simply cannot observe real sign-ups.
That is why every Target B screen carries a purple **SYNTHETIC** label, and why the two targets
never share a score, a leaderboard or a combined chart.

**Propensity is not uplift.** A high Target A score means "this household often buys this kind of
product". It does *not* mean "the coupon caused the purchase". Measuring cause needs a randomised
experiment. The app shows one such experiment, **X5 RetailHero**, as a separate *external study*
from a different retailer, and it is never mixed with the dunnhumby results.

**One open decision.** Private label is not automatically "premium". Which products count as
premium is still an open owner decision (D-23), and the Target A page says so.

# 2. What the application contains

The app has two parts.

1. **Public pages.** These are the **landing page** (`/`), which explains the problem, shows the
   evidence and links into the workspace, and the **methodology** (`/methodology`), which covers
   how labels, time splits, metrics and limits work. A third page, `/graphify`, shows the project's
   knowledge map.
2. **The analytics workspace** (`/app/...`), with a sidebar of nine pages and a link to the
   methodology:

| Page | What it is for |
|---|---|
| Overview | both targets side by side, in separate panels, plus live API status |
| Data exploration (EDA) | two years of real shopping in 13 charts, before any model: when people shop, who shops, what they buy, and what predicts a purchase |
| Target A — trade-up | model comparison, lift by score decile, capture curve, precision–recall, calibration, campaign-wave stability |
| Campaign planner | "if we target the top X % of offers, how many past buyers would we have reached?", for all offers or for one; then a margin scenario and the best list for each offer |
| Target B — membership (SYNTHETIC) | the simulated programme's results, always under a SYNTHETIC banner |
| Explainability | which features the models lean on (SHAP for Target A; gain for Target B) |
| Scoring playground | send one feature vector to the live model and see its probability and reasons |
| Data quality | data source, integrity checks, missing values and a lineage diagram |
| System health | which models the API has loaded, and their verified versions |

![Landing page, public website](screenshots/guide/local-landing.png){width=86%}

*Landing page (public website, 1440 px wide). The groceries can be picked up and thrown.*

# 3. How the frontend works

**Next.js and React in one paragraph.** React builds pages from small reusable pieces called
*components*, such as a button, a chart or a table. Next.js organises those pages by folder: the
folder `src/app/(workspace)/app/target-a/` becomes the address `/app/target-a`.

**Server components and client components.**

- Most of each page is a *server component*. It is turned into ready-made HTML when the app is
  built, so it appears instantly and needs no JavaScript.
- Only the parts you interact with are *client components*, which run in your browser. There are
  38 of them, including the charts, the planner slider, the scoring form, the menus, the API
  status light and the 3D scene.
- Think of a printed report (server) with a few interactive widgets clipped onto it (client).

**Shared layouts.** All workspace pages share one *shell*: the sidebar, the header with the
breadcrumb and API status, and the footer. On a computer the sidebar also lists the parts of the
open page. On phones it becomes a slide-in drawer.

**The design system.** Colours, type and spacing are defined once as *tokens* in
`globals.css`. Each target has one colour: blue for Target A, plum for Target B. Colour is never
the only signal. Real results are drawn solid, simulated ones dashed or hatched, and badges carry
the words REAL, SYNTHETIC or EXTERNAL STUDY.

**Charts.** The site draws its own charts, without a chart library. Point at a chart, touch it or
use the arrow keys to read any value. Bars and lines move only when a value changes. Every chart has
a title, a definition, its provenance, its source and a **"View data table"** button with the exact
numbers (on the data exploration page: "View as a table").

**Responsive behaviour.** The layout is checked at 10 widths from 320 px (a small phone) to
1920 px (a large monitor), with no sideways scrolling.

![Workspace on a phone with the navigation drawer open](screenshots/guide/local-mobile-drawer.png){width=26%}

*Workspace navigation on a 390 px phone screen (public website).*

# 4. How data reaches the screen

**Results path (all analytics pages).**

```
Python pipeline reports
   → scripts/export_web_data.py        keeps only allowlisted aggregate numbers
   → apps/web/src/data/generated/*.json
   → schema check (Zod)                 a malformed file stops the build
   → page (server component)            formats the numbers
   → metric card, table or chart
```

No household-level row ever enters this path. The export's own tests check that.

**Live scoring path (local Docker build).**

```
your browser form
   → /api/score/target_a               the web server's own "BFF" (backend-for-frontend)
   → checks: allowed target, ≤ 64 KB, ≤ 5 records, valid fields
   → FastAPI service (Python)           uses a model only if its fingerprint matches
   → probability + top reasons + provenance + disclaimer
   → checked again, then shown in the browser
```

The browser never learns the address of the Python API. It talks only to the web server, which
keeps that address on the server side. On the **public website** there is no Python API to call: the
web server runs an encrypted copy of both models itself and gives the same answers. In previews,
which are built without results, this path is switched off entirely: no request is made, and the
scoring page explains why.

# 5. What each page shows {: .newpage }

### Overview

![Overview, public website](screenshots/guide/local-overview.png){width=78%}

- **Purpose.** A one-screen summary.
- **What you can do.** Open any metric's ⓘ button for its definition, check the API status in the
  header, or open one of the four "Things to try".
- **Key idea.** Target A and Target B sit in *separate* panels, never combined into one number.
- **Caveats.** Propensity is not uplift; one campaign type dominates the test period; Target B is
  simulated.

### Data exploration (REAL)

![Data exploration, public website](screenshots/guide/public-data-exploration.png){width=78%}

- **Purpose.** Show the real shopping data before any model: $8.1M of sales in 276,484 shopping trips
  by 2,500 households over 711 days.
- **What you can do.** Choose a department on the left, and the first part follows it. Read any chart
  with the mouse, a finger or the arrow keys, and open **View as a table** for the exact numbers.
- **The 13 charts come in six parts:** sales over time, days that stand out, who shops, what they buy,
  campaigns and coupons, and what predicts a purchase.
- **What to notice.** The busiest hour is Sunday 4 pm. Days 1 to 5 of a month sell 9.3 % more than an
  average day. The top 20 % of households bring in 53 % of sales.
- **Caveats.** These are patterns, not causes, and only aggregates are shown. The data has day numbers
  and no dates, so the weekday names are inferred from the holidays. No model uses them.

![The week as a 3D city, public website](screenshots/guide/public-data-exploration-week.png){width=78%}

*The week as a 3D city: 168 towers, one for each hour, as tall as its sales. Drag to turn it, tap a
tower to read it.*

### Target A — premium trade-up (REAL)

![Target A, public website](screenshots/guide/local-target-a.png){width=78%}

- **Purpose.** Show how well the model ranks households, and how trustworthy its probabilities are.
- **Key metrics:**
    - *Base rate*: the share of offers that led to a purchase.
    - *PR-AUC ÷ base rate*: how much better than random the ranking is.
    - *Top-decile lift*: how much more often the top-scored 10 % buy than average.
    - *ECE (calibration error)*: how close predicted probabilities are to what actually happened.
- **Caveats.** The premium definition is undecided; the results come from one time-based test
  period; nothing here measures what coupons *cause*.

### Campaign planner

![Campaign planner, public website](screenshots/guide/local-campaign-planner.png){width=78%}

- **Purpose.** Turn the ranking into a budget question.
- **What you can do.** Move the slider, or type a whole number from 1 to 100, to choose the share
  of offers to target. The cards and the curve show how many past purchases that share would have
  reached, compared with random targeting. Choose one offer in the list to rank only the households
  that received it.
- **Caveat.** This is a **historical propensity scenario**, not a forecast of extra sales.

### The best list for each offer (scenario-estimated)

![The best list for each offer, public website](screenshots/guide/public-best-list.png){width=78%}

- **Purpose.** Answer the brief's question of who should get *each* offer. It is the last part of
  "What could it be worth?" on the campaign planner page.
- **What you can do.** Set four values: the profit on one extra purchase, the purchases the offer really
  adds, the coupon given on each purchase and the cost of sending one offer. The best length of the
  list for each of the 27 offers follows at once.
- **What to notice.** With the example values, planning the offers one by one comes to $2,026. One
  length for all of them, the top 70 %, comes to $1,799, and contacting everyone to $1,626. Milk and
  cheese are worth sending to everyone, beef only to the top 30 %.
- **Caveats.** The purchases are measured, but the four values are examples, not Bazaro's. Every amount
  is therefore **scenario-estimated**. Each length is picked and measured on the same past offers, so
  the total leans high. Only a randomised trial can tell what an offer really adds.

### Target B — membership (SYNTHETIC)

![Target B, public website](screenshots/guide/local-target-b.png){width=78%}

- **Purpose.** Show that the pipeline learns the simulated membership process.
- **What to notice.** The purple SYNTHETIC banner sits above the first number, and every badge
  repeats it.
- **Caveat.** These numbers are not evidence about real sign-ups.

### Explainability

![Explainability, public website](screenshots/guide/local-explainability.png){width=78%}

- **Purpose.** Show which features the models rely on.
- **Key idea.** SHAP values split a prediction into contributions from each feature. They describe
  the *model*, not the *causes* of customer behaviour.

### Scoring playground

![Scoring result, public website](screenshots/guide/local-scoring-result.png){width=78%}

- **Purpose.** Show a live model answering.
- **What you can do.** Choose a target, adjust any feature or clear it (cleared fields are sent as
  missing), then press **Score**.
- **What comes back.** A calibrated probability on a dial, the model version, its provenance and disclaimer,
  and the largest contributions.
- **Important.** This scores a *feature vector*, not a customer. The starting values are aggregate
  medians, labelled "not a real household", and there is no customer search.

### Data quality and System health

![System health, public website](screenshots/guide/local-system.png){width=78%}

- **Data quality** lists the source data, its integrity checks, missing values and a lineage
  diagram. The lineage diagram shows X5 as a separate study, never joined to dunnhumby.
- **System health** separates two questions: "did the API answer?" and "are all models loaded?".
  A version is shown only after the API has checked the model file's fingerprint against the
  manifest.

### The public website

![Public website: the lower part of the overview](screenshots/guide/public-overview.png){width=78%}

*Public website, lower part of the overview: the scoring API is the web service itself, and the
caveats stand beside the results.*

Since 2026-11-29 the website at https://bazaro-propensity-engine-web.vercel.app shows the same pages as
the local build, with the full aggregate results and live scoring. This is the project owner's
decision; there is no written permission from the data owner on file.

The **public build** is a second version without results, used for previews. Every page that would
contain dataset-derived numbers shows a **"Results withheld"** notice instead, and the scoring page says
live scoring is disabled. This is deliberate: the data's terms do not clearly allow publishing derived
results.

# 6. Design system

**Chosen language: "Own label".** The model predicts purchases of the store's own brand, so the site
looks like an own-brand range on a shelf: one dark ink on flat, cheerful colour, strong headings, short
line lengths and captions with sources. The logo is a shop with a yellow awning and a "b".

**Four rules.**

- One ink on flat colour. A page or a section has one background colour.
- Depth means touch. Only what can be pressed, dragged or opened is raised; flat means "this is for
  reading".
- Real is solid, simulated is dashed or hatched.
- The data moves only when it changes, and every value also stands in a table.

**Rejected for data screens.**

- Glassmorphism and neumorphism weaken contrast and button edges.
- Neon cyberpunk, glitch and vaporwave effects would make numbers look unreliable.
- Maximalism, anti-design and brutalism add noise to dense pages.
- Ornamental styles (Victorian, Art Nouveau, handwritten) slow scanning.

**Why readability won.** Every text colour meets WCAG 2.2 AA contrast. The ink on paper is 14.8:1,
and the target colours are at least 5.4:1. Focus outlines are always visible, and buttons are at
least 24 × 24 px (most are 36–56 px). The full reasoning is in
`docs/frontend/redesign-v3/ART_DIRECTION_V3.md`.

# 7. 3D and animation

One 3D scene runs behind the pages: twelve soft own-brand groceries, such as milk, cheese, bread and
an ice cream. They are the twelve product categories with the highest own-brand purchase rate. On the
landing page they act out each step, and on the workspace pages a few of them stand in the header.
They bend and swing back, and you can pick one up and throw it. Everything is made in code, so no 3D
models or textures are downloaded.

**It only appears when it can help.** A still picture is shown first, together with the headline and
the buttons, and is kept whenever:

- a workspace page is open on a phone or in a narrow window;
- the operating system asks for **reduced motion**;
- **Save-Data** is on;
- the browser has **no WebGL** (3D graphics), or draws it without a graphics chip;
- the 3D view crashes or loses its graphics context.

Where the scene could still run, a **Play 3D scene** button offers it.

**It stays cheap.** The 3D code (143 KB compressed) downloads only when the scene starts, after the page
is ready. A Pause button is on screen while something moves. Nothing is drawn while the scene is paused,
off screen or in a hidden tab, and the scene lowers its detail by itself when a computer is too slow. It
steers clear of text.

# 8. Security and privacy

- **Publication gate.** The public build cannot contain dataset-derived numbers. When the switch
  `BAZARO_DATA_PUBLICATION` is not exactly `full`, every results file is replaced at build time
  by an empty stub. A scanner then searches the finished build for 884 known values and markers,
  and stops the build if it finds even one. The public website has the switch set to `full` since
  2026-11-29, by the project owner's decision; previews do not.
- **No raw data anywhere.** Household-level data, model files and secrets never enter the web
  image. The Docker build only sees the `apps/web` folder. For live scoring on the public website the
  folder holds an encrypted copy of both models; the key is kept only on the hosting service.
- **A private go-between.** The browser talks only to the web server's own API routes. Those
  routes accept only two fixed targets, at most 64 KB and 5 records, and valid field names and
  values. They time out after 10 seconds and never cache answers.
- **Safe error messages.** Error messages are rewritten in plain words, and anything that looks
  like a file path is removed.
- **Browser protections.** Security headers stop other sites from framing the app or loading
  outside scripts. HTTPS is enforced on the public site.
- **Fail closed.** If a setting is missing, the app chooses the safe option: results withheld and
  scoring off.

# 9. Failure and fallback behaviour

| What goes wrong | What you see |
|---|---|
| The API is not configured (public build) | "Live scoring is available in the local Docker build"; analytics still work |
| The API is stopped or unreachable | header: "API unreachable"; scoring: "Model metadata is not available" with **Try again**; analytics still work |
| The API is slow to start | "API not answering · may be starting"; requests stop after 3–10 s, so there is no endless spinner |
| A model file is missing | System health: "degraded (at least one model not loaded)"; scoring: "… is not loaded in the API"; no score is shown |
| A model file does not match its fingerprint | the model is refused, no version is claimed, and the page shows "degraded" |
| The API returns something broken or for the wrong target | "The scoring API returned an unexpected response"; nothing is shown as a result |
| You type an invalid value | a list of the fields to fix appears above the form, and nothing is sent |
| The planner number is out of range | the field turns red: "Enter a whole number from 1 to 100. Still showing 25%." |
| Your browser goes offline | "Browser offline · API status unknown"; it rechecks automatically when the network returns |
| You switch model while a score is pending | the old request is cancelled, so a late answer cannot appear under the wrong model |
| No WebGL, reduced motion, or a workspace page on a small screen | a still picture of the groceries |
| A results file is withheld (public build) | a "Results withheld" notice, never zeros or old numbers |

# 10. How to run it with Docker {: .newpage }

**You need** Docker Desktop (or Docker Engine with Compose v2), and for live scoring the model
files in `artifacts/models/`. Those files are created by the pipeline; they are not stored in Git.

```bash
docker compose up -d --build          # api + dashboard + web
docker compose ps                     # wait until all three say "healthy"
```

| Service | Address |
|---|---|
| Web app | http://localhost:3000 |
| API documentation (local only) | http://localhost:8000/docs |
| Legacy Streamlit dashboard | http://localhost:8501 |

If those ports are busy, choose others:

```bash
BAZARO_PORT=8010 BAZARO_DASHBOARD_PORT=8502 BAZARO_WEB_PORT=3010 docker compose up -d --build
```

Other useful commands:

```bash
docker compose logs web                                            # web server logs
docker compose logs api                                            # why a model did not load
docker compose --profile public-preview up -d --build web-public   # public build, :3001
docker compose down                                                # stop everything
```

**Tests** (all inside Docker):

```bash
docker compose --profile tools run --rm tests       # Python
docker compose --profile tools run --rm web-tests   # lint, types, unit tests
docker compose --profile tools run --rm web-e2e     # browser, accessibility, layout
```

# 11. Testing and bug fixes

Every result in the table was produced on **2026-11-26** by re-running the commands in Docker, on the
interface before the redesign. Older reports in the repository describe earlier states and are not
counted here. The redesigned interface was tested on **2026-12-22**, without Docker: 214 browser tests,
362 web unit tests and 300 Python tests passed (`docs/frontend/redesign-v3/AUDIT.md`).

| Test type | What it checks | Final result |
|---|---|---|
| Lint and type check | code style and TypeScript strict mode | clean |
| Unit tests (Vitest) | formatting, schemas, the BFF, the planner, health status, scoring, the WebGL probe | **124 passed** |
| Browser tests (Playwright + axe) | every route on both builds, navigation, the drawer, the planner, scoring, offline, stale responses, public withholding, accessibility, 10 screen widths, text at 200 % | **90 passed**, 3 scenario-only tests skipped |
| Fault injection | API stopped, slow start, model missing, checksum mismatch | **all passed** |
| Python tests | pipeline, export privacy, API, contract | **248 passed** |
| Public-build scan | 788 values and markers; fails on any hit | **OK**; a deliberate negative test fails as intended |
| Dependency audit | `npm audit` | **0 vulnerabilities** |

**What the audit fixed.** Fourteen issues were fixed (BUG-01 to BUG-13 and A11Y-01), the code ones each with a test that failed before the fix
and passes after it. The full list is in `BUG_FIX_REGISTER.md`. The most visible:

- **Planner number field.** Clearing it and typing "25" used to give 100. It now gives 25, and an
  invalid number is flagged rather than silently changed.
- **Scoring.** A slow answer could appear after you switched model. Now it is cancelled.
- **Offline.** An offline browser used to blame the API. It now says "Browser offline".
- **Status codes.** The status endpoints now return error codes (502/503/504) for errors, instead
  of "200 OK".
- **Enlarged text.** With text set to 200 %, eight pages scrolled sideways. They now reflow.
- **CI.** A continuous-integration workflow was added (`.github/workflows/ci.yml`).

![Planner with an invalid entry](screenshots/guide/local-planner-invalid.png){width=78%}

*The planner after typing 250: the field is flagged and the last valid value is kept (public
website).*

# 12. Limitations and future work

- **Premium definition (D-23)** is still undecided; Target A says so on screen.
- **Target B is synthetic.** Its results say nothing about real sign-ups.
- **One campaign type dominates the test period**, so results for other campaign types are thin.
- **Propensity is not uplift.** The planner shows historical reach, not extra sales.
- **Publication permission.** The public site shows aggregate results and live scoring by the project
  owner's decision. The data owner has not yet agreed in writing.
- **Accessibility.** Automated checks pass, but no manual screen-reader test (NVDA, VoiceOver) has
  been done yet.
- **CI.** A GitHub Actions workflow is included, but it runs on GitHub only after the branch is
  pushed.
- **Owner actions.** Opt out of Vercel AI training; decide about the two 50-row sample files kept
  in the private repository.

The full list is in `docs/frontend/OPEN_ISSUES_AND_NEXT_STEPS.md`.

# 13. Demo checklist (5–8 minutes)

The full script, with words to say, is in `BAZARO_DEMO_SCRIPT.pdf`. Short version:

1. **Landing page.** The business problem, "research prototype", and the REAL and SYNTHETIC labels.
2. **Methodology.** Two targets, outcome windows and time-based testing.
3. **Overview.** Separate panels; no combined score.
4. **Data exploration.** Choose a department and turn the week; patterns, not causes.
5. **Target A.** Base rate, lift and calibration; the REAL label and caveats.
6. **Target B.** The SYNTHETIC banner; why this is not real sign-up evidence.
7. **Campaign planner.** Move to 20 %; read the "not a causal estimate" caveat. Then the best list for
   each offer: scenario-estimated, not a forecast.
8. **Explainability.** Attribution, not causation.
9. **Data quality, then System health or Scoring.** Score the demo vector, or show the
   "unreachable" state if the API is down.
10. **Wrap-up.** Docker, tests and the limitations.

# Appendix A. Glossary {: .newpage }

| Term | Meaning |
|---|---|
| API | a program other programs call; here, the Python scoring service |
| BFF | "backend for frontend": the web server's own small API that talks to the Python API for the browser |
| Base rate | the share of cases where the outcome happened |
| Calibration (ECE) | whether "30 %" really means about 30 out of 100; ECE is the average gap |
| Client / server component | runs in the browser / is prepared on the server |
| Docker | packages each service with everything it needs, so it runs the same on any machine |
| Lift | how many times more often the top-scored group buys than average |
| PR-AUC | a ranking quality score that suits rare outcomes |
| Propensity | the probability that someone does something |
| SHAP | a method that splits a model's prediction into contributions per feature |
| Synthetic | generated by a simulation, not observed |
| Uplift | the extra effect *caused* by an action, measurable only with experiments |
| WebGL | the browser technology for 3D graphics |
| WCAG 2.2 AA | the international accessibility standard level this app targets |

# Appendix B. Folder guide

| Folder | Contents |
|---|---|
| `apps/web/src/app/` | pages and the web server's API routes |
| `apps/web/src/components/` | reusable pieces: charts, data exploration, planner, tables, shell, scoring form, 3D scene (`stage`) |
| `apps/web/src/lib/` | formatting, schemas, the BFF core, deployment switches |
| `apps/web/src/data/generated/` | the aggregate export (results only) |
| `apps/web/e2e/` | browser tests (Playwright) |
| `apps/web/scripts/scan-public-build.mjs` | the public-build scanner |
| `src/bazaro/` | the Python pipeline, export and API |
| `docs/frontend/` | architecture, decisions, runbook, this guide and the audit |

# Appendix C. Sources and version record

| Item | Value |
|---|---|
| Code | redesign V3, `master` at `fe8fbbb`; the text was first written for `master` at `9397d71` |
| Generated | 2026-11-26, interface text and screenshots updated 2026-12-22 |
| Frontend | Next.js 16.4.6, React 19.3.1, TypeScript 6.0.3, three.js 0.187.0, Node 26.13.1 (Docker) |
| Tests | Vitest 5.1.1, Playwright 1.65.1, axe-core 4.14, Lighthouse 13.6.0 |
| Screenshots | captured from the public website at 1440 px (390 px for the phone view) on 2026-12-22, motion on |
| Audit documents | `docs/frontend/redesign-v3/`, `docs/frontend/audit/`, `BUG_FIX_REGISTER.md`, `FINAL_VERIFICATION_MATRIX.md`, `POST_FIX_INDEPENDENT_AUDIT.md` |

Standards and documentation used: WCAG 2.2 (W3C), OWASP Top 10:2025, OWASP ASVS 5.0.0, the Next.js
production and CSP guides, React Three Fiber performance docs, Recharts accessibility notes, Radix
Dialog docs, web.dev Web Vitals, and Playwright visual comparisons. Links and the decisions they
affected are in `docs/frontend/audit/FRONTEND_RESEARCH_LEDGER.md`.

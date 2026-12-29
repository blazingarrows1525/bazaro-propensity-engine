<div align="center">

# Bazaro Propensity Engine

### Spend the promotion budget where it actually lands.

Bazaro scores every household on how likely it is to act on an offer, explains each score,
and shows a campaign planner where to draw the line. It is tested on real grocery data and is
honest about everything it cannot prove.

**8.4×** better than chance at finding buyers · **64%** of purchases in the top 10% of scores · probabilities that mean what they say (calibration error **0.003**)

[Live demo](https://bazaro-propensity-engine-web.vercel.app) · [Graphify Knowledge Map](#graphify-knowledge-map) · [**Live interactive graph**](https://blazingarrows1525.github.io/bazaro-propensity-engine/) · [Run it locally in one command](#see-it-in-one-command) · [Answers to hard questions](#answers-to-the-hard-questions) · [Methodology](docs/model_card/MODEL_CARD_TARGET_A.md)

</div>

---

<!-- graphify-front:start -->
## Graphify Knowledge Map

The entire codebase, frontend audit (Phases 0–13), and documentation mapped into one connected knowledge graph with [Graphify](https://pypi.org/project/graphifyy/) (`commit f799164b` — **1,706 nodes**, **3,967 links**, **94 communities**, **21 hyperedges**, **0 cut-off audit documents**).

<p align="center">
  <a href="https://blazingarrows1525.github.io/bazaro-propensity-engine/"><img src="docs/knowledge-map/knowledge-map-live.gif" alt="Animated preview of the Bazaro knowledge graph: clusters of linked nodes settling into place. Click to open the live, interactive graph." width="860"></a>
</p>

<p align="center">
  <a href="https://blazingarrows1525.github.io/bazaro-propensity-engine/"><b>▶ Open the live, interactive graph</b></a> · all 1,706 nodes: drag, zoom, search, and click any node to see its neighbours and open its source file or community wiki on GitHub<br/>
  <a href="https://blazingarrows1525.github.io/bazaro-propensity-engine/graph.html">Straight to the graph</a> · <a href="https://blazingarrows1525.github.io/bazaro-propensity-engine/GRAPH_TREE.html">Tree view</a> · published to GitHub Pages from <a href="docs/knowledge-map/"><code>docs/knowledge-map/</code></a> on every change
</p>

**Right here in the README:** the map below is drawn by GitHub's own Mermaid renderer, so it is live, not a picture. Use its zoom and pan controls to move around it.

```mermaid
flowchart LR
  subgraph AUD["Frontend Audit Docs (Phases 0–13)"]
    BUG["Bug-fix register<br/>66 links · BUG-01..13"]
    INV["Frontend file inventory<br/>62 links · Phase 1"]
    RSK["Initial Risk Register<br/>57 links · Phases 0–2"]
    DSY["Design System<br/>52 links · Tokens & UI"]
    OPN["Open issues & CI<br/>46 links · O-1..O-6"]
    ADR["Frontend ADRs<br/>44 links · ADR-01..17"]
  end

  RDM["Project README<br/>Bridge Hub · 75 links"]

  subgraph WEB["Next.js Web App & BFF"]
    PLY["scoring-playground.tsx<br/>45 links"]
    SRV["server.ts (BFF)<br/>35 links"]
    API["api-status.tsx<br/>35 links"]
    IDX["index.ts (web export)<br/>35 links"]
    TA["target-a/page.tsx<br/>35 links · REAL"]
    TB["target-b/page.tsx<br/>36 links · SYNTHETIC"]
  end

  subgraph PY["Python ML Pipeline & Tests"]
    WEX["webexport.py<br/>31 links"]
    CAN["build_canonical_db.py<br/>Canonical layer"]
    FTR["build_features.py<br/>62 PIT features"]
    GBM["train_gbm.py<br/>Calibrated LightGBM"]
    TGB["build_target_b.py<br/>SYNTHETIC labels"]
    UPL["train_uplift.py<br/>X5 uplift study"]
  end

  RSK --> BUG
  RSK --> DSY
  OPN --> BUG
  INV --> DSY
  INV --> PLY
  INV --> SRV
  INV --> API
  INV --> IDX
  INV --> WEX
  BUG --> DSY
  BUG --> PLY
  BUG --> SRV
  BUG --> API
  TA --> IDX
  TB --> IDX
  RDM --> DSY
  RDM --> CAN
  RDM --> FTR
  RDM --> GBM
  RDM --> TGB
  RDM --> UPL
  WEX -.->|"allowlisted JSON"| IDX

  click BUG "https://github.com/blazingarrows1525/bazaro-propensity-engine/blob/master/docs/frontend/BUG_FIX_REGISTER.md" "Open Bug-fix register"
  click INV "https://github.com/blazingarrows1525/bazaro-propensity-engine/blob/master/docs/frontend/audit/FRONTEND_FILE_INVENTORY.md" "Open Frontend file inventory"
  click RSK "https://github.com/blazingarrows1525/bazaro-propensity-engine/blob/master/docs/frontend/audit/INITIAL_RISK_REGISTER.md" "Open Initial Risk Register"
  click DSY "https://github.com/blazingarrows1525/bazaro-propensity-engine/blob/master/docs/frontend/DESIGN_SYSTEM.md" "Open Design System"
  click OPN "https://github.com/blazingarrows1525/bazaro-propensity-engine/blob/master/docs/frontend/OPEN_ISSUES_AND_NEXT_STEPS.md" "Open Open issues and next steps"
  click ADR "https://github.com/blazingarrows1525/bazaro-propensity-engine/blob/master/docs/frontend/FRONTEND_ADR.md" "Open Frontend ADRs"
  click RDM "https://github.com/blazingarrows1525/bazaro-propensity-engine/blob/master/docs/knowledge-map/wiki/Project_README_introduction.md" "Open Project README wiki cluster"
  click PLY "https://github.com/blazingarrows1525/bazaro-propensity-engine/blob/master/apps/web/src/components/scoring/scoring-playground.tsx" "Open scoring-playground.tsx"
  click SRV "https://github.com/blazingarrows1525/bazaro-propensity-engine/blob/master/apps/web/src/lib/api/server.ts" "Open server.ts"
  click API "https://github.com/blazingarrows1525/bazaro-propensity-engine/blob/master/apps/web/src/components/shell/api-status.tsx" "Open api-status.tsx"
  click IDX "https://github.com/blazingarrows1525/bazaro-propensity-engine/blob/master/apps/web/src/lib/data/index.ts" "Open index.ts"
  click TA "https://github.com/blazingarrows1525/bazaro-propensity-engine/blob/master/apps/web/src/app/(workspace)/app/target-a/page.tsx" "Open target-a/page.tsx"
  click TB "https://github.com/blazingarrows1525/bazaro-propensity-engine/blob/master/apps/web/src/app/(workspace)/app/target-b/page.tsx" "Open target-b/page.tsx"
  click WEX "https://github.com/blazingarrows1525/bazaro-propensity-engine/blob/master/src/bazaro/webexport.py" "Open webexport.py"
  click CAN "https://github.com/blazingarrows1525/bazaro-propensity-engine/blob/master/scripts/build_canonical_db.py" "Open build_canonical_db.py"
  click FTR "https://github.com/blazingarrows1525/bazaro-propensity-engine/blob/master/scripts/build_features.py" "Open build_features.py"
  click GBM "https://github.com/blazingarrows1525/bazaro-propensity-engine/blob/master/scripts/train_gbm.py" "Open train_gbm.py"
  click TGB "https://github.com/blazingarrows1525/bazaro-propensity-engine/blob/master/scripts/build_target_b.py" "Open build_target_b.py"
  click UPL "https://github.com/blazingarrows1525/bazaro-propensity-engine/blob/master/scripts/train_uplift.py" "Open train_uplift.py"

  classDef doc fill:#e0e7ff,stroke:#4338ca,color:#0f172a
  classDef hub fill:#ffe4e6,stroke:#be123c,color:#0f172a
  classDef web fill:#ccfbf1,stroke:#0f766e,color:#0f172a
  classDef py fill:#fef3c7,stroke:#b45309,color:#0f172a
  class BUG,INV,RSK,DSY,OPN,ADR doc
  class RDM hub
  class PLY,SRV,API,IDX,TA,TB web
  class WEX,CAN,FTR,GBM,TGB,UPL py
```

[Graphify README](docs/knowledge-map/README.md) · [Cluster Wiki (94)](docs/knowledge-map/wiki/index.md) · [Graph Report](docs/knowledge-map/GRAPH_REPORT.md) · [Bug → Code → Test Map](docs/knowledge-map/README.md#every-bug-the-code-it-changed-and-the-test-that-guards-it) · [**Live interactive graph**](https://blazingarrows1525.github.io/bazaro-propensity-engine/graph.html) · [Live tree view](https://blazingarrows1525.github.io/bazaro-propensity-engine/GRAPH_TREE.html)

> **Why two views:** GitHub's README renderer strips `<script>`, `<iframe>` and `<canvas>` for security, so graphify's `graph.html` cannot run inside this page; opened from the file list, GitHub only shows its source. The full 1,706-node explorer is therefore published as a real page on [GitHub Pages](https://blazingarrows1525.github.io/bazaro-propensity-engine/) by [`.github/workflows/pages.yml`](.github/workflows/pages.yml), rebuilt from `docs/knowledge-map/` whenever it changes, with every node's source file and community linked back to this repository. The Mermaid map above is GitHub's own renderer, live inside the README.

<details>
<summary><b>Interactive cluster directory, God Nodes &amp; animated Graphify visuals</b> (click to expand)</summary>

<br/>

<table>
<tr>
<td width="44%" align="center" valign="top">
<a href="docs/knowledge-map/README.md">
<img src="docs/knowledge-map/knowledge-map.svg" alt="Graphify cluster ring: 36 largest of 94 clusters" width="380" />
</a>
<br/>
<sub><b>Cluster ring</b>: 36 largest of 94 communities (indigo = audit docs, teal = code, amber = mixed).</sub>
</td>
<td width="56%" valign="top">

**Top clusters &amp; wiki pages**

| Cluster | Nodes | Wiki page |
|---|--:|---|
| Web export &amp; legacy dashboard | 78 | [Web_export_and_legacy_dashboard.md](docs/knowledge-map/wiki/Web_export_and_legacy_dashboard.md) |
| Point-in-time features | 77 | [Point-in-time_features.md](docs/knowledge-map/wiki/Point-in-time_features.md) |
| Synthetic membership (Target B) | 76 | [Synthetic_membership_Target_B.md](docs/knowledge-map/wiki/Synthetic_membership_Target_B.md) |
| API proxy &amp; contract | 74 | [API_proxy_and_contract.md](docs/knowledge-map/wiki/API_proxy_and_contract.md) |
| App shell &amp; file inventory | 72 | [App_shell_and_file_inventory.md](docs/knowledge-map/wiki/App_shell_and_file_inventory.md) |
| Uplift study | 49 | [Uplift_study.md](docs/knowledge-map/wiki/Uplift_study.md) |
| Release checklist, Loop 10 review | 45 | [Release_checklist,_Loop_10_review.md](docs/knowledge-map/wiki/Release_checklist,_Loop_10_review.md) |
| Workspace analytics pages | 44 | [Workspace_analytics_pages.md](docs/knowledge-map/wiki/Workspace_analytics_pages.md) |

**Query locally with Graphify CLI**

```bash
graphify query "fail-closed public build" --graph docs/knowledge-map/graph.json
graphify path "BUG-01" "planner.tsx" --graph docs/knowledge-map/graph.json
```

</td>
</tr>
</table>

[![Animated Graphify Knowledge Graph preview](docs/knowledge-map/knowledge-map-live.gif)](https://blazingarrows1525.github.io/bazaro-propensity-engine/)

</details>

```mermaid
flowchart LR
  subgraph SRC["Indexed Corpus (commit f799164b)"]
    AUD["35 Frontend Audit Docs<br/>Phases 0–13 · ADRs · Guides"]
    RDM["Project README<br/>Bridge Hub (75 edges)"]
    COD["198 Code & Config Files<br/>Python · Next.js · Tests · CI"]
  end
  GRP["Graphify Knowledge Graph<br/>1,706 nodes · 3,967 links · 94 clusters"]
  subgraph OUT["docs/knowledge-map/"]
    README_G["Graphify README<br/>Mermaid maps & tables"]
    RNG["36-Cluster Ring<br/>knowledge-map.svg"]
    HTM["Live Interactive Graph<br/>GitHub Pages · graph.html · tree"]
    WIK["94 Wiki Pages & Report<br/>wiki/index.md · GRAPH_REPORT.md"]
  end
  AUD -->|"semantic extraction"| GRP
  RDM -->|"deep extraction + 846 cross-links"| GRP
  COD -->|"AST call & import graph"| GRP
  GRP --> README_G
  GRP --> RNG
  GRP --> HTM
  GRP --> WIK
  click README_G "https://github.com/blazingarrows1525/bazaro-propensity-engine/blob/master/docs/knowledge-map/README.md" "Open Graphify README"
  click RNG "https://github.com/blazingarrows1525/bazaro-propensity-engine/blob/master/docs/knowledge-map/knowledge-map.svg" "Open cluster ring SVG"
  click HTM "https://github.com/blazingarrows1525/bazaro-propensity-engine/blob/master/docs/knowledge-map/graph.html" "Open graph.html source"
  click WIK "https://github.com/blazingarrows1525/bazaro-propensity-engine/blob/master/docs/knowledge-map/wiki/index.md" "Open cluster wiki index"
  classDef src fill:#dbeafe,stroke:#1d4ed8,color:#0f172a
  classDef hub fill:#fef3c7,stroke:#b45309,color:#0f172a
  classDef out fill:#ede9fe,stroke:#6d28d9,color:#0f172a
  class AUD,RDM,COD src
  class GRP hub
  class README_G,RNG,HTM,WIK out
```

---
<!-- graphify-front:end -->

## The problem

Blanket promotions treat every basket the same. Most of the coupon budget goes to people who
would never use it, or who would have bought anyway.

## What Bazaro does

It answers two separate questions for a grocer, with deliberately different evidence:

| | **Target A: premium trade-up** | **Target B: Bazaro Plus membership** |
|---|---|---|
| The question | Will this household buy a private-label product in the promoted category within **30 days** of seeing a coupon? | Will this eligible non-member join Bazaro Plus within **90 days**? |
| The data | **REAL**: dunnhumby *The Complete Journey*, 2,500 US households, two years of baskets and campaigns | **SYNTHETIC**: a clearly labelled simulated programme built on the same real households |
| What it proves | The model ranks real buyers well, on data it never saw | The pipeline learns a planted behaviour; it is not evidence about real signups |

The two targets are scored, reported and shown separately. They are never combined.

## The proof (Target A, real data, out-of-time test)

Tested on **146,326** later coupon offers the model never saw during training or calibration. The base rate is 6.6%.

| What we measured | Brief target | Bazaro (calibrated LightGBM) | In plain words |
|---|:-:|:-:|---|
| PR-AUC ÷ base rate | ≥ 4× | **8.40×** | It finds likely buyers 8.4× better than picking at random |
| Top-decile lift | ≥ 3× | **6.43×** | The 10% of offers it ranks highest convert 6.4× as often as average |
| Calibration error (ECE) | ≤ 0.02 | **0.003** | A score of 30% means roughly 30 in 100 households act |

- **Budget focus:** contacting only the top 10% of scored offers would have reached **64%** of all the purchases that happened, at a **42%** hit rate (against 6.6% on average).
- **Stable over time:** across three campaign waves, lift stays between **5.9× and 6.5×**.
- **Beats a strong baseline:** a calibrated logistic regression scores 8.12× / 6.32× / 0.012, so LightGBM wins on all three.

## Why it can be trusted

| Promise | How it is kept |
|---|---|
| 🧾 **Real vs simulated is always visible** | Every Target B table, chart, API response and page carries a SYNTHETIC label. Target A uses real data only. |
| ⏱️ **No peeking at the future** | A feature at cut-off day *C* uses only days before *C*. Tests change every row on or after *C* and require identical features. |
| 📏 **Fair, time-ordered testing** | Chronological, purged splits. Calibration and early stopping never see the test fold. Every use of the test fold is logged in the model card. |
| 🔍 **Every score explains itself** | TreeSHAP shows which recent behaviour moved each score up or down. |
| 🎯 **Propensity is not uplift** | Scores rank who is likely to act; they do not claim a coupon causes it. The uplift study below shows the difference. |
| 🔒 **No licensed data leaks** | Raw data, the database, model files and household-level rows are never in git or Docker images. The public site shows aggregate results only (the owner's decision, 2026-11-29); preview builds withhold them. |

## How it works

```mermaid
flowchart LR
    A["🛒 Raw baskets<br/>real dunnhumby data"] --> B["✅ Validate<br/>12 tables, 23 checks"]
    B --> C["🧮 Point-in-time features<br/>62 per offer, leakage-audited"]
    C --> D["📈 Calibrated model<br/>LightGBM + isotonic"]
    D --> E["💬 Score + reasons<br/>FastAPI, TreeSHAP"]
    E --> F["🎯 Decide<br/>rank, then choose the cut-off"]
```

![System architecture](docs/architecture/architecture.png)

The browser talks only to the Next.js web app. Scoring requests go to the FastAPI service over a
private Docker network, and model files never leave the API container. (Diagram source:
[architecture.excalidraw](docs/architecture/architecture.excalidraw).)

<!-- knowledge-map:start -->
## Explore the project

| Start here | What you will find |
|---|---|
| **[Graphify Knowledge Map](#graphify-knowledge-map)** | Interactive Mermaid knowledge graph (pan, zoom, click nodes), cluster index, and animated preview |
| **[Knowledge map of the frontend audit](docs/knowledge-map/README.md)** | The audit, this README and the code as one linked graph: which bug changed which file, which test guards it, and where each decision, risk and follow-up is discussed |
| **[How the pieces connect](#how-the-pieces-connect)** | One diagram from the raw data to the public website |
| **[Every document, mapped](#every-document-mapped)** | All 128 hand-written documents in the repository, grouped by what they are for |
| **[Live demo](https://bazaro-propensity-engine-web.vercel.app)** | The public website: every result, chart, the campaign planner, explainability, and live scoring with both models on [`/app/scoring`](https://bazaro-propensity-engine-web.vercel.app/app/scoring) |

## How the pieces connect

```mermaid
flowchart LR
  subgraph DATA["Data"]
    RAW[("dunnhumby Complete Journey<br/>REAL · raw CSVs, gitignored")]
    X5[("X5 RetailHero<br/>separate real randomised test")]
  end
  subgraph PIPE["Pipeline (Docker tools profile, 13 steps)"]
    DB["Canonical database<br/>12 tables · 23 checks"]
    LA["Target A labels<br/>408,404 offers"]
    FA["62 point-in-time features<br/>leakage audit"]
    MA["Target A models<br/>logistic · LightGBM, calibrated"]
    GEN["Membership generator<br/>SYNTHETIC, fixed seed"]
    LB["Target B labels<br/>37 features"]
    MB["Target B models<br/>SYNTHETIC labels"]
    UP["Uplift study<br/>stretch goal"]
    REP["Committed aggregate reports<br/>and figures"]
    EDA["EDA aggregates<br/>no cell under 10 households"]
    EXP["Web data export<br/>allowlisted aggregates only"]
  end
  subgraph SERVE["Serving (Docker)"]
    API["Scoring API :8000<br/>checks the model manifest"]
    WEB["Next.js web app :3000<br/>server-side API proxy"]
    DASH["Streamlit dashboard :8501<br/>legacy"]
  end
  PUB["Public website on Vercel<br/>results shown · live scoring"]
  RAW --> DB --> LA --> FA --> MA
  DB --> GEN --> LB --> MB
  X5 --> UP
  MA --> REP
  MB --> REP
  UP --> REP
  REP --> EXP --> WEB
  RAW --> EDA
  FA --> EDA --> EXP
  MA -- model bundle --> API
  MB -- model bundle --> API
  API --> WEB
  API --> DASH
  REP --> DASH
  WEB -. same code, fail-closed build .-> PUB
  classDef real fill:#dbeafe,stroke:#1d4ed8,color:#0f172a
  classDef synth fill:#ede9fe,stroke:#6d28d9,color:#0f172a
  classDef serve fill:#dcfce7,stroke:#15803d,color:#0f172a
  classDef pub fill:#f1f5f9,stroke:#475569,color:#0f172a
  class RAW,X5,DB,LA,FA,MA,UP,EDA real
  class GEN,LB,MB synth
  class API,WEB,DASH serve
  class REP,EXP,PUB pub
```

Blue is real data, purple is SYNTHETIC (Target B only), green runs in Docker, grey is reports and
the public site. Every box is described in [the architecture document](docs/architecture/ARCHITECTURE.md);
the [knowledge map](docs/knowledge-map/README.md) links the frontend audit to the code it checked.
<!-- knowledge-map:end -->

## See it in one command

You need Docker Desktop.

```bash
docker compose up --build -d
```

| Open | What you get |
|---|---|
| http://localhost:3000 | The web app: landing page, methodology and analytics workspace |
| http://localhost:8000/docs | The scoring API (local only) |
| http://localhost:8501 | The legacy Streamlit dashboard, kept until the web app replaces it |

Live scoring needs the model bundles in `artifacts/models/`. They are gitignored, so build them
with the [pipeline](#reproduce-everything-from-raw-data). Without them every analytics page still
works and the app says that scoring is unavailable.

Ports taken? Pick others:

```bash
BAZARO_PORT=8010 BAZARO_DASHBOARD_PORT=8502 BAZARO_WEB_PORT=3010 docker compose up --build -d
```

Stop everything with `docker compose down`.

### A tour of the web app

![The landing page: the headline beside a shop shelf with twelve own-brand groceries in 3D](docs/frontend/redesign-v3/landing.webp)

![The campaign planner: the best list for each of 27 offers, scenario-estimated](docs/frontend/redesign-v3/planner.webp)

| Route | What it shows |
|---|---|
| `/` | The story in five steps (observe, validate, understand, estimate, decide), acted out by twelve own-brand groceries in a 3D shop: they stand, tip over and roll, and can be taken off the shelf and thrown; a still picture where the scene does not run |
| `/methodology` | The method in ten short answers, each with its exact rule folded below: definitions, time handling, calibration, limits |
| `/app/overview` | Both targets in separate labelled panels: one finding, one 3D chart and the goals of the brief for each, with live API status |
| `/app/data-exploration` | Shopping data (EDA): the shop in twelve KPIs, then eight questions, each answered by a headline and a large 3D chart to turn and tap, with 13 more plots folded below them; one department filter for everything, every value also in a table |
| `/app/target-a` | Own-brand model, Target A (REAL): the goals of the brief, the ranked list, campaign waves and the premium definitions as 3D charts; model comparison, PR curve and calibration one click below |
| `/app/campaign-planner` | Plan a campaign: choose one offer or all of them, move the cut-off and see how many historical purchases it would have reached (not causal); a scenario-estimated margin against contacting everyone, from values you set; and the best list for each of 27 offers |
| `/app/target-b` | Membership model, Target B (SYNTHETIC): who joins, when, and how well four models find them, as striped 3D charts; simulation design and integrity checks |
| `/app/explainability` | What drives a score: one score taken apart, then all of them together |
| `/app/scoring` | Try a score: send the model one set of numbers, through the FastAPI service locally, with the website's sealed copy of the models on the live site |
| `/app/data-quality` | Data checks: where the numbers come from, 23 checks, missing values and the clean tables |
| `/app/system` | System: API and model state, verified model versions, and the live API's addresses with a request you can send |

**Public demo:** https://bazaro-propensity-engine-web.vercel.app shows the full analytics: every
result and chart, the campaign planner, explainability and data quality. The owner published these
aggregate results on 2026-11-29 ([publication review](docs/frontend/PUBLICATION_PERMISSION_REVIEW.md)).
It also scores live: the website runs a sealed copy of both models on its server and returns exactly
the FastAPI service's answers (checked on 857 real rows; see
[live scoring](docs/frontend/PUBLICATION_PERMISSION_REVIEW.md#live-scoring-on-the-production-site-owners-decision-2026-11-29)). The withheld
public build still exists and runs locally with
`docker compose --profile public-preview up -d --build web-public` (port 3001). See the
[deployment runbook](docs/frontend/DEPLOYMENT_RUNBOOK.md) and the
[post-deployment audit](docs/frontend/POST_DEPLOYMENT_AUDIT.md).

## Answers to the hard questions

**"Is this real data, or a demo?"**
Target A is real: dunnhumby's *The Complete Journey*, 2,500 US households over two years. Target B
is simulated, because no public retail dataset records a membership programme and real membership
data will not be provided. It is labelled SYNTHETIC everywhere and its results are never presented
as evidence about real customers.

**"Did you test on data the model already saw?"**
No. The test fold is later in time than training and validation. Training rows are purged if
their outcome was not known before the next fold starts. Calibration uses the validation fold
only. Every look at the test fold is logged in the [model card](docs/model_card/MODEL_CARD_TARGET_A.md).

**"Will targeting the top scores increase sales?"**
Not necessarily, and Bazaro does not claim it. A high score means *likely to buy*, and many of
those households would buy anyway. Measuring what a coupon *adds* needs a controlled experiment.
The [uplift study](#beyond-propensity-uplift) shows this on a real randomised campaign.

**"Can I trust a score of 30%?"**
Yes, on this data. Scores are calibrated on held-out data, and the test calibration error is
0.003. Calibration does depend on recent data: at the earliest rolling origin the error is 0.0200,
just over the 0.02 limit, so it should be refreshed on recent campaign waves before reuse.

**"Why are Target B's numbers so much lower?"**
On purpose. Generator v2 stopped leaking real campaign exposures into the simulation, so the task
became honest and harder (PR-AUC ÷ base rate 1.78×, lift 2.21×). The claim is narrow: the pipeline
recovers the behavioural drivers the simulation planted.

**"Will it work on our customers?"**
The pipeline transfers; the numbers do not. The data come from a US grocer (relative days, US
dollars), and 97.6% of the Target A test fold is one campaign type. Retrain and re-evaluate on your
own data first.

**"Is customer data safe?"**
No raw data, database or model file is committed, and no licensed data is baked into images. The two
50-row samples keyed by real household IDs are kept out of the repository since 2026-11-29 (local and
git-ignored; older commits still contain them) ([data exposure audit](docs/frontend/audit/DATA_EXPOSURE_AUDIT.md), R-01). The web app reads only an allowlisted
aggregate export. The public build is checked automatically for any data-derived value before it
ships. See the [DPDP governance note](docs/governance/DPDP_GOVERNANCE_NOTE.md).

**"What would it take to go to production?"**
Authentication, per-user rate limits, a licence decision and, for the FastAPI service, private artifact
hosting. The live demo already scores publicly (owner's decision, 2026-11-29) with request caps but no
authentication; the FastAPI service and the dashboard are local prototypes.

## Full results

Version 2.0, rebuilt in Docker on 2026-11-22 (half-open 30-day label window, purged split,
synthetic-offer generator v2). v1.1 results are archived in `reports/archive/v1.1_2026-11-21/`.

**Target A** (REAL, out-of-time test fold, 146,326 offers, base rate 6.6%)

| Model | PR-AUC ÷ base rate | Top-decile lift | ECE |
|---|--:|--:|--:|
| Brief target | ≥ 4× | ≥ 3× | ≤ 0.02 |
| Logistic regression, calibrated | 8.12× | 6.32× | 0.012 |
| **LightGBM, calibrated** | **8.40×** | **6.43×** | **0.003** |

The official label is a private-label (store-brand) purchase. Price-based definitions B and C were
compared on the validation fold only, and the choice of official definition awaits owner and mentor
approval (D-23).

**Target B** (SYNTHETIC labels, test fold 2,483 rows, base rate 7.1%)

| Model | PR-AUC ÷ base rate | Top-decile lift | ECE |
|---|--:|--:|--:|
| Rule: rank by 90-day spend | 1.42× | 1.70× | n/a |
| Logistic regression, calibrated | 1.44× | 2.27× | 0.029 |
| **LightGBM, calibrated** | **1.78×** | **2.21×** | **0.010** |

Scores fell from v1 (2.52×, lift 3.55×) because generator v2 no longer uses real campaign
exposures, which the model could see as a feature.

## Beyond propensity: uplift

Propensity says who will buy, not whom a campaign changes. On X5 RetailHero, a separate real
randomised SMS campaign that is never joined to dunnhumby, an uplift model found the people the SMS
actually moved: **+8.1 points** in its top 30%, against **+3.3** on average. Ranking by propensity
alone did no better than random. Details: [UPLIFT_MODULE.md](docs/uplift/UPLIFT_MODULE.md).

## Reproduce everything from raw data

The dunnhumby data cannot be redistributed. Download it and place it as described in
[data/raw/README.md](data/raw/README.md). Then rebuild and test everything **in Docker** (the
`tools` profile mounts your checkout; raw data is mounted read-only and never copied into an image):

```bash
docker compose --profile tools build
```

```bash
docker compose --profile tools run --rm pipeline
```

```bash
docker compose --profile tools run --rm tests
```

The pipeline runs thirteen steps in order and stops at the first failure:

| Step | Command | Output |
|---|---|---|
| 1. Canonical database | `python -I scripts/build_canonical_db.py` | 12 tables, 23 integrity checks |
| 2. Target A labels | `python -I scripts/build_target_a_labels.py "<path to the dunnhumby CSV folder>"` | 408,404 labelled offers |
| 3. Target A features | `python -I scripts/build_features.py` | 62 point-in-time features, leakage audit |
| 4. Baselines | `python -I scripts/train_baselines.py` | dummy and logistic models |
| 5. LightGBM | `python -I scripts/train_gbm.py` | calibrated model bundle |
| 6. Explanations | `python -I scripts/explain_model.py` | figures, SHAP |
| 7. One curve per offer | `python -I scripts/evaluate_offers.py` | the test fold ranked inside each of 27 offered categories |
| 8. Rolling origin | `python -I scripts/rolling_origin_target_a.py` | results by campaign wave |
| 9. Premium definitions | `python -I scripts/premium_tier_sensitivity.py` | definitions A, B and C compared (validation fold only) |
| 10. Target B data | `python -I scripts/build_target_b.py` | synthetic membership and offers, labels, features, checks |
| 11. Target B models | `python -I scripts/train_target_b.py` | calibrated model bundle |
| 12. EDA dashboard data | `python -I scripts/build_eda_cube.py "<path to the dunnhumby CSV folder>"` | `reports/eda/eda_dashboard.json`: the EDA page's aggregates |
| 13. Web data export | `python -I scripts/export_web_data.py` | allowlisted aggregate JSON for the web app |

Run any single step inside the same container, for example
`docker compose --profile tools run --rm pipeline python -I scripts/train_gbm.py`. The optional
uplift study needs the X5 files (see [data/raw/README.md](data/raw/README.md)); run
`python -I scripts/build_x5_features.py`, then `python -I scripts/train_uplift.py`.

Then start the services and check them against the models you built:

```bash
docker compose up -d --build
```

```bash
docker compose --profile tools run --rm pipeline python -I scripts/smoke_test_api.py --url http://host.docker.internal:8000
```

### Tests

The Python suite covers leakage, label boundaries, the purged split, premium classification, the
synthetic generator and its integrity checks, models, the API and its model manifest, the web
export's privacy rules, the API contract and every dashboard page. The whole official verification
is one command: it builds every image from the current commit, refuses stale ones, and runs every
suite below plus the API fault scenarios and an audit that no image holds household rows, model
bundles or secrets:

```bash
bash scripts/docker/verify.sh   # on Windows, from Git Bash
```

The web app's suites on their own:

```bash
docker compose --profile tools run --rm web-tests   # ESLint, TypeScript, Vitest
```

```bash
docker compose --profile tools run --rm web-e2e     # Playwright, axe accessibility, responsive screenshots
```

## Limitations

- The data come from a US grocer with relative days and US dollars: the pipeline transfers to Bazaro, the numbers do not.
- 97.6% of the Target A test fold is one TypeA campaign wave, so the results say little about other campaign types.
- Target B is simulated. Its metrics describe the simulation, not real customers.
- The API and dashboard are local prototypes with no authentication. The live site scores publicly (owner's decision, 2026-11-29) with request caps but no authentication or per-user rate limit, and without written permission to host the models.

## Repository layout

| Path | Contents |
|---|---|
| `src/bazaro/` | Python package: `db` canonical layer, `labels`, `features`, `synthetic`, `models`, `evaluation`, `api`, `dashboard`, `webexport` |
| `apps/web/` | Next.js web app: landing page, methodology, analytics workspace, server-side API proxy |
| `scripts/` | Pipeline steps, smoke test, diagram generator |
| `tests/` | Unit, property, leakage, API and dashboard tests |
| `docs/` | Model cards, data dictionary, schema, specs, decisions, governance |
| `reports/` | Committed aggregate results, figures and data-quality report |
| `Dockerfile`, `Dockerfile.dashboard`, `Dockerfile.web`, `Dockerfile.pipeline`, `docker-compose.yml` | API, legacy dashboard, web app, and the tools image for the pipeline and tests |

## Documentation

- **Model cards:** [Target A](docs/model_card/MODEL_CARD_TARGET_A.md), [Target B](docs/model_card/MODEL_CARD_TARGET_B.md)
- **Architecture:** [ARCHITECTURE.md](docs/architecture/ARCHITECTURE.md), [canonical schema](docs/architecture/CANONICAL_SCHEMA.md), [ER diagram](docs/architecture/ER_DIAGRAM.md)
- **Data:** [data dictionary](docs/data_dictionary/DATA_DICTIONARY.md), [feature dictionary](docs/features/FEATURE_DICTIONARY.md), [synthetic Target B assumptions](docs/synthetic/TARGET_B_SYNTHETIC_ASSUMPTIONS.md)
- **Labels:** [Target A spec](docs/features/TARGET_A_LABEL_SPEC.md), [Target B spec](docs/features/TARGET_B_LABEL_SPEC.md)
- **Serving:** [API](docs/api/API.md), [web app architecture](docs/frontend/IMPLEMENTATION_ARCHITECTURE.md), [design system](docs/frontend/DESIGN_SYSTEM.md), [redesign V3 art direction](docs/frontend/redesign-v3/ART_DIRECTION_V3.md) and [audit](docs/frontend/redesign-v3/AUDIT.md), [deployment runbook](docs/frontend/DEPLOYMENT_RUNBOOK.md), [legacy dashboard](docs/dashboard/DASHBOARD.md)
- **Governance:** [DPDP note](docs/governance/DPDP_GOVERNANCE_NOTE.md), [decision log](docs/project/DECISION_LOG.md), [progress](docs/project/PROJECT_PROGRESS.md), [deliverables audit](docs/project/DELIVERABLES_AUDIT_2026-12-22.md)
- **Uplift:** [X5 RetailHero study](docs/uplift/UPLIFT_MODULE.md)
- **Pitching:** [QA report](reports/qa/QA_REPORT.md), [final deck and demo script](docs/presentations/README.md)

<!-- knowledge-map:start -->
## Every document, mapped

All 128 hand-written Markdown documents in the repository, grouped by what they are for. Open a group to see its documents. The knowledge map's generated wiki pages are listed in [its own index](docs/knowledge-map/wiki/index.md).

```mermaid
flowchart LR
  G0["Start here<br/>7 documents"]
  G1["Architecture, data and API<br/>7 documents"]
  G2["Data sourcing and analysis<br/>8 documents"]
  G3["Labels, features and models<br/>9 documents"]
  G4["Results and quality reports<br/>12 documents"]
  G5["Frontend: design, build and deployment<br/>19 documents"]
  G6["Frontend audit (2026-11-26)<br/>18 documents"]
  G7["Project management and governance<br/>13 documents"]
  G8["Background and archive<br/>11 documents"]
  G9["Frontend: Signal Studio upgrade<br/>20 documents"]
  G0 --> G1 --> G2 --> G3 --> G4
  G1 --> G5 --> G6
  G5 --> G9
  G4 --> G6
  G7 -.-> G0
  G8 -.-> G3
```

<details><summary><b>Start here</b> (7)</summary>

| Document | What it is |
|---|---|
| [README.md](README.md) | Bazaro Propensity Engine |
| [README.md](docs/README.md) | Documentation: where to start |
| [README.md](docs/knowledge-map/README.md) | Knowledge map of the frontend audit |
| [DEMO_SCRIPT.md](docs/presentations/DEMO_SCRIPT.md) | Demo script (about 10 minutes) |
| [README.md](docs/presentations/README.md) | Final presentation |
| [OWNER_BRIEFING.md](docs/project/OWNER_BRIEFING.md) | OWNER BRIEFING — understand your project (plain English) |
| [PROJECT_REQUIREMENTS.md](docs/project/PROJECT_REQUIREMENTS.md) | PROJECT REQUIREMENTS — Bazaro Premium Trade-Up & Membership Propensity Engine |

</details>

<details><summary><b>Architecture, data and API</b> (7)</summary>

| Document | What it is |
|---|---|
| [README.md](data/raw/README.md) | data/raw — immutable raw sources |
| [API.md](docs/api/API.md) | Bazaro scoring API |
| [ARCHITECTURE.md](docs/architecture/ARCHITECTURE.md) | System architecture |
| [CANONICAL_SCHEMA.md](docs/architecture/CANONICAL_SCHEMA.md) | CANONICAL SCHEMA — Bazaro model (grounded in real dunnhumby fields) |
| [ER_DIAGRAM.md](docs/architecture/ER_DIAGRAM.md) | ER DIAGRAM — Bazaro canonical model (dunnhumby-grounded) |
| [DASHBOARD.md](docs/dashboard/DASHBOARD.md) | Bazaro dashboard (legacy Streamlit) |
| [DATA_DICTIONARY.md](docs/data_dictionary/DATA_DICTIONARY.md) | DATA DICTIONARY — Bazaro canonical model (dunnhumby-grounded) |

</details>

<details><summary><b>Data sourcing and analysis</b> (8)</summary>

| Document | What it is |
|---|---|
| [EDA_FINDINGS.md](docs/analysis/EDA_FINDINGS.md) | EDA FINDINGS — dunnhumby Complete Journey (real data) |
| [DATASET_COMPARISON_MATRIX.md](docs/data_sourcing/DATASET_COMPARISON_MATRIX.md) | DATASET COMPARISON MATRIX — Day 1 |
| [DATASET_FEASIBILITY_VERDICT.md](docs/data_sourcing/DATASET_FEASIBILITY_VERDICT.md) | DATASET FEASIBILITY VERDICT — decisive recommendation before build |
| [DATASET_SHORTLIST.md](docs/data_sourcing/DATASET_SHORTLIST.md) | DATASET SHORTLIST, SCORING & RECOMMENDATION — Day 1 |
| [DATA_STUDY_DUNNHUMBY.md](docs/data_sourcing/DATA_STUDY_DUNNHUMBY.md) | DATA STUDY — dunnhumby "The Complete Journey" (REAL data, primary dataset) |
| [INTERNET_WIDE_SEARCH_LOG.md](docs/data_sourcing/INTERNET_WIDE_SEARCH_LOG.md) | INTERNET-WIDE DATASET SEARCH LOG — Day 1 |
| [MENTOR_DATASET_REQUEST.md](docs/data_sourcing/MENTOR_DATASET_REQUEST.md) | MENTOR DATASET REQUEST (DRAFT) — Target B membership labels |
| [uci_online_retail_ii_profile.md](reports/profiling/uci_online_retail_ii_profile.md) | UCI Online Retail II — raw profile (Day 1 bring-up) |

</details>

<details><summary><b>Labels, features and models</b> (9)</summary>

| Document | What it is |
|---|---|
| [FEATURE_DICTIONARY.md](docs/features/FEATURE_DICTIONARY.md) | TARGET A — POINT-IN-TIME FEATURE DICTIONARY |
| [TARGET_A_LABEL_SPEC.md](docs/features/TARGET_A_LABEL_SPEC.md) | TARGET A — LABEL CONSTRUCTION SPEC (premium trade-up ≤30 days after coupon) |
| [TARGET_B_LABEL_SPEC.md](docs/features/TARGET_B_LABEL_SPEC.md) | Target B label specification — Bazaro Plus signup within 90 days (SYNTHETIC) |
| [MODEL_CARD_TARGET_A.md](docs/model_card/MODEL_CARD_TARGET_A.md) | MODEL CARD — Target A: Premium Trade-Up Propensity |
| [MODEL_CARD_TARGET_B.md](docs/model_card/MODEL_CARD_TARGET_B.md) | MODEL CARD — Target B: Bazaro Plus membership propensity (SYNTHETIC labels) |
| [BASELINE_MODELS.md](docs/models/BASELINE_MODELS.md) | TARGET A — BASELINE MODELS (Day 12) |
| [GBM_MODEL.md](docs/models/GBM_MODEL.md) | TARGET A — GRADIENT-BOOSTED MODEL (Day 13) |
| [TARGET_B_SYNTHETIC_ASSUMPTIONS.md](docs/synthetic/TARGET_B_SYNTHETIC_ASSUMPTIONS.md) | Target B — synthetic membership: assumptions, provenance and data dictionary |
| [UPLIFT_MODULE.md](docs/uplift/UPLIFT_MODULE.md) | Uplift module (stretch goal): who does a campaign actually move? |

</details>

<details><summary><b>Results and quality reports</b> (12)</summary>

| Document | What it is |
|---|---|
| [cleaning_report.md](reports/data_quality/cleaning_report.md) | Data Cleaning & Validation Report |
| [baseline_report.md](reports/evaluation/baseline_report.md) | Target A — Baseline Models (Day 12) |
| [gbm_report.md](reports/evaluation/gbm_report.md) | Target A — LightGBM vs Baselines (Day 13) |
| [model_evaluation.md](reports/evaluation/model_evaluation.md) | Target A — Model Evaluation & Explanations (Day 14) |
| [offers_by_category.md](reports/evaluation/offers_by_category.md) | Target A — ranking inside each offered category |
| [premium_tier_sensitivity.md](reports/evaluation/premium_tier_sensitivity.md) | Target A — premium definition comparison (real data) |
| [rolling_origin_target_a.md](reports/evaluation/rolling_origin_target_a.md) | Target A — rolling-origin check (real data) |
| [target_b_report.md](reports/evaluation/target_b_report.md) | Target B — model evaluation (SYNTHETIC labels) |
| [feature_report.md](reports/features/feature_report.md) | Target A — Point-in-Time Feature Report |
| [LIGHTHOUSE_SUMMARY.md](reports/frontend/LIGHTHOUSE_SUMMARY.md) | Lighthouse lab results (2026-11-23) — archived |
| [QA_REPORT.md](reports/qa/QA_REPORT.md) | Final integration and QA (Day 20) |
| [target_b_build_report.md](reports/synthetic/target_b_build_report.md) | Target B build report (SYNTHETIC membership) |
| [uplift_report.md](reports/uplift/uplift_report.md) | Uplift stretch goal — X5 RetailHero (real randomised SMS campaign) |

</details>

<details><summary><b>Frontend: design, build and deployment</b> (19)</summary>

| Document | What it is |
|---|---|
| [README.md](docs/frontend/README.md) | Frontend documents: where to start |
| [DEPLOYMENT_COMPARISON.md](docs/frontend/DEPLOYMENT_COMPARISON.md) | Deployment comparison |
| [DEPLOYMENT_DECISIONS.md](docs/frontend/DEPLOYMENT_DECISIONS.md) | Deployment decisions: public website on Vercel |
| [DEPLOYMENT_RUNBOOK.md](docs/frontend/DEPLOYMENT_RUNBOOK.md) | Deployment runbook |
| [DESIGN_SYSTEM.md](docs/frontend/DESIGN_SYSTEM.md) | Design system |
| [ART_DIRECTION_V3.md](docs/frontend/redesign-v3/ART_DIRECTION_V3.md) | Art direction V3: Own label |
| [AUDIT.md](docs/frontend/redesign-v3/AUDIT.md) | Front-end audit and redesign V3 |
| [FRONTEND_ADR.md](docs/frontend/FRONTEND_ADR.md) | Frontend architecture decision records |
| [FRONTEND_ARCHITECTURE.md](docs/frontend/FRONTEND_ARCHITECTURE.md) | Frontend architecture (proposal for review) |
| [FRONTEND_IMPLEMENTATION_PROGRESS.md](docs/frontend/FRONTEND_IMPLEMENTATION_PROGRESS.md) | Frontend implementation progress |
| [FRONTEND_REPOSITORY_AUDIT.md](docs/frontend/FRONTEND_REPOSITORY_AUDIT.md) | Frontend repository audit (Loop 0, read-only) |
| [IMPLEMENTATION_ARCHITECTURE.md](docs/frontend/IMPLEMENTATION_ARCHITECTURE.md) | Implementation architecture |
| [IMPLEMENTATION_START_AUDIT.md](docs/frontend/IMPLEMENTATION_START_AUDIT.md) | Implementation start audit (Loop 0) |
| [POST_DEPLOYMENT_AUDIT.md](docs/frontend/POST_DEPLOYMENT_AUDIT.md) | Post-deployment audit: public website on Vercel |
| [POST_IMPLEMENTATION_AUDIT.md](docs/frontend/POST_IMPLEMENTATION_AUDIT.md) | Post-implementation audit (Loop 10) |
| [PUBLICATION_PERMISSION_REVIEW.md](docs/frontend/PUBLICATION_PERMISSION_REVIEW.md) | Publication permission review: dataset-derived results |
| [RELEASE_CHECKLIST.md](docs/frontend/RELEASE_CHECKLIST.md) | Release checklist — web app v1 (local Docker) |
| [REMAINING_IMPROVEMENTS.md](docs/frontend/REMAINING_IMPROVEMENTS.md) | Remaining improvements |
| [RESEARCH_AND_TECH_DECISIONS.md](docs/frontend/RESEARCH_AND_TECH_DECISIONS.md) | Research and technology decisions (Loop 1) |
| [VISUAL_DIRECTION.md](docs/frontend/VISUAL_DIRECTION.md) | Visual direction (proposal for review) |
| [VISUAL_QA_AUDIT.md](docs/frontend/audit/VISUAL_QA_AUDIT.md) | Visual QA audit (Loop 8, the brief's LOOP 9) |

</details>

<details><summary><b>Frontend: Signal Studio upgrade (3D landing)</b> (20)</summary>

| Document | What it is |
|---|---|
| [POST_IMPLEMENTATION_AUDIT.md](docs/frontend/visual-upgrade/POST_IMPLEMENTATION_AUDIT.md) | Post-implementation audit — Signal Studio upgrade (Loop 9, the brief's LOOP 10) |
| [IMPLEMENTATION_PLAN.md](docs/frontend/visual-upgrade/IMPLEMENTATION_PLAN.md) | Implementation plan — Signal Studio upgrade (as built) |
| [BUG_FIX_REGISTER.md](docs/frontend/visual-upgrade/BUG_FIX_REGISTER.md) | Bug-fix register — Signal Studio upgrade |
| [REMAINING_IMPROVEMENTS.md](docs/frontend/visual-upgrade/REMAINING_IMPROVEMENTS.md) | Remaining improvements — Signal Studio upgrade |
| [TEST_PLAN.md](docs/frontend/visual-upgrade/TEST_PLAN.md) | Test plan — Signal Studio upgrade |
| [PERFORMANCE_BUDGET.md](docs/frontend/visual-upgrade/PERFORMANCE_BUDGET.md) | Performance budget — Signal Studio upgrade |
| [ACCESSIBILITY_PLAN.md](docs/frontend/visual-upgrade/ACCESSIBILITY_PLAN.md) | Accessibility plan — Signal Studio upgrade |
| [ASSET_REGISTER.md](docs/frontend/visual-upgrade/ASSET_REGISTER.md) | Asset register — Signal Studio upgrade |
| [SCREENSHOT_INDEX.md](docs/frontend/visual-upgrade/SCREENSHOT_INDEX.md) | Screenshot index — Signal Studio upgrade |
| [DEMO_SCRIPT.md](docs/frontend/visual-upgrade/DEMO_SCRIPT.md) | Demo script — Signal Studio upgrade (about 8 minutes) |
| [DESIGN_DECISIONS.md](docs/frontend/visual-upgrade/DESIGN_DECISIONS.md) | Design decisions (Loop 1) |
| [ART_DIRECTION.md](docs/frontend/visual-upgrade/ART_DIRECTION.md) | Art direction: Bazaro Signal Studio (Loop 1) |
| [3D_SCENE_STORYBOARD.md](docs/frontend/visual-upgrade/3D_SCENE_STORYBOARD.md) | 3D scene storyboard: Signal Observatory (Loop 1) |
| [SCROLL_STORYBOARD.md](docs/frontend/visual-upgrade/SCROLL_STORYBOARD.md) | Scroll storyboard: the landing page as five chapters (Loop 1) |
| [INTERACTION_MATRIX.md](docs/frontend/visual-upgrade/INTERACTION_MATRIX.md) | Interaction matrix (Loop 0 baseline and target) |
| [DESIGN_CONCEPTS.md](docs/frontend/visual-upgrade/DESIGN_CONCEPTS.md) | Design concepts (Loop 0 proposal, for review) |
| [REFERENCE_RESEARCH.md](docs/frontend/visual-upgrade/REFERENCE_RESEARCH.md) | Reference research (Loop 0) |
| [BASELINE_AUDIT.md](docs/frontend/visual-upgrade/BASELINE_AUDIT.md) | Baseline audit: Loop 0 of the 3D visual upgrade |
| [INITIAL_VISUAL_GAP_REGISTER.md](docs/frontend/visual-upgrade/INITIAL_VISUAL_GAP_REGISTER.md) | Initial visual gap register (Loop 0) |
| [ROUTE_AND_COMPONENT_INVENTORY.md](docs/frontend/visual-upgrade/ROUTE_AND_COMPONENT_INVENTORY.md) | Route and component inventory (Loop 0) |

</details>

<details><summary><b>Frontend audit (2026-11-26)</b> (18)</summary>

| Document | What it is |
|---|---|
| [BAZARO_DEMO_SCRIPT.md](docs/frontend/BAZARO_DEMO_SCRIPT.md) | Bazaro 7-minute demo script (also as PDF) |
| [BAZARO_FRONTEND_GUIDE.md](docs/frontend/BAZARO_FRONTEND_GUIDE.md) | Bazaro frontend and system walkthrough guide (also as PDF) |
| [BUG_FIX_REGISTER.md](docs/frontend/BUG_FIX_REGISTER.md) | Bug-fix register: frontend audit 2026-11-26 |
| [FINAL_VERIFICATION_MATRIX.md](docs/frontend/FINAL_VERIFICATION_MATRIX.md) | Final verification matrix |
| [FRONTEND_AUDIT_SUMMARY.md](docs/frontend/FRONTEND_AUDIT_SUMMARY.md) | Frontend audit summary (2026-11-26) |
| [OPEN_ISSUES_AND_NEXT_STEPS.md](docs/frontend/OPEN_ISSUES_AND_NEXT_STEPS.md) | Open issues and next steps |
| [POST_FIX_INDEPENDENT_AUDIT.md](docs/frontend/POST_FIX_INDEPENDENT_AUDIT.md) | Post-fix independent audit (Phase 13) |
| [ACCESSIBILITY_AUDIT.md](docs/frontend/audit/ACCESSIBILITY_AUDIT.md) | Accessibility audit (Phase 4) |
| [DATA_EXPOSURE_AUDIT.md](docs/frontend/audit/DATA_EXPOSURE_AUDIT.md) | Data exposure audit (Phases 6 and 7) |
| [DEPENDENCY_AUDIT.md](docs/frontend/audit/DEPENDENCY_AUDIT.md) | Dependency audit (Phase 7.2) |
| [DESIGN_RECOMMENDATIONS.md](docs/frontend/audit/DESIGN_RECOMMENDATIONS.md) | Design recommendations (Phase 3) |
| [FRONTEND_FILE_INVENTORY.md](docs/frontend/audit/FRONTEND_FILE_INVENTORY.md) | Frontend inventory and architecture map (Phase 1) |
| [FRONTEND_RESEARCH_LEDGER.md](docs/frontend/audit/FRONTEND_RESEARCH_LEDGER.md) | Frontend research ledger |
| [INITIAL_RISK_REGISTER.md](docs/frontend/audit/INITIAL_RISK_REGISTER.md) | Initial risk and issue register (Phases 0–2) |
| [PERFORMANCE_AUDIT.md](docs/frontend/audit/PERFORMANCE_AUDIT.md) | Performance and 3D audit (Phase 5) |
| [REPOSITORY_BASELINE.md](docs/frontend/audit/REPOSITORY_BASELINE.md) | Repository baseline (Phase 0) |
| [RESILIENCE_TEST_REPORT.md](docs/frontend/audit/RESILIENCE_TEST_REPORT.md) | Resilience and failure-injection report (Phase 8) |
| [SECURITY_AUDIT.md](docs/frontend/audit/SECURITY_AUDIT.md) | Security audit: frontend and BFF (Phase 7) |

</details>

<details><summary><b>Project management and governance</b> (13)</summary>

| Document | What it is |
|---|---|
| [DPDP_GOVERNANCE_NOTE.md](docs/governance/DPDP_GOVERNANCE_NOTE.md) | Data protection note — Digital Personal Data Protection Act, 2023 (DPDP) |
| [BLOCKER_REGISTER.md](docs/project/BLOCKER_REGISTER.md) | BLOCKER REGISTER |
| [DAILY_PROGRESS_LOG.md](docs/project/DAILY_PROGRESS_LOG.md) | DAILY PROGRESS LOG |
| [DATA_COLLECTION_AND_EXPLORATION.md](docs/project/DATA_COLLECTION_AND_EXPLORATION.md) | Data Collection & Exploration — Complete Study Guide |
| [DECISION_LOG.md](docs/project/DECISION_LOG.md) | DECISION LOG |
| [ENVIRONMENT_AND_CAPABILITIES.md](docs/project/ENVIRONMENT_AND_CAPABILITIES.md) | ENVIRONMENT & CAPABILITIES REPORT — Day 1 |
| [IMPLEMENTATION_BACKLOG.md](docs/project/IMPLEMENTATION_BACKLOG.md) | Implementation backlog (2026-11-21) |
| [MENTOR_FEEDBACK_TRACEABILITY.md](docs/project/MENTOR_FEEDBACK_TRACEABILITY.md) | Mentor feedback traceability (2026-11-21, read-only audit) |
| [PROJECT_PROGRESS.md](docs/project/PROJECT_PROGRESS.md) | PROJECT PROGRESS TRACKER — Bazaro Propensity Engine |
| [DELIVERABLES_AUDIT_2026-12-22.md](docs/project/DELIVERABLES_AUDIT_2026-12-22.md) | Deliverables audit against the mentor's brief (2026-12-22) |
| [REPOSITORY_AUDIT.md](docs/project/REPOSITORY_AUDIT.md) | Repository audit — read-only (2026-11-21) |
| [RISK_REGISTER.md](docs/project/RISK_REGISTER.md) | RISK REGISTER |
| [SPRINT_PLAN.md](docs/project/SPRINT_PLAN.md) | SPRINT PLAN — Bazaro Propensity Engine (21-day accelerated execution) |
| [TECHNICAL_RISK_REGISTER.md](docs/project/TECHNICAL_RISK_REGISTER.md) | Technical risk register (2026-11-21) |

</details>

<details><summary><b>Background and archive</b> (11)</summary>

| Document | What it is |
|---|---|
| [Bazaro_Claude_Code_Master_Prompt_Internet_Wide_Dataset_Research.md](references/Bazaro_Claude_Code_Master_Prompt_Internet_Wide_Dataset_Research.md) | BAZARO — PREMIUM TRADE-UP & MEMBERSHIP PROPENSITY ENGINE |
| [README.md](reports/archive/v1.1_2026-11-21/README.md) | Archived results — v1.1 (2026-11-21) |
| [cleaning_report.md](reports/archive/v1.1_2026-11-21/data_quality/cleaning_report.md) | Data Cleaning & Validation Report |
| [baseline_report.md](reports/archive/v1.1_2026-11-21/evaluation/baseline_report.md) | Target A — Baseline Models (Day 12) |
| [gbm_report.md](reports/archive/v1.1_2026-11-21/evaluation/gbm_report.md) | Target A — LightGBM vs Baselines (Day 13) |
| [model_evaluation.md](reports/archive/v1.1_2026-11-21/evaluation/model_evaluation.md) | Target A — Model Evaluation & Explanations (Day 14) |
| [premium_tier_sensitivity.md](reports/archive/v1.1_2026-11-21/evaluation/premium_tier_sensitivity.md) | Target A — premium definition sensitivity (real data) |
| [rolling_origin_target_a.md](reports/archive/v1.1_2026-11-21/evaluation/rolling_origin_target_a.md) | Target A — rolling-origin check (real data) |
| [target_b_report.md](reports/archive/v1.1_2026-11-21/evaluation/target_b_report.md) | Target B — model evaluation (SYNTHETIC labels) |
| [feature_report.md](reports/archive/v1.1_2026-11-21/features/feature_report.md) | Target A — Point-in-Time Feature Report |
| [target_b_build_report.md](reports/archive/v1.1_2026-11-21/synthetic/target_b_build_report.md) | Target B build report (SYNTHETIC membership) |

</details>

## The frontend audit as a knowledge map

The map is introduced [at the top of this page](#graphify-knowledge-map) (see also [Explore the project](#explore-the-project)). Its parts:

- [Knowledge map page](docs/knowledge-map/README.md): the diagrams, what each cluster holds, and how to explore the graph
- [Animated preview](docs/knowledge-map/knowledge-map-live.gif) & [static network preview](docs/knowledge-map/knowledge-map-network.png): `graph.html`-style overview of all 1,706 nodes, 3,967 links, and top hubs
- [Cluster ring overview](docs/knowledge-map/knowledge-map.svg): the 36 largest of 94 communities
- [Wiki](docs/knowledge-map/wiki/index.md): one page per cluster, linked to its sources
- [Graph report](docs/knowledge-map/GRAPH_REPORT.md): hubs, surprising links and open questions
- [Interactive HTML graph](docs/knowledge-map/graph.html): download and open in a browser (GitHub shows HTML as source)
<!-- knowledge-map:end -->

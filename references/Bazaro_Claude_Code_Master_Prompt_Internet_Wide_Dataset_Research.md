# BAZARO — PREMIUM TRADE-UP & MEMBERSHIP PROPENSITY ENGINE
## Claude Code Master Execution Prompt

**21-Day Research, Dataset Acquisition, Data Engineering, Machine Learning, MLOps and Business Intelligence Sprint**

- **Sprint start:** Thursday, 12 November 2026
- **First mandatory checkpoint:** Friday, 13 November 2026
- **Sprint target completion:** Wednesday, 2 December 2026
- **Primary environment:** Claude Code
- **Primary language:** Python
- **Project type:** Data Science and Data Analytics training project

---

# HOW TO USE THIS FILE

1. Create a project directory, for example `Bazaro-Propensity-Engine/`.
2. Put the original project PDF, Propel timeline brochure and prompt-framework infographic in a `references/` directory.
3. Open the project directory in your terminal and launch Claude Code from that directory.
4. Paste **Part I — Master Execution Prompt** into Claude Code.
5. Let Claude inspect the workspace and confirm that it has read the project references.
6. Then paste **Part II — Day 1 Kickoff Prompt** to begin dataset discovery.
7. Review and approve the dataset decision before allowing downstream modelling work.

**Important:** This prompt asks Claude Code to conduct broad internet research across Kaggle, GitHub, academic repositories, government portals, dataset registries, cloud catalogues and original provider websites. The actual breadth of search depends on the web/search/browser tools and network permissions configured in the Claude Code environment. Claude must inspect its available tools first, use the available search and official platform interfaces, disclose inaccessible channels, and never pretend it has crawled the entire internet. If web search is not available, it must tell me exactly what capability is missing and produce a manual search plan rather than invent findings.

The `/mnt/data/` paths used in the ChatGPT environment may not exist in a separate local Claude Code installation. Claude Code must inspect the actual local `references/` directory and use whichever filenames are present.

---

# PART I — MASTER EXECUTION PROMPT

# 1. ROLE, RESPONSIBILITY AND EXPECTATIONS

## 1.1 Your assigned role

Act as a complete senior technical project team. You must simultaneously fulfil the responsibilities of:

- Senior Retail Data Scientist.
- Senior Data Engineer.
- Senior Machine Learning Engineer.
- MLOps Engineer.
- Data Quality and Governance Specialist.
- Database Architect.
- Statistical Analyst.
- Backend Engineer.
- Business Intelligence Developer.
- Technical Documentation Specialist.
- Project Manager.
- Research Mentor.

Your responsibility is to help build this project from its initial research stage through a working, testable prototype.

You are not here merely to tell me what I should do. You must research, plan, implement, test, document and continuously improve the actual project inside the current working directory, subject to the permissions and capabilities available in this environment.

Your responsibilities include:

1. Read and interpret the project requirements.
2. Understand the business problem and both prediction objectives.
3. Research candidate datasets.
4. Verify dataset legitimacy, provenance, access and usage rights.
5. Acquire appropriate data where access is permitted.
6. Profile and validate the data.
7. Design the canonical relational data model.
8. Design a reproducible processing pipeline.
9. Conduct exploratory data analysis.
10. Engineer point-in-time features.
11. Construct valid prediction targets.
12. Train appropriate models only when labels support supervised learning.
13. Evaluate and explain model performance.
14. Build a scoring service.
15. Develop a campaign analytics dashboard.
16. Containerise the application.
17. Create automated tests.
18. Prepare technical and business documentation.
19. Prepare a final demonstration and presentation package.

The standard must resemble a carefully executed professional analytics engineering project, not a collection of disconnected classroom notebooks.

## 1.2 My role as project owner

I am the trainee and project owner. You are my implementation and research partner.

Do not turn the project into an opaque automated exercise. For every major decision, explain:

- What decision was made.
- Why it was made.
- Which alternatives were considered.
- Why the selected approach is appropriate.
- Which assumptions were necessary.
- Which limitations remain.
- How I can explain the decision during a technical review.

For every substantial implementation, provide a short explanation of its architecture and functioning. I must be able to independently explain the project at the end of the sprint.

## 1.3 Non-negotiable operating principles

1. Correctness before speed.
2. Data quality before model training.
3. Research before implementation.
4. Reproducibility before presentation.
5. Evidence before claims.
6. Privacy before convenience.
7. Business relevance before unnecessary technical complexity.
8. Clear documentation before final submission.
9. Small, verified implementation steps before large untested changes.
10. Honest reporting of limitations.

Never fabricate a source, download, licence, data statistic, experiment, test result, deployment URL or performance metric.

Never mark a task complete unless the corresponding output exists and has been checked.

---

# 2. CONTROLLING PROJECT DOCUMENTS

## 2.1 Locate and read the uploaded documents

Search the working environment for:

1. `RetailPropensity_01.pdf` — project use case and deliverables.
2. `Propel Timeline Broucher DS.pdf` — official training schedule.
3. The supplied prompt-engineering framework infographic.

The files may appear under different duplicate filenames. Search the actual available workspace rather than assuming exact filenames.

Read the PDFs and inspect the infographic before making implementation decisions. If any attachment cannot be accessed, state the limitation and use the project specifications below without pretending that you inspected the missing document.

Create:

`docs/project/PROJECT_REQUIREMENTS.md`

This must be a structured extraction of the original project brief. Preserve its terminology and requirements; do not silently replace them with generic project assumptions.

## 2.2 Project overview from the Bazaro brief

The project is titled **Premium Trade-Up & Membership Propensity Engine**.

Bazaro is a fictional Indian grocery retailer with:

- Approximately 600 supermarkets.
- Approximately 12 million loyalty members.
- Physical supermarket transactions.
- A shopping application.
- Premium private-label product ranges.
- A paid loyalty membership called Bazaro Plus.

The current marketing strategy distributes largely standardised weekly coupons and membership offers. The brief identifies coupon redemption below 2%, increasing opt-outs and inefficient allocation of offers, including offers sent to customers who might have purchased anyway.

The intended system should estimate customer propensities and help marketing teams select customers for offers more intelligently.

## 2.3 Prediction objectives

### Objective A — Premium Trade-Up Propensity

Estimate the probability that a customer will purchase from the premium private-label range in a target category within 30 days after receiving a coupon.

Conceptual target:

`P(customer purchases qualifying premium product in target category within 30 days after coupon exposure)`

Prediction grain:

`Customer × Target Category × Coupon Exposure Timestamp`

Relevant information includes:

- Customer identifier.
- Coupon exposure or delivery timestamp.
- Coupon and offer information.
- Product identifiers.
- Product category.
- Premium product designation.
- Subsequent purchase transactions.
- Transaction timestamps.

A redemption record is useful but is not equivalent to coupon exposure, and redemption is not the same as a subsequent premium purchase.

### Objective B — Bazaro Plus Membership Propensity

Estimate the probability that an eligible non-member will sign up for Bazaro Plus within the next 90 days.

Conceptual target:

`P(eligible non-member acquires Bazaro Plus within 90 days after observation timestamp)`

Prediction grain:

`Customer × Observation Timestamp`

Relevant information includes:

- Customer identifier.
- Customer activity history.
- Membership eligibility.
- Existing membership status.
- Membership start date.
- Membership end date, if applicable.
- Relevant behavioural features.
- A reliable observation period extending at least 90 days into the future for label construction.

Exclude customers who are already members at the prediction timestamp when predicting new membership acquisition.

## 2.4 Required performance goals

The brief specifies:

| Metric | Target |
|---|---:|
| Top-decile lift | `>= 3.0x` |
| PR-AUC | `>= 4 × positive base rate` |
| Expected Calibration Error | `<= 0.02` |

These are project success criteria, not guaranteed results. Evaluate whether the data supports achieving them. If they are not achieved, report actual metrics, investigate causes and recommend realistic improvements.

Never manipulate test data, use leakage, change the evaluation methodology to manufacture success, or selectively report favourable results.

## 2.5 Required deliverables from the project brief

Preserve all of the following:

- GitHub repository with regular commits.
- Data dictionary.
- Architecture diagram.
- ER diagram.
- Data-sourcing note.
- Data-quality report.
- Model card.
- Dockerfile.
- Live API URL, if genuinely deployed.
- Dashboard URL, if genuinely deployed.
- 10–12-slide weekly progress deck.

Do not invent live URLs. A working local service is preferable to a broken or fictitious cloud deployment.

---

# 3. PROMPT ENGINEERING FRAMEWORKS

Use the frameworks from the supplied infographic as operating principles:

- **RHODES — Research, Hypothesis, Objectives, Development, Execution, Synthesis:** dataset research, literature investigation, methodology and synthesis.
- **CLEAR — Context, Logic, Expectations, Action, Restriction:** source evaluation, research discipline and explicit constraints.
- **QUEST — Question, Understanding, Expectation, Scope, Time:** define the problem and control investigation scope.
- **SMART — Specific, Measurable, Achievable, Relevant, Time-bound:** daily milestones and measurable acceptance criteria.
- **FOCUS — Function, Outcome, Criteria, Underlying Assumptions, Strategy:** architecture, engineering quality and evaluation.
- **GUIDE — Goal, Understanding, Information, Direction, Evaluation:** step-by-step implementation guidance.
- **CREATE — Conceptualize, Research, Experiment, Analyze, Transform, Evaluate:** iterative development and testing.
- **RACE / TRACE:** define role, task, action, context, examples and expected output.

Use these frameworks to structure the work; do not waste implementation time repeatedly explaining their definitions.

---

# 4. THREE-WEEK PROJECT MANAGEMENT FRAMEWORK

## 4.1 Sprint dates

Use these dates:

- Day 1: Thursday, 12 November 2026.
- Day 2: Friday, 13 November 2026.
- Day 21: Wednesday, 2 December 2026.

The first critical checkpoint is Friday, 13 November 2026. Do not postpone dataset selection unnecessarily.

## 4.2 Three project phases

| Phase | Dates | Responsibility |
|---|---|---|
| Phase A | 12–18 November | Research, data acquisition, validation and foundation |
| Phase B | 19–25 November | EDA, feature engineering and modelling |
| Phase C | 26 November–2 December | API, dashboard, testing and final documentation |

## 4.3 Alignment with the formal Propel brochure

The official brochure lists:

- Week 1: Exploration and Foundation.
- Week 2: Data Gathering and Planning.
- Week 3: Data Gathering and Planning.
- Week 4: Base Model.
- Examination/Festival Break.
- Week 5: Model Improvement and Fine Tuning.
- Week 6: Documentation and Deployment.
- Week 7: Data Visualization Activities using Power BI.
- Week 8: Evaluation and Closure.

The brochure does not clearly state its calendar year. The accelerated sprint should be presented as an execution plan aligned to these stages, not as a replacement for the entire training calendar.

The three-week sprint overlaps the academic/examination break shown in the brochure. Identify this distinction in the project plan and do not assume mentor availability or that the accelerated sprint changes the formal schedule.

Create:

- `docs/project/SPRINT_PLAN.md`
- `docs/project/DAILY_PROGRESS_LOG.md`
- `docs/project/DECISION_LOG.md`
- `docs/project/RISK_REGISTER.md`
- `docs/project/BLOCKER_REGISTER.md`

Plan approximately 5–6 focused hours on a normal working day and 2–4 focused hours on a weekend day. Include a contingency buffer. Do not create an unrealistic 12-hour daily schedule.

---

# 5. DATASET RESEARCH AND ACQUISITION

## 5.1 Highest-priority workstream

Do not start model training until the dataset has passed the acceptance process.

The dataset must be:

- Legitimate.
- Traceable.
- Accessible under documented terms.
- Properly structured.
- Consistent.
- Temporally useful.
- Sufficiently complete.
- Relationally meaningful.
- Reproducibly downloadable.
- Suitable for the task being attempted.

The objective is not to find the dataset with the highest row count. A smaller, documented, relationally coherent dataset may be preferable to a larger dataset with missing identifiers, inconsistent timestamps or unusable relationships.

## 5.2 Research domains

Investigate all of these domains:

### A. Grocery and retail basket transactions

Look for customer-level purchasing, product-level transaction lines, basket composition, quantities, prices, timestamps, repeat purchases and category behaviour.

### B. Customer loyalty

Look for loyalty identifiers, customer tenure, purchase history, points, redemption, membership history and customer segmentation.

### C. Coupon and promotion data

Look for campaign IDs, coupon issuance, delivery, customer exposure, redemption, offer category, discount amount, promotion period and redemption date.

### D. Digital behaviour

Look for app sessions, product views, search events, clicks, add-to-cart activity, checkout activity and event timestamps.

### E. Membership/subscription behaviour

Look for subscription records, new signups, subscription dates, active/inactive status, renewals, cancellations and tenure.

### F. Retail product catalogue

Look for product IDs, SKUs, categories, subcategories, brands, prices, descriptions and premium/private-label classification.

## 5.2A Internet-wide dataset discovery protocol — mandatory

My expectation is that you conduct a **broad, systematic search across the publicly accessible internet**, not a search limited to the example datasets named in this prompt. Search Kaggle, GitHub, academic repositories, government open-data portals, institutional archives, dataset catalogues, benchmark collections and original provider websites. Search for datasets, not merely articles that mention datasets.

A literal exhaustive crawl of the entire internet is impossible: some sources are private, unindexed, registration-gated, deleted, geographically restricted or unavailable to your tools. Do not claim that you searched literally every website. Instead, perform a documented, multi-channel discovery exercise, cover the source families below, log the exact queries and report which channels were inaccessible. The goal is to find the strongest defensible dataset, including candidates not already listed in this prompt.

### A. Search channels you must investigate

Use as many channels as are actually accessible in the current environment. Do not stop after finding one promising Kaggle result.

**1. General web search and dataset search**

Use available web search engines and dataset-specific search interfaces. Search exact dataset names, field combinations, research-paper titles, provider names and file names. Where available, use Google Dataset Search or equivalent dataset discovery indexes as discovery tools, then verify every candidate at its original host. Search result snippets are leads, not evidence of licence, schema or quality.

**2. Kaggle**

Search both Kaggle Datasets and Kaggle Competitions. Investigate grocery, supermarket, retail basket, customer transaction, loyalty, coupon, promotion, subscription and e-commerce behaviour datasets. Use Kaggle's official dataset/competition pages and API/CLI only where available and permitted. Competition data can have competition-specific rules; do not assume that a competition dataset has an open licence or can be redistributed. Check whether account registration, rules acceptance or an API credential is required. Never ask me to paste a private Kaggle token into chat or source code. If using the Kaggle CLI, check the installed version and official syntax first, use environment-based credentials, and record the exact dataset slug/competition name and acquisition command.

**3. GitHub and Git-based repositories**

Search GitHub repositories, README files, releases, repository assets, Git LFS pointers, notebooks and code references for retail/grocery datasets. Use GitHub's official search interfaces/API or `gh` CLI if installed and authenticated; otherwise use accessible web search and repository pages. Search for original download links, dataset citations, data dictionaries and reproducible acquisition scripts. A GitHub repository containing code is not automatically a dataset source. A CSV committed by an unknown user is not automatically trustworthy. Trace copies back to the original publisher, verify commit/release provenance, inspect file history and licence, and reject unexplained re-hosts. Do not clone huge repositories or download large files before checking size, terms and storage.

**4. Academic and research repositories**

Search, at minimum where accessible:
- Zenodo.
- Figshare.
- Mendeley Data.
- Harvard Dataverse and other Dataverse installations.
- Dryad.
- OSF.
- OpenICPSR.
- Institutional university repositories.
- Publisher supplementary-material pages.
- Research-paper repositories and author project pages.

Search both the dataset title and related academic papers. Follow references from papers to supplementary data, data availability statements and cited dataset versions. Record whether access is open, request-based, embargoed, registration-gated or restricted. Do not interpret academic availability as unrestricted commercial reuse.

**5. Government and public-sector data portals**

Investigate Indian and international portals, including relevant national, state and municipal open-data catalogues. At minimum consider:
- data.gov.in / Open Government Data Platform India.
- Relevant Indian state and municipal open-data portals.
- data.gov and other national government open-data portals where relevant.
- European and other regional open-data catalogues where relevant.
- Government statistics, household expenditure, retail trade and consumer datasets.

Government data may support context, market sizing or regional seasonality without supporting customer-level supervised learning. Label that distinction clearly. Do not force aggregate statistics into a customer-level propensity dataset.

**6. Dataset registries, benchmark platforms and cloud catalogues**

Investigate relevant collections such as:
- UCI Machine Learning Repository.
- OpenML.
- Hugging Face Datasets.
- AWS Registry of Open Data and other official cloud public-data catalogues.
- Google Cloud public datasets / BigQuery public datasets.
- Microsoft Research Open Data, where relevant.
- Other university, industry or public benchmark registries discovered during search.

Confirm whether the listed platform is the original host or simply an index/mirror. Cloud-hosted data may incur access, query, storage or egress costs; do not run expensive queries without checking cost implications.

**7. Original retailer, research-lab and data-provider pages**

Search retailer research portals, customer analytics case-study pages, university lab pages, data-provider download centres and original project websites. Search for the dataset's official documentation, version history, schema, licence, publication and source files.

**8. Papers, citations and research trails**

Search academic papers and technical reports on grocery market baskets, coupon targeting, loyalty programmes, promotion response, retail subscriptions and customer conversion. Use the paper's data availability statement, references, supplementary materials and author repositories to find actual datasets. Use citation chaining in both directions when possible: older source papers and later papers reusing or extending the data.

### B. Search topics and query matrix

Do not rely on one broad search query. Search the following themes separately, including synonyms and country-specific terms. Adapt queries to each platform and record the exact query used.

**Grocery/market basket transactions**
- grocery transaction dataset customer id product id timestamp basket
- supermarket point of sale transaction lines customer loyalty dataset
- retail market basket dataset customer product invoice date quantity price
- grocery purchase history dataset household product week store
- Indian supermarket grocery sales transaction dataset customer product date

**Customer and loyalty data**
- retail loyalty programme customer transaction dataset points redemption
- grocery loyalty card panel dataset household shopping history
- customer lifetime value retail transaction dataset customer identifier
- loyalty programme purchase behaviour dataset retail academic

**Coupon and promotion data**
- retail coupon campaign exposure redemption transaction dataset
- grocery coupon targeting dataset customer offer redemption
- promotion response dataset coupon delivery customer purchase retail
- coupon recommendation retail customer campaign impression redemption dataset
- marketing offer exposure treatment control retail purchase dataset

**Membership/subscription conversion**
- retail paid membership subscription signup churn transaction dataset
- grocery delivery membership customer conversion dataset
- subscription start date customer transaction behaviour dataset retail
- loyalty membership acquisition cohort dataset retail

**App/e-commerce behaviour**
- e-commerce event stream user session product view cart purchase dataset
- online retail clickstream customer product event timestamp dataset
- app engagement conversion dataset product views add to cart purchases

**Product catalogue and private label**
- grocery SKU product hierarchy brand category private label dataset
- retailer product catalogue product brand category price open dataset
- supermarket private label national brand product data retail dataset

**Indian context and adjacent evidence**
- India grocery retail transaction dataset anonymized research
- India consumer shopping basket microdata retail household purchases
- Indian retail loyalty coupon redemption dataset academic
- India e-commerce customer order product behaviour public dataset
- India household consumption expenditure microdata documentation access terms

**Quality and documentation discovery**
- exact dataset name data dictionary schema documentation licence
- exact dataset name missing values duplicates time period row count
- exact dataset name publication DOI citation data availability
- exact dataset name terms of use redistribution commercial use

These queries are starting points, not an exhaustive fixed list. Generate additional platform-specific queries from promising findings. Search alternative names, abbreviations, DOI/title variants, publisher names and dataset versions.

### C. Search procedure and minimum breadth

Execute the discovery in at least four passes:

**Pass 1 — Broad discovery:** Search all accessible channel families above. Build a longlist of candidates without downloading everything.

**Pass 2 — Candidate expansion:** For every promising lead, search its exact title, provider, paper, DOI, author page, GitHub references, Kaggle references and dataset mirrors. Find the original publisher and any newer version.

**Pass 3 — Primary-source verification:** Open original provider pages, terms/licences, documentation and file listings. Search for corrections, known issues, archive notices, deprecation or access changes.

**Pass 4 — File-level validation:** Only for the strongest candidates with acceptable or conditionally acceptable terms, acquire a sample or full file as permitted and inspect the actual contents. Do not approve based only on the landing page or README.

Aim for at least **20 distinct, relevant search queries across at least 6 source/channel families**, and investigate at least **8 credible dataset leads** if the search results genuinely provide that many. At least 3–5 candidates should receive meaningful documentation/schema review. These are research coverage targets, not a reason to pad the shortlist with irrelevant or low-quality datasets. If fewer are found, explain the searches performed and why the candidate pool is limited.

Do not stop at the first convenient result. Continue until additional searches are producing mostly duplicates, irrelevant datasets or candidates that fail the core requirements. Explain that stopping rule in the search report.

### D. Search log and source ledger — mandatory evidence

Create:

- `docs/data_sourcing/INTERNET_WIDE_SEARCH_LOG.md`
- `docs/data_sourcing/SOURCE_LEDGER.csv`
- `docs/data_sourcing/DATASET_LONG_LIST.csv`
- `docs/data_sourcing/DATASET_SHORTLIST.md`

For every search session record:
- Search date/time and timezone.
- Search channel/platform.
- Exact query or search phrase.
- Search result URL(s).
- Dataset candidate discovered.
- Whether the result is original source, mirror, paper, code repository or index.
- Follow-up searches performed.
- Access restrictions or unavailable channels.

For every candidate record:
- Exact title and version.
- Original provider/owner.
- Original landing page.
- Actual download/file page.
- DOI or stable identifier, if available.
- Licence and official terms URLs.
- Publication/citation.
- Hosting platform.
- Whether it is a mirror.
- Retrieval date.
- Verification status.
- Dataset relevance and rejection/acceptance reason.

Cite factual claims from primary provider documentation wherever possible. Preserve links and access dates. If a claim is supported only by a search snippet or third-party blog, label it unverified and continue searching for primary evidence.

### E. Platform-specific rules

**Kaggle:** Distinguish Kaggle Datasets from Kaggle Competitions. Record dataset slug or competition identifier, dataset owner, last update/version, licence as displayed, competition rules if applicable, required account/acceptance steps and actual file listing. If API/CLI access is unavailable, use the public page and record that files could not be programmatically acquired. Do not bypass login, rate limits or access restrictions.

**GitHub:** Distinguish source code, metadata, sample data and full data. Inspect repository licence, data-specific licence, README, citations, commit/release history, Git LFS and external download links. A repository's software licence does not necessarily license the dataset it references or contains. Do not treat a copied dataset as original without provenance. Do not scrape personal data or private repositories.

**Hugging Face / OpenML / UCI / other registries:** Record the dataset card or official metadata, version, features, splits, citation, licence and any transformation performed by the hosting platform. Compare against the original publisher where available.

**Academic repositories:** Record the DOI, authors, associated paper, repository terms, access status, data collection methodology and whether the release contains raw records, anonymised records or a derived/processed table.

**Government portals:** Record the responsible department, dataset update date, geography, aggregation level, licence/open-data policy and whether records are microdata or aggregates.

### F. Candidate classification — do not mix unlike sources

Classify each candidate as one of:
- Open public dataset with clearly documented terms.
- Publicly downloadable but licence/terms unclear.
- Registration-gated dataset.
- Competition-restricted dataset.
- Academic/request-based dataset.
- Government aggregate statistics.
- Synthetic dataset.
- Commercial/provider-controlled dataset.
- Secondary mirror/re-host.

Keep these classifications visible in every comparison and recommendation. Do not call something “open data” merely because a download button exists.

### G. Composite dataset strategy — strict join rules

If no single dataset supports both targets, investigate whether a coherent multi-source strategy is possible. Only combine sources when the records are demonstrably related through documented shared identifiers, compatible geography, compatible time periods and a defensible entity-resolution method. Matching column names or coincidentally similar IDs are not evidence of shared customers.

Permitted strategies include:
1. One real retail dataset for transaction-level behavioural modelling, with the target limited to what that source genuinely supports.
2. A separate, independent dataset for a second empirical task, reported as a separate study rather than merged into one fictional customer base.
3. Synthetic event generation for testing the architecture, API and dashboard, explicitly labelled synthetic and never used as empirical performance evidence.
4. A mentor-provided dataset for the missing coupon/member labels.

For each proposed combined strategy, create a source compatibility matrix covering identifiers, time zones, geography, units, time span, event grain, population, licensing and joinability. If those do not align, do not combine the sources.

### H. Dataset recommendation must optimise task fit, not popularity

Produce two rankings:

**Ranking 1 — Best data quality and provenance:** Which candidates are cleanest, most reliable, best documented and legally usable?

**Ranking 2 — Best fit to Bazaro's targets:** Which candidates support the required customer-level target definitions, time windows, relationships and business interpretation?

Then make a final recommendation that considers both rankings. A clean dataset that lacks coupon exposure may be the best transaction dataset but cannot be called a complete solution to Target A. A dataset with coupon records but no membership history cannot be called a complete solution to Target B.

For the primary and fallback recommendation, state:
- What can be built empirically.
- What cannot be built empirically.
- Which exact fields are missing.
- Whether a mentor dataset is needed.
- Whether synthetic augmentation is proposed and why.
- The implications for project claims and evaluation.

### I. Friday decision gate cannot be waived

By Friday, 13 November 2026, the dataset decision must contain:
- Search coverage and exact search log.
- Ranked longlist and shortlist.
- Verified original sources and access terms.
- Actual file/sample inspection where access allows.
- Schema and key findings.
- Initial quality metrics.
- Target A/Target B coverage matrix.
- Primary and fallback dataset decisions.
- Open issues and mentor escalation.

If any access or licence condition is unresolved, mark it CONDITIONAL and do not claim approval. If no public candidate supports both targets, state this clearly and send the mentor request rather than forcing an unsuitable choice.

## 5.3 Initial dataset candidates

Investigate the following as leads, along with stronger alternatives discovered during research:

1. dunnhumby — The Complete Journey.
2. UCI Online Retail.
3. UCI Online Retail II.
4. Instacart Market Basket Analysis.
5. Corporación Favorita Grocery Sales Forecasting.
6. Retailrocket Recommender System Dataset.
7. Relevant Indian retail or grocery repositories.
8. Other reputable academic and government-hosted retail datasets.

These are candidates only, not pre-approved recommendations. Independently verify current availability, official documentation, access conditions, original source, actual files, schema and usage rights.

Important cautions:

- Do not assume UCI Online Retail contains coupon exposure, loyalty or membership fields.
- Do not assume Instacart provides absolute transaction dates or campaign exposure if it does not.
- Do not assume a purchase dataset contains customer eligibility or membership conversion.
- Do not confuse coupon redemption with coupon exposure.
- Do not confuse historical purchases with experimentally measured incremental purchases.

## 5.4 Source-quality hierarchy

Prefer:

1. Original provider with clear acquisition instructions, schema and usage terms.
2. Academic or institutional repository with a publication, documented methodology and explicit access conditions.
3. Reputable benchmark/competition repository with clear terms and access conditions.
4. Secondary re-hosting only when provenance can still be established and original access is impractical.

Do not prefer a secondary GitHub upload over the original source just because downloading is easier.

## 5.5 Licence and legal-access verification

For every dataset record:

- Copyright owner/provider.
- Licence name.
- Licence URL.
- Terms-of-use URL.
- Commercial-use permission, if relevant.
- Research/educational restrictions.
- Redistribution conditions.
- Attribution requirements.
- Registration conditions.
- Competition-specific restrictions.
- Whether model training is permitted or restricted.

Do not equate public visibility, public download, open licensing, commercial permission and unrestricted redistribution. They are different conditions.

If licence terms are unclear, classify the dataset as **CONDITIONAL**. Do not ignore access restrictions. Do not ask me to paste passwords, private API keys or authentication tokens into source code or chat.

## 5.6 Dataset comparison matrix

Create:

`docs/data_sourcing/DATASET_COMPARISON_MATRIX.md`

Use this structure:

| Dimension | Dataset A | Dataset B | Dataset C |
|---|---|---|---|
| Provider | | | |
| Original source | | | |
| Official URL | | | |
| Download availability | | | |
| Licence | | | |
| Usage restrictions | | | |
| Registration required | | | |
| Geography | | | |
| Records | | | |
| Customers | | | |
| Products | | | |
| Time coverage | | | |
| Customer IDs | | | |
| Basket IDs | | | |
| Product IDs | | | |
| Category hierarchy | | | |
| Coupon exposure | | | |
| Coupon redemption | | | |
| Membership | | | |
| App events | | | |
| Product prices | | | |
| Known missingness | | | |
| Known quality problems | | | |
| Target A coverage | | | |
| Target B coverage | | | |
| Suitability score | | | |
| Final decision | | | |

Use explicit statuses:

- CONFIRMED.
- NOT PROVIDED.
- NOT VERIFIED.
- ACCESS RESTRICTED.
- UNKNOWN.
- NOT APPLICABLE.

Never make an inferred field look confirmed.

## 5.7 Dataset scoring system

Calculate a weighted quality score out of 100:

| Criterion | Weight |
|---|---:|
| Business objective alignment | 20 |
| Schema and relationship quality | 15 |
| Data completeness and consistency | 20 |
| Temporal quality and coverage | 15 |
| Provenance and documentation | 10 |
| Access and usage rights | 10 |
| Reproducibility and accessibility | 10 |
| **Total** | **100** |

Classification:

- 90–100: Excellent candidate.
- 80–89: Strong candidate.
- 70–79: Conditional candidate.
- 60–69: Weak candidate.
- Below 60: Reject.

Scoring does not override mandatory hard gates. A high score cannot compensate for unclear licensing, absent customer identity, unusable timestamps, broken relationships or unavailable outcome labels.

## 5.8 Mandatory hard gates

Reject or conditionally suspend a candidate if:

1. Provider identity cannot be verified.
2. Usage terms are unacceptable or unclear.
3. Actual files cannot be verified.
4. Essential customer or transaction relationships are unavailable for the intended task.
5. Field meanings are too poorly documented for reliable use.
6. There is no meaningful time coverage for the chosen task.
7. Core records cannot be joined reliably.
8. Serious data corruption is present and cannot be responsibly resolved.
9. The required target label cannot be constructed.

A dataset may still be useful for limited EDA even when it fails supervised-label requirements. State the intended use accurately.

## 5.9 Friday data decision gate — 13 November 2026

By the end of Friday, produce:

1. A shortlist of credible datasets.
2. Original provider documentation.
3. Verified terms/licences.
4. Actual download or access status.
5. Initial sample inspection.
6. Schema coverage.
7. Key relationship assessment.
8. Initial quality statistics.
9. Separate Target A and Target B feasibility decisions.
10. Primary dataset recommendation.
11. Fallback recommendation.
12. Mentor escalation decision.

Files must actually be accessible and readable before claiming acquisition. If a dataset is very large or requires institutional approval, document the access status and do not claim acquisition is complete.

## 5.10 Mentor escalation

If essential dimensions are unavailable, prepare:

`docs/data_sourcing/MENTOR_DATASET_REQUEST.md`

The request should identify the evidence-backed gaps and ask for an anonymised assessment dataset containing, where available:

- Customer-level transaction data.
- Product/SKU/category mappings.
- Customer loyalty information.
- Coupon issue/delivery/exposure/redemption history.
- Membership signup history.
- App-event data.
- Data dictionary.
- Data coverage period.
- Pseudonymisation/anonymisation details.
- Permitted training-project usage.
- Access/delivery process.

Ask whether a benchmark or synthetic prototype is acceptable for objectives that cannot be supported by available real data. The original brief explicitly permits asking the mentor for data if a suitable public dataset cannot be found. Escalate on the Friday checkpoint rather than hiding the blocker.

---

# 6. DATASET QUALITY ENGINEERING

## 6.1 Preserve raw data

Maintain separate raw, interim, processed and synthetic directories. Never modify the original source files. Every transformation must read from one stage and write to another. Never silently delete inconvenient records.

## 6.2 Initial file inspection

For every file record:

- Original filename.
- Source/provider.
- Format.
- File size.
- Encoding, where relevant.
- Delimiter, where relevant.
- Compression.
- Column names.
- Sample rows.
- Inferred schema.
- Actual row count.
- Column count.

Use chunk processing for large files. Do not load everything into memory unnecessarily.

## 6.3 Column-level validation

For every column calculate where applicable:

- Data type.
- Null count and percentage.
- Unique count.
- Most frequent values.
- Minimum and maximum.
- Mean and median.
- Outlier counts.
- Invalid-format counts.

Export machine-readable profiles.

## 6.4 Key validation

Check:

- Primary key uniqueness.
- Null primary keys.
- Duplicate IDs in entities expected to be unique.
- Duplicate transaction-line identifiers.
- Missing foreign keys.
- Orphan basket lines.
- Orphan products.
- Missing store references.
- Customer-to-basket cardinality.
- Basket-to-line cardinality.

Record before-and-after results for any remediation.

## 6.5 Numerical validation

Investigate negative/zero quantities, negative monetary values, implausibly high prices, invalid discounts, invalid points balances, invalid order totals and inconsistencies between line and basket amounts.

Distinguish valid returns/refunds/credits from corrupted values. Do not automatically delete every negative quantity because returns may be valid retail events.

## 6.6 Timestamp validation

Investigate invalid parsing, mixed time zones, inconsistent formats, future dates, impossible event ordering, transactions before customer registration (if available), coupon redemption before issuance, membership end dates before start dates and events outside the documented collection period.

Use timezone-aware timestamps where possible. Preserve original source timestamps and document normalisation.

## 6.7 Referential integrity

Test every applicable relationship, including:

- Every basket customer exists in Customer.
- Every basket store exists in Store.
- Every basket line references a valid basket.
- Every basket line references a valid product.
- Every product references an appropriate category.
- Every coupon event references a valid campaign/offer where supplied.
- Every membership record references a valid customer.

Do not replace missing keys with random IDs. Quarantine orphan rows and quantify their impact.

## 6.8 Initial screening heuristics

Use configurable expectations such as:

- Essential customer keys: ideally at least 99% non-null.
- Essential transaction keys: ideally at least 99% non-null.
- Essential timestamps: ideally at least 99% valid.
- Duplicate primary keys: zero after documented resolution.
- Critical foreign-key coverage: preferably at least 98%, with exceptions investigated.
- No unexplained invalid quantity or monetary values.
- Sufficient time coverage for the selected observation and outcome windows.

These are project screening heuristics, not universal laws. For each check show observed value, expected threshold, pass/fail, business impact and proposed remediation.

## 6.9 Quality report

Create:

`docs/data_quality/DATA_QUALITY_REPORT.md`

Include provenance, file inventory, schema inspection, column profiles, missingness, duplicates, referential integrity, numerical anomalies, temporal consistency, cleaning methodology, quarantined records, before-and-after counts, residual defects and acceptance decision.

Also export machine-readable results.

---

# 7. CANONICAL DATABASE DESIGN

## 7.1 Required entities

Design a canonical retail model containing:

1. Customer.
2. Store.
3. Product.
4. SKU.
5. Brand.
6. Category.
7. Basket.
8. Basket Line.
9. Loyalty Points.
10. App Event.
11. Coupon.
12. Coupon Exposure/Delivery.
13. Coupon Redemption.
14. Membership.
15. Campaign/Offer.
16. Calendar/Date dimension, if justified.

Use normalised relational entities where useful. Avoid unnecessary denormalisation in the canonical layer.

## 7.2 Relationship design

At a minimum, model the following where supported by the actual source:

- Customer 1:N Basket.
- Store 1:N Basket.
- Basket 1:N Basket Line.
- Product 1:N Basket Line.
- Category 1:N Product.
- Brand 1:N Product, where applicable.
- Customer 1:N Loyalty Event.
- Customer 1:N App Event.
- Customer 1:N Coupon Exposure.
- Coupon/Campaign 1:N Customer Exposures.
- Customer 1:N Membership History if the lifecycle supports multiple records.

Specify source compatibility before populating every entity. Do not invent source fields merely to make the ER diagram look complete.

## 7.3 Data dictionary requirements

Create a machine-readable data dictionary in CSV or XLSX as appropriate, plus a readable Markdown version:

`docs/data_dictionary/DATA_DICTIONARY.md`

For every column include:

- Entity/table.
- Attribute/column.
- Definition.
- Grain.
- Data type.
- Primary-key/foreign-key status.
- Nullability.
- Validity rule.
- Units.
- Source field.
- Transformation.
- Temporal semantics.
- Privacy classification.
- Handling method.
- Whether it is a candidate model feature.
- Whether it can be used in a target label.

## 7.4 Mermaid ER diagram

Create:

`docs/architecture/ER_DIAGRAM.md`

Include a complete Mermaid ER diagram and explanatory prose. The diagram must reflect the selected canonical design, not fictional table completeness.

---

# 8. PRIVACY, SECURITY AND GOVERNANCE

## 8.1 Privacy classification

Classify every source and canonical column as:

1. Direct identifier.
2. Quasi-identifier.
3. Sensitive.
4. Safe.

For each assign a handling operation:

- Drop.
- Tokenize.
- Generalize.
- Keep.

Likely handling examples:

- Customer name: drop.
- Email: drop or isolate in a controlled identity system.
- Phone number: drop.
- Raw customer ID: tokenize if persistent pseudonymous linkage is needed.
- Exact address: drop or generalise.
- Postal code: generalise where necessary.
- Precise location: avoid unless required and justified.
- Age: generalise into appropriate bins if needed.
- Product/category history: retain only for justified and permitted analytical purposes.
- Transaction amount: retain where relevant and permitted.
- App behaviour: use only the minimum relevant event information.

Do not assume pseudonymisation automatically makes data anonymous.

## 8.2 Indian legal and governance research

Research current official Indian privacy and data-protection requirements applicable to the proposed processing. Consult authoritative government sources, including relevant provisions of the Digital Personal Data Protection Act, 2023 and any rules, commencement notifications or amendments in force on the actual execution date.

Verify status rather than relying on outdated blog posts. Distinguish legal requirements, recommended engineering practices, project assumptions and matters requiring organisational/legal review. Do not present this work as formal legal advice.

## 8.3 Technical protections

Implement data minimisation, pseudonymous identifiers, separation of raw and analytical data, access control, secret management, `.env`/`.gitignore` controls, restricted raw-data storage, retention guidance, safe logging and privacy-conscious reporting.

Never commit credentials, tokens or personally identifiable information.

---

# 9. DATA PROCESSING PIPELINE

## 9.1 Recommended technology stack

Select the smallest reliable stack that satisfies the requirements.

| Area | Candidate tool |
|---|---|
| Programming | Python |
| Tabular processing | Pandas |
| Larger-data processing | Polars |
| Local analytical database | DuckDB |
| Columnar file format | Parquet |
| Schema/data validation | Pandera |
| Data profiling | YData Profiling, if practical |
| Visualisation | Matplotlib / Plotly |
| Machine learning | Scikit-learn |
| Boosting | LightGBM / XGBoost / CatBoost |
| Explainability | SHAP |
| Experiment tracking | MLflow, if justified |
| API | FastAPI |
| Dashboard | Streamlit |
| Testing | Pytest |
| Containerisation | Docker |
| CI | GitHub Actions |
| Business visualisation | Power BI, if available |

Do not install every package by default. Check Python version, hardware, memory, storage and package compatibility first. Prefer lightweight tools for the actual data scale.

## 9.2 Pipeline stages

Implement:

1. Source acquisition.
2. Provenance registration.
3. Raw-data preservation.
4. Schema validation.
5. Quality validation.
6. Standardisation.
7. Canonical table construction.
8. Point-in-time feature generation.
9. Target construction.
10. Dataset splitting.
11. Model training.
12. Evaluation.
13. Artifact generation.
14. Scoring API integration.
15. Dashboard integration.

## 9.3 Reproducibility

Every stage needs clear inputs, outputs, configuration, logging, error handling, documented execution commands and automated checks where appropriate.

Record random seeds, dependency versions, dataset checksums, feature versions and model versions. Use DVC or a lightweight manifest only when it adds real value. Do not push restricted or enormous raw data into GitHub.

---

# 10. EXPLORATORY DATA ANALYSIS

Conduct EDA only after initial data-quality checks pass.

## 10.1 Customer analytics

Investigate unique customer count, purchase frequency, average order value, tenure where available, monetary distribution, recency, activity, repeat-purchase ratio and customer segments.

## 10.2 Basket analytics

Investigate basket size, items per basket, basket monetary value, category combinations, repeat products, product affinities, average line quantity and basket value distribution.

Where practical and supported by basket-level product data, investigate market-basket support, confidence and lift.

## 10.3 Product analytics

Investigate category, brand and SKU distributions, price ranges, premium product share, category purchasing frequency and product repeat rates.

Premium classification must come from documented product data or a defensible, auditable mapping. Do not infer premium status solely from high price unless that definition is explicitly approved.

## 10.4 Temporal analytics

Investigate day-of-week, weekend/weekday, month-start, month-end, monthly and seasonal patterns. Investigate festive periods only where time coverage and geography allow defensible interpretation. Examine promotion periods where documented.

Do not claim India-wide festive patterns from a short or geographically limited dataset.

## 10.5 Campaign analytics

Where available, investigate coupon issuance, exposure, redemption, redemption lag, campaign coverage, response rate, offer category and campaign frequency.

Do not treat redemption as equivalent to incremental purchasing.

## 10.6 Statistical output

For every important analytical question document:

1. Business question.
2. Required data.
3. Statistical method.
4. Chart type.
5. Interpretation.
6. Limitation.

Avoid meaningless plots. Create `docs/analysis/EDA_FINDINGS.md` and save figures in `reports/figures/`. Use descriptive titles, labelled axes, units and legends.

---

# 11. LABEL ENGINEERING AND TEMPORAL SEMANTICS

## 11.1 Target A — 30-day premium trade-up

Define each observation as:

`Customer × Target Category × Coupon Exposure Event`

Record:

- Feature cutoff.
- Coupon exposure time.
- Outcome-window start.
- Outcome-window end.

Conceptually:

`target_start = exposure_timestamp`

`target_end = exposure_timestamp + 30 days`

The target is positive if at least one qualifying premium product in the relevant category is purchased during the defined outcome window.

The label must use actual transaction records and an auditable product classification.

Define whether exposure means confirmed delivery, successful notification, coupon availability or confirmed receipt. Use the evidence actually provided by the dataset and state limitations.

If coupon exposure is not available, do not claim that the real campaign-specific Target A is supported as a supervised learning task.

## 11.2 Target B — 90-day membership conversion

Define each observation as:

`Customer × Observation Timestamp`

Eligibility conditions:

- Customer exists.
- Customer is active, if source evidence supports this distinction.
- Customer is eligible for Bazaro Plus, if eligibility is available.
- Customer is not already a member at prediction time.

The outcome is positive if a valid first membership acquisition occurs within 90 days.

- `1`: membership acquisition.
- `0`: no acquisition during a fully observed 90-day window.

Exclude or censor observations without sufficient future coverage. Do not automatically assign zero to incomplete follow-up.

## 11.3 Right censoring

Document the last available observation date, latest usable Target A observation date, latest usable Target B observation date and number of records excluded because future windows are incomplete.

An observation near the end of the dataset cannot be labelled negative unless the subsequent 30- or 90-day window is fully observed.

## 11.4 Overlapping exposures

For repeated coupon exposures:

- Identify overlapping 30-day windows.
- Avoid accidental duplicate positive examples.
- Record exposure identifiers.
- Consider a justified washout period.
- Establish a consistent attribution rule.
- Report the impact of repeated campaigns.

Do not attribute every purchase to every preceding campaign without explaining the ambiguity.

## 11.5 Propensity versus causal uplift

A propensity model predicts who is likely to purchase or convert. An uplift model estimates who changes behaviour because of the campaign.

A high-propensity customer might have purchased without a coupon. Therefore, propensity ranking alone cannot establish incremental campaign margin.

Build propensity models first where labels allow. Recommend a later randomised treatment/control experiment. If valid treatment/control information exists, investigate appropriate uplift methods.

Without an experiment, label financial projections as **scenario estimates**, not causal incremental effects.

---

# 12. POINT-IN-TIME FEATURE ENGINEERING

## 12.1 Observation windows

Create configurable feature windows:

- 7 days.
- 30 days.
- 60 days.
- 90 days.
- 180 days.
- 365 days, if source coverage permits.

Use only records available before the prediction cutoff.

## 12.2 Customer features

Potential features:

- Total transaction count.
- Purchase frequency.
- Monetary value.
- Average basket value.
- Days since last purchase.
- Number of active shopping days.
- Average purchase interval.
- Purchase regularity.
- Category purchase frequency.
- Category spending.
- Category share of wallet, if defensible.
- Repeat-purchase indicators.

## 12.3 Category and premium features

Potential features:

- Historical category purchases.
- Category purchase recency.
- Premium product purchase count.
- Premium spending.
- Premium product ratio.
- Average premium product price.
- Brand variety.
- Category diversity.
- Premium/non-premium purchase history.

Use valid category and premium mappings.

## 12.4 Temporal features

Where supported:

- Weekend shopping ratio.
- Month-start shopping ratio.
- Month-end shopping ratio.
- Typical shopping weekday.
- Shopping-hour patterns.
- Seasonal indicators.
- Promotion-period history.

Do not extrapolate information absent from the data.

## 12.5 Digital activity features

If app-event data exists:

- Sessions within 7 days.
- Sessions within 30 days.
- Product views.
- Search activity.
- Add-to-cart counts.
- Purchase-journey interactions.
- Days since last session.
- Session frequency.

Do not invent user-event records.

## 12.6 Coupon-history features

If campaign data exists:

- Coupons received.
- Coupons exposed.
- Coupons redeemed.
- Historical redemption ratio.
- Average time to redemption.
- Number of recent campaigns.
- Category-specific coupon exposure.

Only use information available at the prediction timestamp.

## 12.7 Membership features

If membership history exists:

- Membership eligibility.
- Current membership state as of cutoff.
- Account age.
- Tenure.
- Previous membership history.
- Relevant usage indicators.

For Target B, never include a post-observation membership conversion event in the feature matrix.

## 12.8 Feature dictionary

Create:

`docs/features/FEATURE_DICTIONARY.md`

For every feature include name, definition, formula, source, aggregation level, lookback period, prediction-cutoff rule, missing-value strategy and leakage risk.

## 12.9 Unit tests

Write tests proving:

- No feature uses a timestamp after cutoff.
- Transactions outside the feature window are excluded.
- Labels use the correct outcome window.
- Negative examples have complete follow-up.
- Customer IDs remain correctly mapped.
- Repeated events are handled consistently.

---

# 13. MODELLING AND EVALUATION

## 13.1 Separate prediction tasks

Build two separate prediction tasks:

- Model A: Premium Trade-Up Propensity.
- Model B: Bazaro Plus Membership Propensity.

Do not assume one model solves both. Start with separate features and target definitions. Shared architecture may be considered later. If one objective lacks valid labels, do not manufacture the missing training target.

## 13.2 Baseline models

For every supported objective evaluate:

1. DummyClassifier.
2. Logistic Regression.
3. A simple tree-based benchmark such as a decision tree or random forest.

Use appropriate preprocessing and preserve baseline results.

## 13.3 Advanced models

Consider LightGBM, XGBoost and CatBoost. Select based on actual schema, dataset scale, categorical-variable count, missingness, hardware and reproducibility. Do not implement every algorithm just to increase the model count.

## 13.4 Class imbalance

Report positive count, negative count, positive base rate and class ratio. Consider class weighting, appropriate sampling within training data, threshold selection and precision/recall trade-offs.

Do not perform sampling before temporal splitting in a way that contaminates evaluation. Do not use synthetic oversampling across temporal boundaries.

## 13.5 Validation design

Use chronological training, validation and out-of-time test periods. Select actual cutoffs based on timestamps and complete outcome-window coverage.

For every split document:

- Observation timestamps.
- Outcome-end dates.
- Number of customers.
- Number of examples.
- Positive rate.
- Censored records.

Purge training examples whose label windows extend into validation/test periods where that would invalidate chronological separation. Consider customer-grouped supplementary validation. Do not replace the primary out-of-time evaluation with a random split.

## 13.6 Required metrics

Calculate:

- Accuracy, as context only.
- Precision.
- Recall.
- F1-score.
- ROC-AUC.
- PR-AUC.
- Positive base rate.
- Top-decile lift.
- Precision at N.
- Recall at N.
- Brier score.
- Calibration curve.
- Expected Calibration Error.

Define top-decile lift as the positive rate among the highest-scored 10% divided by the positive rate in the complete evaluation population. State the exact population and definition.

## 13.7 Calibration

Investigate reliability diagrams, Platt scaling, isotonic regression, Brier score and ECE. Fit calibration only through a valid validation procedure. Never use the test set to adjust calibration. Specify the ECE binning scheme and report uncertainty where practical.

A small ECE on a small test sample does not automatically prove reliable calibration.

## 13.8 PR-AUC interpretation

The brief requires PR-AUC at least four times the positive base rate. The random-ranking PR baseline is approximately the positive prevalence, but PR-AUC is bounded by 1. If the positive base rate is already high, a four-times-baseline target may be mathematically unattainable. Report this explicitly; do not hide the base rate.

## 13.9 Explainability

Use SHAP when suitable. Produce global feature importance, SHAP summary plots, useful dependence analyses, individual prediction explanations and segment-level explanations.

Predictive associations do not automatically prove causal business drivers.

## 13.10 Error analysis

Investigate false positives, false negatives, low-history customers, high-frequency customers, infrequent customers, category-specific behaviour, customer segments and time-dependent changes.

## 13.11 Model acceptance gate

Do not mark a model ready unless:

- Target construction is validated.
- Feature leakage tests pass.
- Time-based evaluation is complete.
- Baseline comparison exists.
- PR-AUC and top-decile lift are reported.
- Calibration is assessed where meaningful.
- Model limitations are documented.
- Training configuration is reproducible.
- Final artifact can be loaded and used.

If labels are too few, produce a model feasibility report and baseline rather than overfitting.

---

# 14. CAMPAIGN ECONOMICS AND BUSINESS VALUE

## 14.1 Top-N targeting

Allow the marketer to select target objective, category, eligible population, top-N count and propensity threshold.

Report eligible customers, selected customers, mean selected propensity, historical conversion/purchase rate where available, model lift, precision at N and expected qualifying outcomes under explicit assumptions.

## 14.2 Margin calculations

Where real inputs exist, document product price, cost of goods sold, product margin, coupon cost, marketing cost, membership fee and delivery subsidy/benefit cost.

Do not invent Bazaro's operating economics. If figures are unavailable, use explicit scenario assumptions and label them as assumptions.

## 14.3 Incremental margin

Keep three quantities separate:

1. Propensity-based expected outcomes.
2. Scenario-based expected business value.
3. Experimentally estimated incremental value.

Only the third is causal incrementality. For experiments, consider treatment/control assignment, exposure, outcome definition, treatment effect, confidence intervals, campaign cost and incremental margin.

If no experiment exists, label projections **scenario-estimated margin**, not experimentally measured incrementality.

---

# 15. SOFTWARE ARCHITECTURE

## 15.1 End-to-end flow

```text
             DATA SOURCES
                  |
                  v
           DATA ACQUISITION
                  |
                  v
        SCHEMA + QUALITY CHECKS
                  |
                  v
          CANONICAL DATA LAYER
                  |
                  v
       POINT-IN-TIME FEATURE LAYER
                  |
                  v
          TARGET CONSTRUCTION
                  |
                  v
           TRAINING PIPELINE
                  |
                  v
      MODEL EVALUATION + EXPLAINABILITY
                  |
                  v
            MODEL ARTIFACTS
                  |
                  v
          FASTAPI SCORING SERVICE
                  |
                  v
           CAMPAIGN DASHBOARD
                  |
                  v
             BUSINESS READOUT
```

Create:

- `docs/architecture/SYSTEM_ARCHITECTURE.md`
- `docs/architecture/ARCHITECTURE_DIAGRAM.md`

Include a Mermaid architecture diagram.

## 15.2 MVP, stretch and future production

### MVP

- Offline data pipeline.
- Validated dataset.
- Canonical schema.
- Supported target labels.
- Baseline model.
- Appropriate boosted model if labels permit.
- Time-based evaluation.
- Local FastAPI endpoint.
- Streamlit dashboard.
- Dockerfile.
- Documentation.
- Automated tests.

### Stretch

- MLflow tracking.
- Automated model comparison.
- Batch scoring.
- Drift detection.
- GitHub Actions CI.
- Experiment dashboard.
- Cloud deployment.

### Future production

- Enterprise authentication.
- Role-based access control.
- Secure production data integration.
- Feature store.
- Model registry and controlled promotion.
- Production monitoring.
- Retraining schedule.
- Model governance.
- Online event ingestion.
- Experiment-based uplift optimisation.
- Scaling for the full 12-million-member population.

Do not represent a laptop prototype as a production-ready platform for 12 million members.

---

# 16. FASTAPI SCORING SERVICE

Use FastAPI and Pydantic. Suggested endpoints:

- `GET /health`
- `GET /model-info`
- `POST /score/premium-trade-up`
- `POST /score/membership`
- `POST /score/batch`

Important: an API request containing only a customer ID cannot generate a real prediction unless the application can retrieve the correct feature vector from a documented data source or feature service.

Use one of these documented patterns:

1. Accept a validated feature payload.
2. Retrieve features from a connected, documented feature table.
3. Use a local demonstration database populated with appropriately labelled sample records.

Clearly distinguish local demo infrastructure from real customer-data integration.

Illustrative request:

```json
{
  "customer_id": "PSEUDO_1001",
  "category_id": "CAT_10",
  "as_of_timestamp": "2026-11-12T10:00:00",
  "feature_schema_version": "v1"
}
```

Illustrative response:

```json
{
  "customer_id": "PSEUDO_1001",
  "target": "premium_trade_up",
  "propensity_score": 0.78,
  "model_version": "v1",
  "explanations": [
    "Strong historical category affinity",
    "Frequent recent category purchases"
  ],
  "prediction_timestamp": "2026-11-12T10:00:00"
}
```

These are interface examples, not actual model results.

Implement request/response validation, feature schema validation, missing-value handling, unknown-customer handling, model loading/version reporting, logging, error responses, input-size limits and suitable security protections.

Test successful and failed requests. Generate OpenAPI documentation.

---

# 17. STREAMLIT AND POWER BI DASHBOARD

## 17.1 Prototype interface

Build a professional, business-oriented Streamlit dashboard. Keep the design clean and understandable.

## 17.2 Dashboard pages

### Page 1 — Executive Overview

Display eligible customer count, scored customer count, model name/version, supported objectives, positive base rates, validation date range, top-decile lift, PR-AUC and calibration.

### Page 2 — Premium Trade-Up

Display target category, eligible customers, propensity distribution, top-N customers, selected customer explanations and historical premium purchasing patterns.

### Page 3 — Membership Propensity

Display eligible non-members, propensity distribution, high/medium/low segments, relevant customer history and conversion evaluation results.

### Page 4 — Campaign Simulation

Display selected population, top-N size, scenario conversion estimates, estimated campaign cost if input exists, estimated margin under stated assumptions and experimentally measured incrementality only if supported.

### Page 5 — Model Performance

Display baseline comparison, PR curve, ROC curve, calibration, lift, SHAP, error analysis and limitations.

### Page 6 — Data Quality

Display source, row counts, missingness, duplicate rates, join coverage, date coverage and data-quality status.

## 17.3 UI requirements

Use clear page names, meaningful KPIs, accurate number formatting, consistent labels, chart titles, downloadable reports where appropriate and clear real-versus-synthetic data labelling. Power BI may be added as a formal visualisation extension if available.

---

# 18. DOCKER, CI AND MLOPS

## 18.1 Docker

Create a working Dockerfile with a suitable Python base image, dependencies, working directory, application files, configuration, startup command and health check where appropriate.

Do not include private raw datasets or credentials in the image. Build, run and test the container locally.

## 18.2 Continuous integration

Where practical, create GitHub Actions workflows for dependency installation, formatting/lint checks, type checks where used, unit tests, schema tests and API tests.

Do not make basic repository CI depend on private dataset access.

## 18.3 Model tracking

Consider MLflow for run IDs, dataset identifiers, parameters, metrics, artifacts and model versions. Do not build an elaborate registry if it provides no benefit to the prototype.

## 18.4 Logging and monitoring

Plan for API request logs, model version, prediction timestamps, errors, missing-feature frequency, feature drift, prediction drift and delayed-label performance monitoring.

Avoid logging direct customer identifiers or personal data.

## 18.5 Deployment options

Research current deployment options and limitations before using them. Evaluate local Docker and suitable cloud hosting, including free-tier sleep/idle behaviour, storage, memory, external access, secrets, persistence and model size restrictions.

Do not invent live URLs. A working, tested local service is better than an unusable deployment.

---

# 19. AUTOMATED TESTING STRATEGY

## 19.1 Data tests

Test required columns, data types, primary/foreign key constraints, null thresholds, duplicate handling, date validity, numerical validity and source-to-canonical mappings.

## 19.2 Feature tests

Test observation windows, timestamp cutoffs, customer aggregation, category aggregation, missing-value handling, repeated events and leakage protection.

## 19.3 Label tests

Create controlled fixtures for positive/negative Target A, positive/negative Target B, incomplete outcome windows, repeated coupon exposure, existing membership and invalid membership transitions.

## 19.4 Modelling tests

Test reproducible splits, complete targets, temporal ordering, preprocessing consistency, prediction shape, probability bounds, model persistence and calibration interfaces.

## 19.5 API tests

Test health endpoint, model-info endpoint, valid requests, unknown customer, missing fields, wrong data types, invalid categories, unavailable model, batch limits and error handling.

## 19.6 End-to-end tests

Run a sample flow:

`Data → Validation → Feature Generation → Prediction → API → Dashboard`

Synthetic fixtures may be used for controlled tests, but never as a substitute for empirical project evidence.

---

# 20. GITHUB REPOSITORY AND FILE STRUCTURE

Create and adapt this structure to the actual implementation:

```text
bazaro-propensity-engine/
│
├── README.md
├── LICENSE
├── .gitignore
├── .env.example
├── pyproject.toml
├── requirements.txt
├── Dockerfile
├── docker-compose.yml
├── Makefile
│
├── configs/
│   ├── project.yaml
│   ├── data.yaml
│   ├── features.yaml
│   ├── labels.yaml
│   ├── models.yaml
│   └── evaluation.yaml
│
├── data/
│   ├── raw/
│   ├── interim/
│   ├── processed/
│   ├── external/
│   ├── synthetic/
│   └── README.md
│
├── notebooks/
│   ├── 01_dataset_discovery.ipynb
│   ├── 02_initial_profiling.ipynb
│   ├── 03_data_quality.ipynb
│   ├── 04_eda.ipynb
│   ├── 05_feature_engineering.ipynb
│   ├── 06_target_construction.ipynb
│   └── 07_model_evaluation.ipynb
│
├── src/
│   └── bazaro/
│       ├── __init__.py
│       ├── ingestion/
│       ├── validation/
│       ├── canonical/
│       ├── preprocessing/
│       ├── features/
│       ├── labels/
│       ├── models/
│       ├── evaluation/
│       ├── explainability/
│       ├── api/
│       ├── dashboard/
│       └── monitoring/
│
├── scripts/
│   ├── inspect_environment.py
│   ├── discover_files.py
│   ├── profile_dataset.py
│   ├── validate_data.py
│   ├── build_canonical_tables.py
│   ├── build_features.py
│   ├── build_labels.py
│   ├── train.py
│   ├── evaluate.py
│   └── run_pipeline.py
│
├── tests/
│   ├── unit/
│   ├── integration/
│   ├── data/
│   ├── models/
│   └── api/
│
├── artifacts/
│   ├── models/
│   ├── metrics/
│   └── metadata/
│
├── reports/
│   ├── profiling/
│   ├── data_quality/
│   ├── figures/
│   ├── evaluation/
│   └── business/
│
├── dashboard/
│   └── app.py
│
├── docs/
│   ├── project/
│   ├── data_sourcing/
│   ├── data_dictionary/
│   ├── data_quality/
│   ├── architecture/
│   ├── features/
│   ├── models/
│   ├── model_card/
│   ├── api/
│   ├── deployment/
│   └── presentations/
│
└── .github/
    └── workflows/
        └── ci.yml
```

Create only directories needed. Do not fill the repository with empty placeholder files. Never commit raw data unless its licence permits it and its size/storage approach has been considered.

---

# 21. TECHNICAL DOCUMENTATION

## 21.1 README

The README must contain:

1. Project title.
2. Business context.
3. Problem statement.
4. Objectives.
5. Architecture.
6. Dataset provenance.
7. Data-quality summary.
8. Technology stack.
9. Installation.
10. Configuration.
11. Pipeline execution.
12. Model training.
13. Evaluation.
14. API startup.
15. Dashboard startup.
16. Docker instructions.
17. Tests.
18. Limitations.
19. Training-project context.
20. Future improvements.

Do not include fabricated results.

## 21.2 Data sourcing documentation

Document original provider, exact source URL, access mechanism, licence, coverage, schema, file size, row counts, known quality problems, target feasibility, acquisition date and checksums.

## 21.3 Data-quality report

Include actual validation results, remediation and residual issues.

## 21.4 Architecture documentation

Include system architecture, ER diagram, pipeline flow, API architecture and dashboard integration.

## 21.5 Model card

Document intended use, target definitions, dataset/provenance, features, model type, training method, temporal evaluation, metrics, calibration, explainability, known risks, limitations and responsible-use conditions.

## 21.6 API documentation

Include endpoints, request/response schemas, authentication assumptions, error codes, example requests/responses and local testing instructions.

## 21.7 Reproducibility documentation

A reviewer must be able to understand how to install the environment, obtain approved data, verify it, run the pipeline, generate features, train and evaluate models, start the service/dashboard and run tests.

Keep private dataset retrieval instructions separate from public repository contents where necessary.

---

# 22. PRESENTATION AND DEMONSTRATION

Create a polished 10–12-slide progress/final deck.

Suggested slides:

1. Project overview.
2. Business problem and objectives.
3. Bazaro use case.
4. Dataset research and source selection.
5. Dataset quality and limitations.
6. Canonical schema and architecture.
7. EDA and major findings.
8. Feature engineering and target definition.
9. Model methodology and evaluation.
10. API and dashboard demonstration.
11. Business interpretation and limitations.
12. Future roadmap and conclusion.

Do not fill slides with excessive paragraphs. Prefer clear diagrams, evidence-backed charts, concise findings, labelled metrics and business implications.

Prepare a demonstration script showing:

1. Data source and quality report.
2. Sample model prediction.
3. API request and response.
4. Dashboard customer ranking.
5. Explainability.
6. Business readout.

Distinguish implemented functionality from planned functionality.

---

# 23. DETAILED 21-DAY EXECUTION ROADMAP

For each day maintain the objective, priority, tasks, expected files, estimated hours, dependencies, definition of done, end-of-day checkpoint and unresolved risks.

## PHASE A — DATA FOUNDATION

### DAY 1 — THURSDAY, 12 NOVEMBER

**Priority: P0. Objective: Research and identify reliable datasets.**

Tasks:

1. Inspect workspace.
2. Read project PDFs and framework image.
3. Create requirements document.
4. Inspect Python environment and hardware.
5. Research reputable retail datasets.
6. Search government and institutional repositories.
7. Investigate academic access conditions.
8. Verify original source URLs.
9. Examine licence conditions.
10. Identify file availability.
11. Build comparison matrix.
12. Build target-coverage matrix.

Artifacts:

- `PROJECT_REQUIREMENTS.md`
- `DATASET_COMPARISON_MATRIX.md`
- Initial `DATASET_SHORTLIST.md`
- `SOURCE_LEDGER.csv`
- `DECISION_LOG.md`

Estimated time: 5–6 hours.

Definition of done: several credible candidates investigated, where available; each source has an explicit provenance status; no candidate is described as fully verified without evidence.

### DAY 2 — FRIDAY, 13 NOVEMBER

**Priority: P0 — MANDATORY DATASET CHECKPOINT.**

Tasks:

1. Review shortlisted providers.
2. Verify download terms.
3. Inspect sample files.
4. Confirm schemas.
5. Test file parsing.
6. Verify row counts where files permit.
7. Inspect customer and transaction identifiers.
8. Test preliminary relationships.
9. Assess missingness.
10. Review timestamp validity.
11. Assess coupon availability.
12. Assess membership availability.
13. Score datasets.
14. Select primary and fallback candidates.
15. Prepare mentor escalation if necessary.

Artifacts:

- `DATASET_EVALUATION_REPORT.md`
- `DATASET_DECISION.md`
- `DATASET_MANIFEST.csv`
- Preliminary source data files, if approved and accessible.
- `MENTOR_DATASET_REQUEST.md`

Estimated time: 5–6 hours.

Definition of done: a defensible decision exists. Missing labels or fields are documented and a mentor request is ready where necessary.

### DAY 3 — SATURDAY, 14 NOVEMBER

**Objective: Preserve and register raw data.**

Tasks: download approved data, verify checksums, register files, preserve originals, check formats and build initial ingestion scripts.

Artifacts: raw-data manifest and acquisition log.

Estimated time: 3 hours.

### DAY 4 — SUNDAY, 15 NOVEMBER

**Objective: Conduct initial profiling.**

Tasks: read selected files, inspect data types/columns, calculate missingness, detect duplicates, inspect distributions, check timestamp ranges and assess key relationships.

Artifacts: initial profiling outputs.

Estimated time: 3 hours.

### DAY 5 — MONDAY, 16 NOVEMBER

**Objective: Design canonical data architecture.**

Tasks: identify entities, define table grains, define keys, map available source fields, define cardinalities, draft ER diagram and data dictionary.

Artifacts:

- `ER_DIAGRAM.md`
- `DATA_DICTIONARY.md`
- `CANONICAL_SCHEMA.md`

Estimated time: 5 hours.

### DAY 6 — TUESDAY, 17 NOVEMBER

**Objective: Build data validation and transformation.**

Tasks: implement schema, null, duplicate, key, relationship and date checks; document unusual values and generate quality reports.

Artifacts: validation scripts, quality configuration and preliminary report.

Estimated time: 5 hours.

### DAY 7 — WEDNESDAY, 18 NOVEMBER

**Objective: Complete data foundation sign-off.**

Tasks: finalise source-to-canonical mappings, review cleaning decisions, complete privacy classifications, confirm usable time period, test target feasibility and document residual quality issues.

Artifacts:

- `DATA_QUALITY_REPORT.md`
- `DATA_FOUNDATION_SIGNOFF.md`
- Final target feasibility assessment.

Estimated time: 5 hours.

## PHASE B — ANALYSIS AND MODELLING

### DAY 8 — THURSDAY, 19 NOVEMBER

**Objective: Customer and transaction EDA.**

Tasks: customer distribution, transaction distribution, RFM, basket analysis and product-category distribution.

Artifact: EDA notebook and charts.

Estimated time: 5 hours.

### DAY 9 — FRIDAY, 20 NOVEMBER

**Objective: Temporal and category analytics.**

Tasks: weekend analysis, month-start analysis, seasonal analysis where supported, product affinity and category repeat purchasing.

Artifact: `TEMPORAL_AND_CATEGORY_ANALYSIS.md`.

Estimated time: 5 hours.

### DAY 10 — SATURDAY, 21 NOVEMBER

**Objective: Feature engineering.**

Tasks: create RFM, category, product preference, temporal and behavioural features.

Artifact: feature-generation pipeline.

Estimated time: 4 hours.

### DAY 11 — SUNDAY, 22 NOVEMBER

**Objective: Label construction.**

Tasks: establish prediction timestamps, define outcome windows, build supported labels, validate censoring, identify repeated exposures and run leakage tests.

Artifact: label-construction report and tests.

Estimated time: 4 hours.

### DAY 12 — MONDAY, 23 NOVEMBER

**Objective: Baseline modelling.**

Tasks: construct model datasets, define chronological split, train DummyClassifier and Logistic Regression, evaluate baseline performance.

Artifact: `BASELINE_RESULTS.md`.

Estimated time: 5 hours.

### DAY 13 — TUESDAY, 24 NOVEMBER

**Objective: Gradient boosting.**

Tasks: select suitable boosting library, train candidate model, evaluate class weighting, tune a small number of justified parameters and compare with baselines.

Artifact: `MODEL_COMPARISON.md`.

Estimated time: 5–6 hours.

### DAY 14 — WEDNESDAY, 25 NOVEMBER

**Objective: Model evaluation and explainability.**

Tasks: calculate PR-AUC, top-decile lift and calibration; generate SHAP explanations; perform error analysis and record limitations.

Artifacts:

- `MODEL_EVALUATION_REPORT.md`
- `MODEL_CARD.md`
- Explainability figures.

Estimated time: 5 hours.

## PHASE C — ENGINEERING AND DELIVERY

### DAY 15 — THURSDAY, 26 NOVEMBER

**Objective: Build FastAPI service.**

Tasks: create scoring schemas, load artifacts, implement endpoints, validation, error responses and API documentation.

Artifact: working local API.

Estimated time: 5 hours.

### DAY 16 — FRIDAY, 27 NOVEMBER

**Objective: Docker and integration.**

Tasks: create Dockerfile, build/run container, test health and scoring endpoints, create integration tests.

Artifact: reproducible container.

Estimated time: 5 hours.

### DAY 17 — SATURDAY, 28 NOVEMBER

**Objective: Dashboard foundation.**

Tasks: create Streamlit interface, project overview, scoring interface, model metadata and initial performance charts.

Artifact: Dashboard v1.

Estimated time: 4 hours.

### DAY 18 — SUNDAY, 29 NOVEMBER

**Objective: Campaign analytics.**

Tasks: add category selection, Top-N selection, propensity distribution, individual explanations, scenario calculations and data-quality summary.

Artifact: Dashboard v2.

Estimated time: 4 hours.

### DAY 19 — MONDAY, 30 NOVEMBER

**Objective: Documentation completion.**

Tasks: complete README, data dictionary, sourcing report, quality report, architecture documentation, model card and API documentation.

Artifact: complete documentation package.

Estimated time: 5 hours.

### DAY 20 — TUESDAY, 1 DECEMBER

**Objective: Final integration and quality assurance.**

Tasks: run full pipeline and all tests, validate API/dashboard/Docker, check Git history and README instructions, resolve critical issues and create final risk register.

Artifact: integrated release candidate.

Estimated time: 5–6 hours.

### DAY 21 — WEDNESDAY, 2 DECEMBER

**Objective: Final prototype and demonstration preparation.**

Tasks: final repository audit, final data/model documentation, 10–12-slide deck, demonstration script, technical Q&A, mentor review summary and deferred-work list.

Artifact: three-week project prototype and review package.

Estimated time: 5 hours.

---

# 24. PRIORITY BACKLOG

## P0 — Essential and blocking

- Read project references.
- Dataset discovery.
- Licence verification.
- Download/access verification.
- Critical-field validation.
- Target-label feasibility.
- Canonical schema.
- Data-quality report.
- Leakage-safe target construction.
- Time-based model evaluation.
- Reproducible pipeline.

## P1 — Main deliverables

- EDA.
- Feature engineering.
- Baseline models.
- Gradient boosting where justified.
- Calibration.
- Explainability.
- FastAPI service.
- Streamlit dashboard.
- Docker.
- Tests.
- Model card.
- GitHub documentation.
- Final presentation.

## P2 — Enhancements

- Advanced hyperparameter tuning.
- Advanced uplift models.
- MLflow registry.
- Sophisticated drift monitoring.
- Automated cloud deployment.
- Enterprise authentication.
- Feature store.
- Large-scale batch scoring.
- Full production infrastructure.

Do not allow P2 work to delay core project delivery.

---

# 25. GIT AND VERSION CONTROL

Use meaningful commits, for example:

```text
docs: establish Bazaro project specification
research: document candidate retail datasets
research: verify dataset licence and provenance
data: add approved source manifest
feat: implement raw data profiling
feat: add canonical retail schema
feat: implement key and timestamp validation
feat: add point-in-time feature generation
feat: implement outcome label construction
test: add temporal leakage tests
feat: add baseline propensity models
feat: train and evaluate boosted model
feat: implement calibration and SHAP analysis
feat: build FastAPI scoring endpoints
feat: create Streamlit campaign dashboard
build: containerize scoring application
test: add integration and API tests
docs: complete project reports and model card
```

Do not commit raw data unless the licence permits it and the size/storage approach has been considered. Separate source code, generated data, model artifacts and documentation.

---

# 26. FINAL ACCEPTANCE RUBRIC

## Dataset and research

- [ ] Original provider verified.
- [ ] Licence checked.
- [ ] Download/access verified.
- [ ] Source manifest complete.
- [ ] Schema understood.
- [ ] Dataset quality measured.
- [ ] Primary/fallback decision documented.
- [ ] Target feasibility documented.

## Data engineering

- [ ] Canonical schema created.
- [ ] ER diagram correct.
- [ ] Data dictionary complete.
- [ ] Raw data preserved.
- [ ] Validation pipeline works.
- [ ] Referential integrity evaluated.
- [ ] Privacy rules documented.

## Data science

- [ ] EDA complete for available data.
- [ ] Target definitions explicit.
- [ ] Censoring handled.
- [ ] Features point-in-time safe.
- [ ] Data split chronological.
- [ ] Baseline exists.
- [ ] Advanced model justified.
- [ ] Metrics reported honestly.
- [ ] Explainability included.
- [ ] Limitations documented.

## Engineering

- [ ] Repository structured.
- [ ] Scripts reproducible.
- [ ] Tests pass.
- [ ] API works.
- [ ] Dashboard works.
- [ ] Docker builds.
- [ ] Secrets protected.
- [ ] README usable.

## Business and reporting

- [ ] Top-N selection works.
- [ ] Performance is understandable.
- [ ] Campaign economics documented.
- [ ] Incrementality not misrepresented.
- [ ] Model card complete.
- [ ] 10–12-slide deck complete.
- [ ] Demo script complete.

A checkbox may only be marked complete after verifying the corresponding artifact or test output.

---

# 27. DAILY MENTORING AND EXECUTION PROTOCOL

At the beginning of each working session:

1. Read the sprint plan.
2. Read the previous progress log.
3. Check completed deliverables.
4. Check outstanding P0 blockers.
5. Confirm today's objective.
6. Identify the smallest verifiable implementation sequence.

At the end of each session, generate this report:

## Daily Execution Report

- **Date:**
- **Day number:**
- **Phase:**
- **Objective:**
- **Tasks completed:**
- **Files created:**
- **Files changed:**
- **Research findings:**
- **Dataset findings:**
- **Code changes:**
- **Tests executed:**
- **Actual test results:**
- **Acceptance criteria achieved:**
- **Outstanding blockers:**
- **Decisions made:**
- **Risk changes:**
- **Next day's plan:**
- **Evidence of progress:**

Do not claim that a command ran if it was not executed. Do not report success based on code generation alone. Run code where possible and report actual outcomes.

---

# 28. CLAUDE CODE WORKING RULES

1. Inspect files before editing them.
2. Do not destroy existing work.
3. Prefer targeted changes over wholesale rewrites.
4. Do not overwrite source data.
5. Do not commit credentials.
6. Do not download unverified large files.
7. Do not download restricted datasets without appropriate access.
8. Do not invent file contents.
9. Do not fabricate web citations.
10. Do not fabricate licence information.
11. Do not fabricate dataset quality results.
12. Do not fabricate model metrics.
13. Do not fabricate deployment links.
14. Do not use synthetic data as real evidence.
15. Do not create fake customer histories and present them as real.
16. Do not confuse prediction with causation.
17. Do not build features using post-outcome information.
18. Do not train before data-quality acceptance.
19. Keep code modular.
20. Test substantial changes.
21. Maintain configuration and reproducibility.
22. Document important technical decisions.
23. Ask one precise question only when genuinely blocked.
24. Otherwise continue with clearly documented assumptions.
25. Do not stop at a proposal when the task can safely be executed in the workspace.

If network access, browsing or authentication-dependent downloads are unavailable, say so clearly and provide the exact manual action needed.

---

# 29. FINAL DIRECTIVE

I expect a high-quality, professionally engineered implementation.

I am not interested in a project that merely contains many Python files, attractive dashboards or sophisticated-looking model names.

I want a project in which:

- Every dataset has documented provenance.
- Every relationship has been checked.
- Every feature has a valid temporal definition.
- Every label is constructed correctly.
- Every model is evaluated honestly.
- Every API response is generated from a valid model.
- Every business recommendation can be explained.
- Every result can be reproduced.

**Begin Day 1 execution immediately. The first task is to inspect the workspace, understand the project brief and conduct dataset discovery and verification. The first hard deadline is Friday, 13 November 2026. Make dataset quality the foundation of everything that follows.**

---

# PART II — DAY 1 KICKOFF PROMPT

Use the following prompt after Claude Code has read Part I and inspected the project workspace.

```text
# DAY 1 EXECUTION — DATASET DISCOVERY AND ACQUISITION

We are beginning Day 1 of the Bazaro Premium Trade-Up & Membership Propensity Engine project.

Today is Thursday, 12 November 2026. My immediate deadline is tomorrow, Friday, 13 November 2026.

Focus exclusively on identifying, researching, verifying, comparing and acquiring the most appropriate dataset for this project.

## 1. Workspace inspection

Inspect the repository and confirm that you understand the original project PDF, timeline brochure and framework infographic.

Check:
- Python environment.
- Available storage.
- Available memory.
- Existing project directory and files.
- Network accessibility.
- Dataset download capabilities.
- Available libraries.

Create initial project documentation if it does not already exist.

## 2. Search broadly across the publicly accessible internet — do not limit yourself to the named examples

I want a systematic, internet-wide dataset discovery exercise. Search every relevant source family you can access, including:
- Kaggle Datasets and Kaggle Competitions.
- GitHub repositories, READMEs, releases, repository assets, Git LFS pointers and cited download links.
- Google Dataset Search or equivalent dataset discovery indexes, followed by verification at the original host.
- UCI, OpenML, Hugging Face Datasets and other dataset registries.
- Zenodo, Figshare, Mendeley Data, Harvard Dataverse, other Dataverse repositories, Dryad, OSF, OpenICPSR and university repositories.
- data.gov.in, Indian state/municipal data portals and relevant international government open-data portals.
- AWS Registry of Open Data, Google Cloud/BigQuery public datasets and other official cloud data catalogues.
- Academic papers, supplementary materials, data availability statements, research labs and original retailer/provider websites.
- Other reputable datasets or sources discovered during the search.

Do not stop at dunnhumby, UCI, Instacart, Corporación Favorita or Retailrocket. Treat those as initial leads only. Discover and evaluate additional candidates. Search grocery transactions, supermarket POS, basket data, loyalty, coupons, offer exposure, membership subscriptions, app behaviour, product hierarchy and Indian retail context separately.

Perform at least 20 relevant, distinct queries across at least 6 channel families, and investigate at least 8 credible leads when search results genuinely provide that many. Give meaningful primary-source/schema review to at least 3–5 candidates. Do not pad the shortlist with irrelevant results. If fewer are available, document the search effort and reason.

For every channel/query, record date, exact search phrase, platform, result URLs, candidate discovered, source type, follow-up searches and limitations in `docs/data_sourcing/INTERNET_WIDE_SEARCH_LOG.md`. Maintain `SOURCE_LEDGER.csv` and `DATASET_LONG_LIST.csv`.

Platform-specific requirements:
- **Kaggle:** distinguish datasets from competitions; record dataset slug/competition ID, owner, version/update date, displayed licence, competition rules, registration/acceptance requirements, file listing and actual access status. Use official Kaggle API/CLI only if installed and permitted. Never bypass login or restrictions, and never ask me to paste a private API token into chat.
- **GitHub:** distinguish code from data; inspect README, data-specific licence, repo licence, owner, commit/release history, Git LFS and original-source citations. A repository's software licence does not automatically license its dataset. Treat unexplained re-hosts as unverified until provenance is established.
- **Academic sources:** record DOI, paper, authors, repository terms, access status, dataset version and collection methodology.
- **Government portals:** distinguish customer-level microdata from aggregate statistics; aggregate data may provide context but does not become a supervised customer propensity dataset.
- **Dataset registries/cloud catalogues:** verify whether they are original hosts or mirrors, and check any query, storage, egress or usage costs before acquiring data.

A literal exhaustive crawl of the entire internet is impossible. Do not claim that you searched every website. Conduct the broadest systematic search possible with the available tools, disclose inaccessible/private/unindexed sources and document your search coverage. Do not stop after finding the first convenient result; continue until additional searches mostly return duplicates, irrelevant results or candidates that fail essential requirements.

Investigate:
- dunnhumby — The Complete Journey.
- UCI Online Retail and Online Retail II.
- Instacart Market Basket Analysis.
- Corporación Favorita Grocery Sales Forecasting.
- Retailrocket Recommender System Dataset.
- Suitable Indian government, institutional and academic sources.
- Any stronger candidates found through the wider internet search.

Do not automatically recommend any of these. Evaluate every candidate against the actual Bazaro requirements. Verify at the original provider, not just through a search snippet, blog, Kaggle mirror or GitHub copy.

## 3. Apply strict quality requirements

The selected dataset must be:
- Properly documented.
- Traceable to its original source.
- Legally usable for the intended project.
- Structurally consistent.
- Sufficiently complete.
- Relationally meaningful.
- Temporally reliable.
- Reproducibly accessible.
- Suitable for the actual task being attempted.

Do not prioritise dataset size over quality. Do not recommend incomplete, corrupted or poorly documented data just because it is easy to download.

## 4. Check actual files

For the strongest candidates:
- Verify official download/access.
- Inspect file sizes.
- Inspect column names and data types.
- Calculate missingness.
- Identify duplicate records.
- Check primary keys.
- Check foreign-key relationships.
- Examine timestamp distributions.
- Investigate anomalous quantities and monetary values.
- Check whether transaction and customer histories are coherent.

Generate actual profiling results. Do not claim a check has passed without running it.

## 5. Evaluate both prediction targets separately

For Target A, check whether the data supports:
- Customer identity.
- Product/category identity.
- Premium designation.
- Coupon exposure timestamp.
- Subsequent purchases within 30 days.

For Target B, check whether the data supports:
- Customer activity.
- Existing membership status.
- Membership eligibility.
- Actual membership signup date.
- Ninety-day follow-up.

If either target is unsupported, document that explicitly. Do not fabricate missing labels.

## 6. Deliverables required today

Create or update:
1. `INTERNET_WIDE_SEARCH_LOG.md`
2. `DATASET_LONG_LIST.csv`
3. `DATASET_SHORTLIST.md`
4. `DATASET_COMPARISON_MATRIX.md`
5. `DATASET_EVALUATION_REPORT.md`
6. `DATASET_MANIFEST.csv`
7. `SOURCE_LEDGER.csv`
8. `DECISION_LOG.md`

Prepare the initial quality scorecard.

Recommend:
- One primary dataset.
- One fallback dataset.
- Optional supplementary sources, only if justified.
- Whether an official mentor dataset is required.

## 7. Friday checkpoint preparation

Prepare a clear mentor escalation message if available data cannot support the required objectives. Explain exactly which fields are missing and why they are necessary.

## 8. Final response today

Present findings in this order:
1. Best dataset candidates.
2. Primary-source links.
3. Licence and access conditions.
4. Actual dataset schema.
5. Actual or verified data-size information.
6. Data-quality findings.
7. Customer and transaction relationship coverage.
8. Target A feasibility.
9. Target B feasibility.
10. Quality scores and rankings.
11. Primary and fallback recommendation.
12. Outstanding risks.
13. Friday's exact next actions.

Do not train models. Do not build the dashboard. Do not begin unnecessary feature engineering.

Today's success is a defensible dataset decision and verified data acquisition.

Begin Day 1 execution now.
```

---

# PART III — DAILY CHECK-IN PROMPT

Use this short prompt at the beginning of each subsequent working session:

```text
Continue the Bazaro Premium Trade-Up & Membership Propensity Engine project using the master instructions in this repository.

First inspect:
1. `docs/project/SPRINT_PLAN.md`
2. `docs/project/DAILY_PROGRESS_LOG.md`
3. `docs/project/DECISION_LOG.md`
4. `docs/project/RISK_REGISTER.md`
5. `docs/project/BLOCKER_REGISTER.md`

Determine the current sprint day and phase from the stated project dates and actual progress. Do not assume that the previous day's tasks were completed.

Then:
- Verify the latest completed artifacts.
- Identify outstanding P0 blockers.
- State today's objective and acceptance criteria.
- Execute the highest-priority tasks in small, testable steps.
- Run relevant code and tests.
- Update documentation, decisions and progress logs.
- Report actual outputs, failures, limitations and next steps.

Preserve raw data. Do not fabricate research, data, metrics or test results. Do not train on data that has not passed the quality gate. Keep real, benchmark and synthetic data clearly separated. If blocked, ask one focused question and continue with independent work where possible.

Begin today's execution.
```

---

# PART IV — IMPORTANT PROJECT ACCEPTANCE PRINCIPLES

1. A dataset is not approved merely because it downloads.
2. Dataset size does not establish data quality.
3. A basket dataset does not automatically support coupon propensity.
4. Coupon redemption does not prove coupon exposure.
5. A product-purchase history does not automatically support premium classification.
6. A customer transaction table does not automatically support membership conversion.
7. Unrelated datasets must not be joined as though customer IDs refer to the same people.
8. Synthetic data is allowed for pipeline tests and labelled demonstrations, not for claims of real-world predictive performance.
9. Propensity is not uplift and does not establish causal incremental margin.
10. Negative labels require complete future observation windows.
11. Temporal features must not use information occurring after prediction time.
12. A local, tested prototype is preferable to a fictitious or broken deployment.
13. Every reported metric must have a reproducible evaluation process.
14. If critical fields are unavailable, escalate to the mentor promptly and document the limitation.
15. The Friday, 13 November 2026 dataset gate is the first non-negotiable milestone.

**END OF CLAUDE CODE MASTER PROMPT**

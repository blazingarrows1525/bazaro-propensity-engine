# Knowledge map of the frontend audit

The project's introduction is the [README](../../README.md). This page is the map of the 2026-11-26 frontend audit: every audit document, the README and the code they discuss, joined into one graph. Each link added on top of the original extraction cites the exact document line that states it. It was built with [graphify](https://pypi.org/project/graphifyy/).

**[▶ Open the live, interactive graph](https://blazingarrows1525.github.io/bazaro-propensity-engine/)** (GitHub Pages)

**On this page:** [How the audit fits together](#how-the-audit-fits-together) · [Every bug, its code and its test](#every-bug-the-code-it-changed-and-the-test-that-guards-it) · [Decisions, risks and follow-ups](#decisions-risks-and-follow-ups-and-where-each-is-discussed) · [What each cluster holds](#what-each-cluster-holds) · [Explore it yourself](#explore-it-yourself) · [How it was built](#how-it-was-built)

| | Before (audit documents only) | Now |
|---|--:|--:|
| Sources | 35 documents | 35 audit documents + README + 198 code and config files |
| Nodes | 434 | 1,706 |
| Links | 580 | 3,967 |
| Clusters | 33 | 94 |
| Separate pieces (now mostly small stand-alone code files) | 18 | 25 |
| Largest connected part | 300 of 434 nodes | 1,608 of 1,706 nodes |
| Document nodes cut off from that part | 134 | 0 |

[![Knowledge map](knowledge-map.svg)](knowledge-map.svg)

Circles are clusters of closely linked nodes (area grows with the number of nodes); lines are links between clusters (width grows with the number of links). Indigo clusters are mostly audit documents, teal mostly code, amber a mix of both.

## How the audit fits together

The audit ran in phases. Each phase wrote a report; the findings flowed into one bug register, were fixed with a regression test each, re-checked in a verification matrix and an independent audit, and what could not be closed became an owner action or a follow-up.

```mermaid
flowchart TD
  P0["Phase 0<br/>Repository baseline"] --> P1["Phase 1<br/>File inventory and architecture map"]
  P1 --> RR["Phases 0–2<br/>Initial risk register R-01…R-08"]
  RR --> P3["Phase 3<br/>Design recommendations D-1…D-5"]
  RR --> P4["Phase 4<br/>Accessibility"]
  RR --> P5["Phase 5<br/>Performance and 3D"]
  RR --> P67["Phases 6–7<br/>Data exposure · Security · Dependencies"]
  RR --> P8["Phase 8<br/>Resilience and fault injection"]
  P3 & P4 & P5 & P67 & P8 --> BUG["Bug-fix register<br/>BUG-01…BUG-13, each with a regression test"]
  BUG --> FVM["Final verification matrix"]
  FVM --> P13["Phase 13<br/>Post-fix independent audit"]
  P13 --> OPEN["Open issues<br/>owner actions O-1…O-6 · follow-ups F-01…F-11"]
  P13 --> SUM["Audit summary · guide · demo script"]
  classDef doc fill:#e0e7ff,stroke:#4338ca,color:#111827
  classDef hub fill:#fee2e2,stroke:#b91c1c,color:#111827
  classDef end1 fill:#fef3c7,stroke:#b45309,color:#111827
  class P0,P1,P3,P4,P5,P67,P8,FVM,P13,SUM doc
  class RR,BUG hub
  class OPEN end1
```

| Phase | Report |
|---|---|
| 0 | [Repository baseline (Phase 0)](../../docs/frontend/audit/REPOSITORY_BASELINE.md) |
| 1 | [Frontend inventory and architecture map (Phase 1)](../../docs/frontend/audit/FRONTEND_FILE_INVENTORY.md) |
| 0–2 | [Initial Risk and Issue Register (Phases 0-2)](../../docs/frontend/audit/INITIAL_RISK_REGISTER.md) |
| 3 | [Design Recommendations (Phase 3)](../../docs/frontend/audit/DESIGN_RECOMMENDATIONS.md) |
| 4 | [Accessibility Audit (Phase 4)](../../docs/frontend/audit/ACCESSIBILITY_AUDIT.md) |
| 5 | [Performance and 3D audit (Phase 5)](../../docs/frontend/audit/PERFORMANCE_AUDIT.md) |
| 6–7 | [Data Exposure Audit (Phases 6 and 7)](../../docs/frontend/audit/DATA_EXPOSURE_AUDIT.md) |
| 7 | [Security audit: frontend and BFF (Phase 7)](../../docs/frontend/audit/SECURITY_AUDIT.md) |
| 7.2 | [Dependency Audit (Phase 7.2)](../../docs/frontend/audit/DEPENDENCY_AUDIT.md) |
| 8 | [Resilience and failure-injection report (Phase 8)](../../docs/frontend/audit/RESILIENCE_TEST_REPORT.md) |
| fixes | [Bug-fix register: frontend audit 2026-11-26](../../docs/frontend/BUG_FIX_REGISTER.md) |
| check | [Final verification matrix](../../docs/frontend/FINAL_VERIFICATION_MATRIX.md) |
| 13 | [Post-fix independent audit (Phase 13)](../../docs/frontend/POST_FIX_INDEPENDENT_AUDIT.md) |
| open | [Open issues and next steps](../../docs/frontend/OPEN_ISSUES_AND_NEXT_STEPS.md) |
| summary | [Frontend audit summary (2026-11-26)](../../docs/frontend/FRONTEND_AUDIT_SUMMARY.md) |

## Every bug, the code it changed and the test that guards it

Drawn from the graph: a line from a bug to a file means a sentence about that bug names the file. Red boxes are bugs, blue boxes source files, green boxes tests.

```mermaid
flowchart LR
  bBUG_01["BUG-01<br/>Planner number field: deleting '1…"]:::bug
  bBUG_01 --> fapps_web_e2e_app_spec_ts
  bBUG_01 --> fapps_web_src_components_audit_regressions_test_tsx
  bBUG_01 --> fapps_web_src_components_dashboard_planner_tsx
  bBUG_02["BUG-02<br/>Two /api/health requests on load …"]:::bug
  bBUG_02 --> fapps_web_e2e_api_spec_ts
  bBUG_02 --> fapps_web_src_components_shell_api_status_tsx
  bBUG_03["BUG-03<br/>A score that arrived after switch…"]:::bug
  bBUG_03 --> fapps_web_e2e_api_spec_ts
  bBUG_03 --> fapps_web_src_components_scoring_scoring_playground_tsx
  bBUG_04["BUG-04<br/>An offline browser was reported a…"]:::bug
  bBUG_04 --> fapps_web_e2e_api_spec_ts
  bBUG_04 --> fapps_web_src_components_scoring_scoring_playground_tsx
  bBUG_04 --> fapps_web_src_components_shell_api_status_tsx
  bBUG_04 --> fapps_web_src_lib_schemas_api_ts
  bBUG_05["BUG-05<br/>/api/health and /api/models retur…"]:::bug
  bBUG_05 --> fapps_web_e2e_public_spec_ts
  bBUG_05 --> fapps_web_src_app_api_bff_status_test_ts
  bBUG_05 --> fapps_web_src_app_error_tsx
  bBUG_05 --> fapps_web_src_lib_api_server_ts
  bBUG_06["BUG-06<br/>/api/score buffered the whole bod…"]:::bug
  bBUG_06 --> fapps_web_src_app_api_bff_status_test_ts
  bBUG_06 --> fapps_web_src_app_api_score__target__route_ts
  bBUG_07["BUG-07<br/>The WebGL support probe kept a li…"]:::bug
  bBUG_07 --> fapps_web_src_components_landing_hero_visual_tsx
  bBUG_08["BUG-08<br/>No CI"]:::bug
  bBUG_08 --> f_github_workflows_ci_yml
  bBUG_09["BUG-09<br/>.env.example listed one of five s…"]:::bug
  bBUG_09 --> f_env_example
  bBUG_09 --> fapps_web__env_example
  bBUG_09 --> fapps_web_next_config_ts
  bBUG_10["BUG-10<br/>Dockerfile.web ENV had lost its l…"]:::bug
  bBUG_10 --> fDockerfile_web
  bBUG_11["BUG-11<br/>DESIGN_SYSTEM.md missing the with…"]:::bug
  bBUG_11 --> fapps_web_src_components_provenance_withheld_tsx
  bBUG_12["BUG-12<br/>After the API went down, /api/mod…"]:::bug
  bBUG_12 --> fapps_web_src_lib_api_server_test_ts
  bBUG_12 --> fapps_web_src_lib_api_server_ts
  bBUG_13["BUG-13<br/>Text resized to 200 % (WCAG 1.4.4…"]:::bug
  bBUG_13 --> fapps_web_e2e_a11y_responsive_spec_ts
  bBUG_13 --> fapps_web_src_app_globals_css
  bBUG_13 --> fapps_web_src_components_dashboard_layout_tsx
  bBUG_13 --> fapps_web_src_components_shell_workspace_shell_tsx
  fDockerfile_web["Dockerfile.web"]:::src
  f_env_example[".env.example"]:::src
  f_github_workflows_ci_yml[".github/workflows/ci.yml"]:::src
  fapps_web__env_example[".env.example"]:::src
  fapps_web_next_config_ts["next.config.ts"]:::src
  fapps_web_src_app_api_score__target__route_ts["src/app/api/score/[target]/route.ts"]:::src
  fapps_web_src_app_error_tsx["src/app/error.tsx"]:::src
  fapps_web_src_app_globals_css["src/app/globals.css"]:::src
  fapps_web_src_components_dashboard_layout_tsx["src/components/dashboard/layout.tsx"]:::src
  fapps_web_src_components_dashboard_planner_tsx["src/components/dashboard/planner.tsx"]:::src
  fapps_web_src_components_landing_hero_visual_tsx["src/components/landing/hero-visual.tsx"]:::src
  fapps_web_src_components_provenance_withheld_tsx["src/components/provenance/withheld.tsx"]:::src
  fapps_web_src_components_scoring_scoring_playground_tsx["src/components/scoring/scoring-playground.tsx"]:::src
  fapps_web_src_components_shell_api_status_tsx["src/components/shell/api-status.tsx"]:::src
  fapps_web_src_components_shell_workspace_shell_tsx["src/components/shell/workspace-shell.tsx"]:::src
  fapps_web_src_lib_api_server_ts["src/lib/api/server.ts"]:::src
  fapps_web_src_lib_schemas_api_ts["src/lib/schemas/api.ts"]:::src
  fapps_web_e2e_a11y_responsive_spec_ts["e2e/a11y-responsive.spec.ts"]:::test
  fapps_web_e2e_api_spec_ts["e2e/api.spec.ts"]:::test
  fapps_web_e2e_app_spec_ts["e2e/app.spec.ts"]:::test
  fapps_web_e2e_public_spec_ts["e2e/public.spec.ts"]:::test
  fapps_web_src_app_api_bff_status_test_ts["src/app/api/bff-status.test.ts"]:::test
  fapps_web_src_components_audit_regressions_test_tsx["src/components/audit-regressions.test.tsx"]:::test
  fapps_web_src_lib_api_server_test_ts["src/lib/api/server.test.ts"]:::test
  classDef bug fill:#fee2e2,stroke:#b91c1c,color:#111827
  classDef src fill:#e0e7ff,stroke:#4338ca,color:#111827
  classDef test fill:#dcfce7,stroke:#15803d,color:#111827
```

## Decisions, risks and follow-ups, and where each is discussed

The same short IDs are reused by different document series (for example, Loop 0's F-01 is a finding about stale model versions, while the audit's F-01 is the manual screen-reader pass). The graph keeps each series apart.

<details><summary><b>Owner actions (audit)</b> (6)</summary>

| ID | Documents that mention it |
|---|---|
| O-1: Publication permission for dataset-derived results | [OPEN_ISSUES_AND_NEXT_STEPS.md](../../docs/frontend/OPEN_ISSUES_AND_NEXT_STEPS.md) |
| O-2: Vercel AI-training opt-out | [OPEN_ISSUES_AND_NEXT_STEPS.md](../../docs/frontend/OPEN_ISSUES_AND_NEXT_STEPS.md) |
| O-3: Two tracked 50-row samples keyed by real household IDs | [OPEN_ISSUES_AND_NEXT_STEPS.md](../../docs/frontend/OPEN_ISSUES_AND_NEXT_STEPS.md) |
| O-4: D-23 premium definition | [OPEN_ISSUES_AND_NEXT_STEPS.md](../../docs/frontend/OPEN_ISSUES_AND_NEXT_STEPS.md) |
| O-5: Push and open a pull request for this branch | [OPEN_ISSUES_AND_NEXT_STEPS.md](../../docs/frontend/OPEN_ISSUES_AND_NEXT_STEPS.md) |
| O-6: Deploy the fixes to Vercel | [OPEN_ISSUES_AND_NEXT_STEPS.md](../../docs/frontend/OPEN_ISSUES_AND_NEXT_STEPS.md) |

</details>

<details><summary><b>Follow-ups (audit)</b> (10)</summary>

| ID | Documents that mention it |
|---|---|
| F-01: Manual screen-reader pass (NVDA on Windows, VoiceOver on macOS/iOS) | [FINAL_VERIFICATION_MATRIX.md](../../docs/frontend/FINAL_VERIFICATION_MATRIX.md), [ACCESSIBILITY_AUDIT.md](../../docs/frontend/audit/ACCESSIBILITY_AUDIT.md) |
| F-02: First CI run on GitHub | [OPEN_ISSUES_AND_NEXT_STEPS.md](../../docs/frontend/OPEN_ISSUES_AND_NEXT_STEPS.md) |
| F-03: Throttled-mobile total blocking time above 200 ms on chart-heavy pages | [PERFORMANCE_AUDIT.md](../../docs/frontend/audit/PERFORMANCE_AUDIT.md) |
| F-04: Pixel-level visual regression (toHaveScreenshot) | [FINAL_VERIFICATION_MATRIX.md](../../docs/frontend/FINAL_VERIFICATION_MATRIX.md) |
| F-06: ESLint upgrade (9.39.5 prints an end-of-support notice) | [DEPENDENCY_AUDIT.md](../../docs/frontend/audit/DEPENDENCY_AUDIT.md) |
| F-07: CSP without 'unsafe-inline' | [SECURITY_AUDIT.md](../../docs/frontend/audit/SECURITY_AUDIT.md) |
| F-08: Container image scanning (Trivy or Docker Scout) | [FINAL_VERIFICATION_MATRIX.md](../../docs/frontend/FINAL_VERIFICATION_MATRIX.md), [DEPENDENCY_AUDIT.md](../../docs/frontend/audit/DEPENDENCY_AUDIT.md) |
| F-09: Rate limiting before any public scoring | [OPEN_ISSUES_AND_NEXT_STEPS.md](../../docs/frontend/OPEN_ISSUES_AND_NEXT_STEPS.md) |
| F-10: Mobile check on Vercel itself | [OPEN_ISSUES_AND_NEXT_STEPS.md](../../docs/frontend/OPEN_ISSUES_AND_NEXT_STEPS.md) |
| F-11: Public build downloads chart code on withheld pages (about 120 KB extra on Target A/B, pla | [POST_FIX_INDEPENDENT_AUDIT.md](../../docs/frontend/POST_FIX_INDEPENDENT_AUDIT.md), [PERFORMANCE_AUDIT.md](../../docs/frontend/audit/PERFORMANCE_AUDIT.md) |

</details>

<details><summary><b>Risks (audit)</b> (8)</summary>

| ID | Documents that mention it |
|---|---|
| R-01: Data exposure (owner): Two 50-row CSV samples keyed by real household IDs are tracked in the private repository,  | [DATA_EXPOSURE_AUDIT.md](../../docs/frontend/audit/DATA_EXPOSURE_AUDIT.md) |
| R-02: Hosting (owner): Vercel Hobby AI-training opt-out cannot be read through the API | [INITIAL_RISK_REGISTER.md](../../docs/frontend/audit/INITIAL_RISK_REGISTER.md) |
| R-03: Hosting: Preview share link created on 2026-11-23 | [INITIAL_RISK_REGISTER.md](../../docs/frontend/audit/INITIAL_RISK_REGISTER.md) |
| R-04: Security design: CSP allows 'unsafe-inline' scripts and styles (ADR-08) | [INITIAL_RISK_REGISTER.md](../../docs/frontend/audit/INITIAL_RISK_REGISTER.md) |
| R-05: Performance: Throttled-mobile TBT was 370–620 ms in the 2026-11-23 lab run (Recharts and Radix hydratio | [INITIAL_RISK_REGISTER.md](../../docs/frontend/audit/INITIAL_RISK_REGISTER.md) |
| R-06: Supply chain: ESLint 9.39.5 prints an end-of-support deprecation notice on install | [INITIAL_RISK_REGISTER.md](../../docs/frontend/audit/INITIAL_RISK_REGISTER.md) |
| R-07: Accessibility: No manual screen-reader pass (NVDA / VoiceOver) has been done | [INITIAL_RISK_REGISTER.md](../../docs/frontend/audit/INITIAL_RISK_REGISTER.md) |
| R-08: Product (owner): D-23, the premium definition, is still open | [INITIAL_RISK_REGISTER.md](../../docs/frontend/audit/INITIAL_RISK_REGISTER.md) |

</details>

<details><summary><b>Owner decisions (Loop 1)</b> (5)</summary>

| ID | Documents that mention it |
|---|---|
| O-1: Commit the P0 work, then branch feature/nextjs-frontend from it | [FRONTEND_ARCHITECTURE.md](../../docs/frontend/FRONTEND_ARCHITECTURE.md) |
| O-2: Whether a public deployment is wanted at all, and whether it is "personal or non-commercia | [DEPLOYMENT_COMPARISON.md](../../docs/frontend/DEPLOYMENT_COMPARISON.md), [IMPLEMENTATION_START_AUDIT.md](../../docs/frontend/IMPLEMENTATION_START_AUDIT.md), [RELEASE_CHECKLIST.md](../../docs/frontend/RELEASE_CHECKLIST.md), [REMAINING_IMPROVEMENTS.md](../../docs/frontend/REMAINING_IMPROVEMENTS.md) |
| O-3: Whether a model derived from dunnhumby data may be hosted on a third-party service | [DEPLOYMENT_COMPARISON.md](../../docs/frontend/DEPLOYMENT_COMPARISON.md), [DEPLOYMENT_RUNBOOK.md](../../docs/frontend/DEPLOYMENT_RUNBOOK.md), [FRONTEND_ARCHITECTURE.md](../../docs/frontend/FRONTEND_ARCHITECTURE.md), [IMPLEMENTATION_START_AUDIT.md](../../docs/frontend/IMPLEMENTATION_START_AUDIT.md), [RELEASE_CHECKLIST.md](../../docs/frontend/RELEASE_CHECKLIST.md), [REMAINING_IMPROVEMENTS.md](../../docs/frontend/REMAINING_IMPROVEMENTS.md) |
| O-4: Whether the public demo may include live scoring, or analytics only | [DEPLOYMENT_COMPARISON.md](../../docs/frontend/DEPLOYMENT_COMPARISON.md), [FRONTEND_ARCHITECTURE.md](../../docs/frontend/FRONTEND_ARCHITECTURE.md), [IMPLEMENTATION_START_AUDIT.md](../../docs/frontend/IMPLEMENTATION_START_AUDIT.md) |
| O-5: Git author identity for future commits | [FRONTEND_ARCHITECTURE.md](../../docs/frontend/FRONTEND_ARCHITECTURE.md), [IMPLEMENTATION_START_AUDIT.md](../../docs/frontend/IMPLEMENTATION_START_AUDIT.md), [RELEASE_CHECKLIST.md](../../docs/frontend/RELEASE_CHECKLIST.md), [REMAINING_IMPROVEMENTS.md](../../docs/frontend/REMAINING_IMPROVEMENTS.md) |

</details>

<details><summary><b>Findings (Loop 0)</b> (6)</summary>

| ID | Documents that mention it |
|---|---|
| F-01: stale model versions in the API | [FRONTEND_ADR.md](../../docs/frontend/FRONTEND_ADR.md), [FRONTEND_ARCHITECTURE.md](../../docs/frontend/FRONTEND_ARCHITECTURE.md), [IMPLEMENTATION_START_AUDIT.md](../../docs/frontend/IMPLEMENTATION_START_AUDIT.md) |
| F-02: /health and /models untyped | [IMPLEMENTATION_START_AUDIT.md](../../docs/frontend/IMPLEMENTATION_START_AUDIT.md) |
| F-03: /health error text contains the container path | [IMPLEMENTATION_START_AUDIT.md](../../docs/frontend/IMPLEMENTATION_START_AUDIT.md) |
| F-04: No typed report contract; dashboard broke on a report change | [IMPLEMENTATION_START_AUDIT.md](../../docs/frontend/IMPLEMENTATION_START_AUDIT.md) |
| F-05: Row-level samples (real household keys) in reports/ | [IMPLEMENTATION_START_AUDIT.md](../../docs/frontend/IMPLEMENTATION_START_AUDIT.md) |
| F-06: reports/qa/pytest_summary.txt says 126 tests | [IMPLEMENTATION_START_AUDIT.md](../../docs/frontend/IMPLEMENTATION_START_AUDIT.md) |

</details>

<details><summary><b>Project decisions</b> (2)</summary>

| ID | Documents that mention it |
|---|---|
| D-23: Choose the official premium definition (A, or C at a price share) | [README.md](../../README.md), [BAZARO_DEMO_SCRIPT.md](../../docs/frontend/BAZARO_DEMO_SCRIPT.md), [BAZARO_FRONTEND_GUIDE.md](../../docs/frontend/BAZARO_FRONTEND_GUIDE.md), [OPEN_ISSUES_AND_NEXT_STEPS.md](../../docs/frontend/OPEN_ISSUES_AND_NEXT_STEPS.md), [POST_FIX_INDEPENDENT_AUDIT.md](../../docs/frontend/POST_FIX_INDEPENDENT_AUDIT.md), [RELEASE_CHECKLIST.md](../../docs/frontend/RELEASE_CHECKLIST.md), [INITIAL_RISK_REGISTER.md](../../docs/frontend/audit/INITIAL_RISK_REGISTER.md) |
| D-28 (project decision) | [POST_IMPLEMENTATION_AUDIT.md](../../docs/frontend/POST_IMPLEMENTATION_AUDIT.md), [RELEASE_CHECKLIST.md](../../docs/frontend/RELEASE_CHECKLIST.md) |

</details>

## What each cluster holds

Clusters come from community detection on the links, so a cluster can span several documents and the code they describe. Each name opens its wiki page.

| Cluster | Nodes | Mostly | Most connected nodes | Main source |
|---|--:|---|---|---|
| [Web export and legacy dashboard](wiki/Web_export_and_legacy_dashboard.md) | 78 | code | webexport.py; dashboard/app.py; budget_plan() | [webexport.py](../../src/bazaro/webexport.py) |
| [Point-in-time features](wiki/Point-in-time_features.md) | 77 | code | test_point_in_time.py; point_in_time.py; build_feature_matrix() | [test_point_in_time.py](../../tests/features/test_point_in_time.py) |
| [Synthetic membership (Target B)](wiki/Synthetic_membership_Target_B.md) | 76 | code | test_membership_generator.py; main(); membership.py | [test_membership_generator.py](../../tests/synthetic/test_membership_generator.py) |
| [API proxy and contract](wiki/API_proxy_and_contract.md) | 74 | code | server.ts; api.ts; Security audit: frontend and BFF (Phase 7) | [api.ts](../../apps/web/src/lib/schemas/api.ts) |
| [App shell and file inventory](wiki/App_shell_and_file_inventory.md) | 72 | code | Frontend inventory and architecture map (Phase 1); api-status.tsx; workspace-shell.tsx | [api-status.tsx](../../apps/web/src/components/shell/api-status.tsx) |
| [Uplift study](wiki/Uplift_study.md) | 49 | code | test_uplift.py; main(); train_uplift.py | [test_uplift.py](../../tests/uplift/test_uplift.py) |
| [Release checklist, Loop 10 review](wiki/Release_checklist,_Loop_10_review.md) | 45 | docs | Remaining improvements; Post-implementation audit (Loop 10); Release checklist: web app v1 (local Docker) | [POST_IMPLEMENTATION_AUDIT.md](../../docs/frontend/POST_IMPLEMENTATION_AUDIT.md) |
| [Workspace analytics pages](wiki/Workspace_analytics_pages.md) | 44 | code | target-b/page.tsx; target-a/page.tsx; overview/page.tsx | [layout.tsx](../../apps/web/src/components/dashboard/layout.tsx) |
| [Frontend ADRs and architecture](wiki/Frontend_ADRs_and_architecture.md) | 40 | docs | Frontend Architecture Decision Records; ADR-17 Fail-closed public build; Backend-for-frontend route handlers | [FRONTEND_ADR.md](../../docs/frontend/FRONTEND_ADR.md) |
| [Canonical database](wiki/Canonical_database.md) | 36 | code | canonical.py; validate_canonical(); test_canonical_coupons.py | [canonical.py](../../src/bazaro/db/canonical.py) |
| [Design system and System page](wiki/Design_system_and_System_page.md) | 35 | code | Design System; model-status.tsx; system/page.tsx | [button.tsx](../../apps/web/src/components/ui/button.tsx) |
| [Initial risk register](wiki/Initial_risk_register.md) | 33 | docs | Initial Risk and Issue Register (Phases 0-2); BUG-02: Two /api/health requests on load and two timers on the System page; a slow older reply cou; BUG-03: A score that arrived after switching model or pressing Reset appeared under the newly sele | [INITIAL_RISK_REGISTER.md](../../docs/frontend/audit/INITIAL_RISK_REGISTER.md) |
| [Accessibility audit](wiki/Accessibility_audit.md) | 31 | docs | Accessibility Audit (Phase 4); Frontend Research Ledger; F-01 Manual screen-reader pass (NVDA, VoiceOver) | [ACCESSIBILITY_AUDIT.md](../../docs/frontend/audit/ACCESSIBILITY_AUDIT.md) |
| [Guide: product walkthrough](wiki/Guide-_product_walkthrough.md) | 31 | docs | Analytics workspace (/app, eight pages); Campaign planner; Propensity is not uplift | [BAZARO_FRONTEND_GUIDE.md](../../docs/frontend/BAZARO_FRONTEND_GUIDE.md) |
| [Model metrics, Target B training](wiki/Model_metrics,_Target_B_training.md) | 30 | code | test_baselines.py; evaluate_scores(); train_target_b.py | [test_baselines.py](../../tests/models/test_baselines.py) |
| [Target A labels](wiki/Target_A_labels.md) | 29 | code | test_target_a_labels.py; build_target_a_labels(); _labels_for_purchase_days() | [test_target_a_labels.py](../../tests/data/test_target_a_labels.py) |
| [Web export schema](wiki/Web_export_schema.md) | 28 | code | index.ts; export.ts; export.test.ts | [export.ts](../../apps/web/src/lib/schemas/export.ts) |
| [Design recommendations](wiki/Design_recommendations.md) | 28 | docs | Design Recommendations (Phase 3); BUG-04: An offline browser was reported as "API unreachable"; BUG-11: DESIGN_SYSTEM.md missing the withheld components and diagrams | [DESIGN_RECOMMENDATIONS.md](../../docs/frontend/audit/DESIGN_RECOMMENDATIONS.md) |
| [Open issues and CI](wiki/Open_issues_and_CI.md) | 27 | docs | Open issues and next steps; D-23: Choose the official premium definition (A, or C at a price share); ci.yml | [OPEN_ISSUES_AND_NEXT_STEPS.md](../../docs/frontend/OPEN_ISSUES_AND_NEXT_STEPS.md) |
| [Guide and demo script](wiki/Guide_and_demo_script.md) | 27 | docs | Bazaro frontend and system walkthrough guide; Frontend audit summary (2026-11-26); Bazaro 7-minute demo script | [BAZARO_FRONTEND_GUIDE.md](../../docs/frontend/BAZARO_FRONTEND_GUIDE.md) |
| [Methodology and provenance UI](wiki/Methodology_and_provenance_UI.md) | 26 | code | methodology/page.tsx; (marketing)/page.tsx; provenance.tsx | [provenance.tsx](../../apps/web/src/components/provenance/provenance.tsx) |
| [End-to-end and responsive tests](wiki/End-to-end_and_responsive_tests.md) | 26 | mixed | Bug-fix register: frontend audit 2026-11-26; BUG-01: Planner number field: deleting "10" and typing "25" gave 100; BUG-13: Text resized to 200 % (WCAG 1.4.4): 8 of 10 routes scrolled sideways at 1280 px (page 1303 | [BUG_FIX_REGISTER.md](../../docs/frontend/BUG_FIX_REGISTER.md) |
| [Deployment and publication](wiki/Deployment_and_publication.md) | 26 | docs | Publication Permission Review; DEPLOYMENT_DECISIONS.md; Security and deployment checklist | [PUBLICATION_PERMISSION_REVIEW.md](../../docs/frontend/PUBLICATION_PERMISSION_REVIEW.md) |
| [Verification and performance](wiki/Verification_and_performance.md) | 24 | docs | Final verification matrix; Performance and 3D audit (Phase 5); Post-fix independent audit (Phase 13) | [FINAL_VERIFICATION_MATRIX.md](../../docs/frontend/FINAL_VERIFICATION_MATRIX.md) |
| [Post-deployment audit](wiki/Post-deployment_audit.md) | 23 | docs | Post-deployment audit: public website on Vercel; Independent review (self-review by the same agent); Release path as run | [POST_DEPLOYMENT_AUDIT.md](../../docs/frontend/POST_DEPLOYMENT_AUDIT.md) |
| [Premium tier classification](wiki/Premium_tier_classification.md) | 22 | code | test_premium_tier.py; classify_products(); premium_tier.py | [test_premium_tier.py](../../tests/features/test_premium_tier.py) |
| [Static export approach](wiki/Static_export_approach.md) | 22 | docs | Frontend Architecture (proposal); export_web_data.py; O-5: Git author identity for future commits | [FRONTEND_ARCHITECTURE.md](../../docs/frontend/FRONTEND_ARCHITECTURE.md) |
| [API manifest tests](wiki/API_manifest_tests.md) | 21 | code | create_app(); test_manifest.py; _bundle() | [test_manifest.py](../../tests/api/test_manifest.py) |
| [Project README (introduction)](wiki/Project_README_introduction.md) | 21 | docs | Project README (introduction); Target B — Bazaro Plus membership (SYNTHETIC labels); Synthetic membership layer (Target B) | [README.md](../../README.md) |
| [Bug-fix register](wiki/Bug-fix_register.md) | 21 | docs | BUG-05 /api/health and /api/models returned 200 for errors; Baseline (9397d71) vs final comparison; BUG-08 No CI | [BUG_FIX_REGISTER.md](../../docs/frontend/BUG_FIX_REGISTER.md) |
| [Resilience and fault injection](wiki/Resilience_and_fault_injection.md) | 19 | docs | Resilience and failure-injection report (Phase 8); resilience.spec.ts; OWASP Top 10:2025 mapping | [RESILIENCE_TEST_REPORT.md](../../docs/frontend/audit/RESILIENCE_TEST_REPORT.md) |
| [Loop 0 audits and runbook](wiki/Loop_0_audits_and_runbook.md) | 19 | docs | Implementation Start Audit (Loop 0); Frontend Repository Audit (Loop 0); Dockerfile.web | [IMPLEMENTATION_START_AUDIT.md](../../docs/frontend/IMPLEMENTATION_START_AUDIT.md) |
| [README: services and routes](wiki/README-_services_and_routes.md) | 19 | docs | Next.js web app (landing page and analytics workspace); Scoring API (port 8000); Rule: no licensed data in git or in images | [README.md](../../README.md) |
| [Owner decisions and hosting (Loop 1)](wiki/Owner_decisions_and_hosting_Loop_1.md) | 19 | docs | Deployment Runbook; Research and Technology Decisions (Loop 1); O-3: Whether a model derived from dunnhumby data may be hosted on a third-party service | [DEPLOYMENT_COMPARISON.md](../../docs/frontend/DEPLOYMENT_COMPARISON.md) |
| [Scoring playground](wiki/Scoring_playground.md) | 18 | code | scoring-playground.tsx; ScoringPlayground(); form-logic.ts | [form-logic.ts](../../apps/web/src/components/scoring/form-logic.ts) |
| [API response models](wiki/API_response_models.md) | 18 | code | api/app.py; scoring.py; load_model() | [app.py](../../src/bazaro/api/app.py) |
| [Web export privacy tests](wiki/Web_export_privacy_tests.md) | 18 | code | test_export_web_data.py; _strip(); test_committed_export_is_up_to_date() | [test_export_web_data.py](../../tests/web/test_export_web_data.py) |
| [Baseline models](wiki/Baseline_models.md) | 18 | code | prepare_xy(); baselines.py; main() | [baselines.py](../../src/bazaro/models/baselines.py) |
| [Implementation architecture](wiki/Implementation_architecture.md) | 18 | code | Implementation Architecture; test_api_contract.py; features | [test_api_contract.py](../../tests/web/test_api_contract.py) |
| [3D hero and WebGL probe](wiki/3D_hero_and_WebGL_probe.md) | 17 | code | hero-visual.tsx; HeroVisual(); BUG-07: The WebGL support probe kept a live GPU context | [hero-visual.tsx](https://github.com/blazingarrows1525/bazaro-propensity-engine/blob/f799164b48cc941c40fb92e84111b111e87476fb/apps/web/src/components/landing/hero-visual.tsx) |
| [Purged time split](wiki/Purged_time_split.md) | 17 | code | split.py; time_split(); test_purged_split.py | [test_purged_split.py](../../tests/models/test_purged_split.py) |
| [Rolling-origin check](wiki/Rolling-origin_check.md) | 17 | code | rolling_origin_target_a.py; main(); rolling_origin_folds() | [rolling_origin_target_a.py](../../scripts/rolling_origin_target_a.py) |
| [README: labels, features and pipeline](wiki/README-_labels,_features_and_pipeline.md) | 16 | docs | Eleven-step reproduction pipeline; Python test suite; Purged chronological split (90-day embargo for Target B) | [README.md](../../README.md) |
| [API endpoint tests](wiki/API_endpoint_tests.md) | 15 | code | test_app.py; lifespan(); model_dir() | [test_app.py](../../tests/api/test_app.py) |
| [LightGBM model code](wiki/LightGBM_model_code.md) | 15 | code | to_lgbm_frame(); gbm.py; test_gbm.py | [test_gbm.py](../../tests/models/test_gbm.py) |
| [Evaluation curves and explanations](wiki/Evaluation_curves_and_explanations.md) | 15 | code | explain_model.py; main(); curves.py | [curves.py](../../src/bazaro/evaluation/curves.py) |
| [Chart components](wiki/Chart_components.md) | 14 | code | charts.tsx; LineChart(); BarListChart() | [charts.tsx](../../apps/web/src/components/charts/charts.tsx) |
| [README: Target A evidence](wiki/README-_Target_A_evidence.md) | 14 | docs | Target A — premium trade-up (REAL data); Rolling-origin check over campaign waves; Rule: honest evaluation | [README.md](../../README.md) |
| [Design tokens and chart grammar](wiki/Design_tokens_and_chart_grammar.md) | 14 | docs | Colour Tokens (globals.css / tokens.ts); ADR-07 Recharts with data tables; Colour roles with measured contrast | [DESIGN_SYSTEM.md](../../docs/frontend/DESIGN_SYSTEM.md) |
| [Planner and audit regression tests](wiki/Planner_and_audit_regression_tests.md) | 13 | code | planner.tsx; audit-regressions.test.tsx; DEFS | [audit-regressions.test.tsx](../../apps/web/src/components/audit-regressions.test.tsx) |
| [Model manifest](wiki/Model_manifest.md) | 13 | code | manifest.py; write_manifest(); verify() | [manifest.py](../../src/bazaro/models/manifest.py) |
| [Architecture diagram scripts](wiki/Architecture_diagram_scripts.md) | 13 | code | build_architecture_diagram.py; _base(); text() | [build_architecture_diagram.py](../../scripts/diagrams/build_architecture_diagram.py) |
| [Premium definition sensitivity](wiki/Premium_definition_sensitivity.md) | 13 | code | premium_tier_sensitivity.py; main(); validation_metrics() | [premium_tier_sensitivity.py](../../scripts/premium_tier_sensitivity.py) |
| [Data exposure audit](wiki/Data_exposure_audit.md) | 13 | docs | Data Exposure Audit (Phases 6 and 7); R-01: Data exposure (owner): Two 50-row CSV samples keyed by real household IDs are tracked in the private repository, ; R-01 Household-keyed CSV samples tracked in private repo | [DATA_EXPOSURE_AUDIT.md](../../docs/frontend/audit/DATA_EXPOSURE_AUDIT.md) |
| [Formatting helpers](wiki/Formatting_helpers.md) | 12 | code | format.ts; fmtDecimal(); fmtRatio() | [format.ts](../../apps/web/src/lib/format.ts) |
| [Repository baseline and trust boundaries](wiki/Repository_baseline_and_trust_boundaries.md) | 12 | mixed | Repository baseline (Phase 0); Public build scanner (scripts/scan-public-build.mjs); Fail-closed public build (A06 Insecure Design control) | [REPOSITORY_BASELINE.md](../../docs/frontend/audit/REPOSITORY_BASELINE.md) |
| [Security and dependency audits](wiki/Security_and_dependency_audits.md) | 12 | docs | Dependency Audit (Phase 7.2); F-08: Container image scanning (Trivy or Docker Scout); F-06: ESLint upgrade (9.39.5 prints an end-of-support notice) | [DEPENDENCY_AUDIT.md](../../docs/frontend/audit/DEPENDENCY_AUDIT.md) |
| [Visual direction and 3D hero decisions](wiki/Visual_direction_and_3D_hero_decisions.md) | 12 | docs | Visual Direction (proposal); ADR-10 3D hero gating; three + React Three Fiber 9 procedural hero | [VISUAL_DIRECTION.md](../../docs/frontend/VISUAL_DIRECTION.md) |
| [Loop 0: hosting and parity](wiki/Loop_0-_hosting_and_parity.md) | 11 | docs | Streamlit Dashboard; Vercel Hobby Plan; FastAPI Contract (/health, /models, /score) | [FRONTEND_REPOSITORY_AUDIT.md](../../docs/frontend/FRONTEND_REPOSITORY_AUDIT.md) |
| [Public build scanner](wiki/Public_build_scanner.md) | 10 | code | scan-public-build.mjs; walk(); collect() | [scan-public-build.mjs](../../apps/web/scripts/scan-public-build.mjs) |
| [LightGBM training script](wiki/LightGBM_training_script.md) | 10 | code | main(); train_gbm.py; describe_split() | [train_gbm.py](../../scripts/train_gbm.py) |
| [Guide PDF builder](wiki/Guide_PDF_builder.md) | 9 | code | build_docs_pdf.py; main(); to_html() | [build_docs_pdf.py](../../scripts/build_docs_pdf.py) |
| [Canonical database build](wiki/Canonical_database_build.md) | 9 | code | build_canonical_db.py; main(); write_table() | [build_canonical_db.py](../../scripts/build_canonical_db.py) |
| [Colour tokens and contrast test](wiki/Colour_tokens_and_contrast_test.md) | 8 | code | tokens.test.ts; tokens.ts; COLORS | [tokens.test.ts](../../apps/web/src/lib/tokens.test.ts) |
| [API contract export](wiki/API_contract_export.md) | 8 | code | export_api_contract.py; _normalise(); contract() | [export_api_contract.py](../../scripts/export_api_contract.py) |
| [ScoringModel class](wiki/ScoringModel_class.md) | 6 | code | ScoringModel; .frame(); .score() | [scoring.py](../../src/bazaro/api/scoring.py) |
| [dunnhumby profiling](wiki/dunnhumby_profiling.md) | 6 | code | profile_dunnhumby.py; main(); sha256() | [profile_dunnhumby.py](../../scripts/profile_dunnhumby.py) |
| [API smoke test](wiki/API_smoke_test.md) | 6 | code | smoke_test_api.py; compare(); call() | [smoke_test_api.py](../../scripts/smoke_test_api.py) |
| [Next.js config and CSP](wiki/Next.js_config_and_CSP.md) | 6 | code | next.config.ts; EXPORT_DOCS; ADR-0008 | [next.config.ts](../../apps/web/next.config.ts) |
| [README: uplift and planner](wiki/README-_uplift_and_planner.md) | 6 | docs | Uplift model (stretch goal); README.md (data/raw); Rule: propensity is not uplift | [README.md](../../README.md) |

24 smaller clusters (under 6 nodes each, 56 nodes in all) are listed in the [graph report](GRAPH_REPORT.md).

## Explore it yourself

| File | What it is |
|---|---|
| [graph.html](https://blazingarrows1525.github.io/bazaro-propensity-engine/graph.html) (live) | Interactive graph on GitHub Pages: drag, zoom, search, click a node to see its links and open its source file and cluster wiki on GitHub. The [landing page](https://blazingarrows1525.github.io/bazaro-propensity-engine/) has the overview; [`graph.html`](graph.html) here is graphify's unchanged output, which GitHub shows as source. |
| [GRAPH_TREE.html](https://blazingarrows1525.github.io/bazaro-propensity-engine/GRAPH_TREE.html) (live) | The same graph as a collapsible tree. |
| [knowledge-map-live.gif](knowledge-map-live.gif) | Animated live-motion graph preview. |
| [knowledge-map-network.png](knowledge-map-network.png) | High-resolution dark network overview matching `graph.html`. |
| [knowledge-map.svg](knowledge-map.svg) | The cluster overview above. |
| [wiki/](wiki/index.md) | One page per cluster with its nodes, links and sources. |
| [GRAPH_REPORT.md](GRAPH_REPORT.md) | Hubs, surprising cross-cluster links and suggested questions. |
| [graph.json](graph.json) | The graph itself (node-link JSON), for tools and agents. |

With [graphify](https://pypi.org/project/graphifyy/) installed, ask questions from the repository root:

```bash
graphify path "BUG-01" "planner.tsx" --graph docs/knowledge-map/graph.json
graphify query "fail-closed public build" --graph docs/knowledge-map/graph.json
graphify explain "Final verification matrix" --graph docs/knowledge-map/graph.json
```

## How it was built

- **Sources, all at `master` commit `f799164`:** the 35 audit documents in `docs/frontend/`, the project README (kept as the introduction), and 198 code and config files (the web app, its tests, the Python package, scripts and tests, Dockerfiles and CI).
- **Audit documents:** concepts and relations extracted by reading each document in full (the original 434-node graph, unchanged).
- **README:** extracted the same way, in deep mode.
- **Code:** parsed structurally (functions, classes, imports and calls; no AI). Library symbols outside the repository, such as `DataFrame`, are left out.
- **Cross-links added (846 in the final graph), every one citing a document line:** documents linking to documents (66), documents naming code files (194) or functions (96), IDs mentioned across documents (83), the same ID found in two places (118), bugs naming the files and functions they changed (40), and weakly linked nodes anchored to their document (132).
- **Health check:** 2 links with a missing end and 6 self-links were dropped when the graph was built; no dangling links remain. 215 pairs of nodes had more than one link and are drawn as one.
- **Not included:** the two PDFs and the screenshots (they repeat the Markdown and the pages), and the later 3D-upgrade work, which is not on `master`.

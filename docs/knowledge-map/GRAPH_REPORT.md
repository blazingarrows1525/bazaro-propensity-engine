# Graph Report - Bazaro frontend audit (2026-11-27)

## Corpus Check
- 238 files · ~203,440 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 1706 nodes · 3967 edges · 94 communities (72 shown, 22 thin omitted)
- Extraction: 94% EXTRACTED · 6% INFERRED · 0% AMBIGUOUS · INFERRED: 222 edges (avg confidence: 0.86)
- Token cost: the README extraction used about 267,000 AI tokens; code parsing and the cross-links used none. The original 35-document extraction was not metered.

## Graph Freshness
- Built from commit: `77836e08`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Web export and legacy dashboard
- Point-in-time features
- Synthetic membership (Target B)
- API proxy and contract
- App shell and file inventory
- Uplift study
- Release checklist, Loop 10 review
- Workspace analytics pages
- Frontend ADRs and architecture
- Canonical database
- Design system and System page
- Initial risk register
- Accessibility audit
- Guide: product walkthrough
- Model metrics, Target B training
- Target A labels
- Web export schema
- Design recommendations
- Open issues and CI
- Guide and demo script
- End-to-end and responsive tests
- Methodology and provenance UI
- Deployment and publication
- Verification and performance
- Post-deployment audit
- Static export approach
- Premium tier classification
- Project README (introduction)
- Bug-fix register
- API manifest tests
- Resilience and fault injection
- Loop 0 audits and runbook
- README: services and routes
- Owner decisions and hosting (Loop 1)
- Scoring playground
- Implementation architecture
- Baseline models
- API response models
- Web export privacy tests
- 3D hero and WebGL probe
- Rolling-origin check
- Purged time split
- README: labels, features and pipeline
- Evaluation curves and explanations
- API endpoint tests
- LightGBM model code
- Chart components
- README: Target A evidence
- Design tokens and chart grammar
- Planner and audit regression tests
- Data exposure audit
- Architecture diagram scripts
- Premium definition sensitivity
- Model manifest
- Repository baseline and trust boundaries
- Security and dependency audits
- Formatting helpers
- Visual direction and 3D hero decisions
- Loop 0: hosting and parity
- Public build scanner
- LightGBM training script
- Canonical database build
- Guide PDF builder
- Colour tokens and contrast test
- API contract export
- Next.js config and CSP
- README: uplift and planner
- dunnhumby profiling
- API smoke test
- ScoringModel class
- Small: schema
- Small: build_frontend_diagrams.py
- Small: profile_uci_online_retail_ii.py
- Small: pages.test.tsx
- Small: lineage.tsx
- Small: eda_dunnhumby.py
- Small: route.ts
- Small: robots.ts
- Small: postcss.config.mjs

## God Nodes (most connected - your core abstractions)
1. `Project README (introduction)` - 75 edges
2. `Bug-fix register: frontend audit 2026-11-26` - 66 edges
3. `Frontend inventory and architecture map (Phase 1)` - 62 edges
4. `Initial Risk and Issue Register (Phases 0-2)` - 57 edges
5. `Design System` - 52 edges
6. `Open issues and next steps` - 46 edges
7. `Frontend Architecture Decision Records` - 44 edges
8. `Bazaro frontend and system walkthrough guide` - 36 edges
9. `Data Exposure Audit (Phases 6 and 7)` - 34 edges
10. `Implementation Architecture` - 34 edges

## Surprising Connections (you probably didn't know these)
- `Data Exposure Audit (Phases 6 and 7)` --references--> `EXPORT_DOCS`  [EXTRACTED]
  docs/frontend/audit/DATA_EXPOSURE_AUDIT.md → apps/web/next.config.ts
- `Data Exposure Audit (Phases 6 and 7)` --references--> `PRIVATE`  [EXTRACTED]
  docs/frontend/audit/DATA_EXPOSURE_AUDIT.md → apps/web/scripts/scan-public-build.mjs
- `Frontend Implementation Progress` --references--> `budget_plan()`  [EXTRACTED]
  docs/frontend/FRONTEND_IMPLEMENTATION_PROGRESS.md → src/bazaro/dashboard/data.py
- `Frontend Repository Audit (Loop 0)` --references--> `ScoringError`  [EXTRACTED]
  docs/frontend/FRONTEND_REPOSITORY_AUDIT.md → src/bazaro/api/scoring.py
- `Frontend Repository Audit (Loop 0)` --references--> `rolling_frame()`  [EXTRACTED]
  docs/frontend/FRONTEND_REPOSITORY_AUDIT.md → src/bazaro/dashboard/data.py

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Baseline confirmed defects with reproductions (BUG-01..07)** — docs_frontend_audit_initial_risk_register_bug_01, docs_frontend_audit_initial_risk_register_bug_02, docs_frontend_audit_initial_risk_register_bug_03, docs_frontend_audit_initial_risk_register_bug_04, docs_frontend_audit_initial_risk_register_bug_05, docs_frontend_audit_initial_risk_register_bug_06, docs_frontend_audit_initial_risk_register_bug_07, docs_frontend_audit_initial_risk_register_baseline_probes [EXTRACTED 1.00]
- **Live scoring flow from playground to verified model** — docs_frontend_bazaro_frontend_guide_scoring_playground, docs_frontend_bazaro_frontend_guide_bff_live_scoring, docs_frontend_bazaro_frontend_guide_fastapi_scoring_service, docs_frontend_bazaro_frontend_guide_model_fingerprint_verification [EXTRACTED 1.00]
- **Fail-closed public build enforcement** — docs_frontend_publication_permission_review_bazaro_data_publication, docs_frontend_publication_permission_review_scan_public_build, apps_web_src_lib_deployment_test, docs_frontend_deployment_runbook_build_public, docs_frontend_deployment_runbook_two_builds [EXTRACTED 1.00]
- **Hosting options compared for the stack** — docs_frontend_deployment_comparison_vercel_hobby, docs_frontend_deployment_comparison_render_free, docs_frontend_deployment_comparison_selfhost_dev, docs_frontend_deployment_comparison_local_docker_only [EXTRACTED 1.00]
- **Items that need the owner (decisions or account access)** — docs_frontend_open_issues_and_next_steps_o_1, docs_frontend_open_issues_and_next_steps_o_2, docs_frontend_open_issues_and_next_steps_o_3, docs_frontend_open_issues_and_next_steps_o_4, docs_frontend_open_issues_and_next_steps_o_5, docs_frontend_open_issues_and_next_steps_o_6 [EXTRACTED 1.00]
- **Layered public-build data exposure controls** — docs_frontend_audit_data_exposure_audit_webexport_allowlist, docs_frontend_audit_data_exposure_audit_docker_build_context, docs_frontend_audit_data_exposure_audit_bazaro_data_publication, docs_frontend_audit_data_exposure_audit_scan_public_build, docs_frontend_audit_data_exposure_audit_bff_path_stripping [EXTRACTED 1.00]
- **Dockerised serving stack (API, web app, legacy dashboard, model bundles)** — readme_docker_compose, readme_scoring_api, readme_nextjs_web_app, readme_streamlit_dashboard, readme_model_bundles [EXTRACTED 1.00]
- **Eleven-step reproduction pipeline (canonical DB to web export)** — readme_eleven_step_pipeline, readme_canonical_database, readme_private_label_label, readme_point_in_time_features, readme_logistic_regression_calibrated, readme_lightgbm_calibrated, readme_shap_explanations, readme_rolling_origin_check, readme_premium_tier_sensitivity, readme_synthetic_membership_layer, readme_model_bundles, readme_web_data_export [EXTRACTED 1.00]
- **Rules this project keeps** — readme_rule_provenance_always_visible, readme_rule_no_synthetic_outside_target_b, readme_rule_no_leakage, readme_rule_honest_evaluation, readme_rule_propensity_is_not_uplift, readme_rule_no_licensed_data_in_git [EXTRACTED 1.00]
- **API status and stale-response fixes in the health/scoring layer** — docs_frontend_bug_fix_register_bug_02, docs_frontend_bug_fix_register_bug_03, docs_frontend_bug_fix_register_bug_04, docs_frontend_bug_fix_register_bug_05, docs_frontend_bug_fix_register_bug_12, docs_frontend_bug_fix_register_shared_health_store, docs_frontend_bug_fix_register_httpstatusfor [INFERRED 0.85]
- **Honest-framing caveats: not uplift, synthetic Target B, undecided premium** — docs_frontend_bazaro_frontend_guide_propensity_is_not_uplift, docs_frontend_bazaro_frontend_guide_target_b_membership_synthetic, docs_frontend_bazaro_frontend_guide_d_23_premium_definition, docs_frontend_bazaro_demo_script_research_prototype_framing [INFERRED 0.85]
- **Data exposure controls: aggregate export, publication gate, BFF, fail-closed** — docs_frontend_bazaro_frontend_guide_results_data_path, docs_frontend_bazaro_frontend_guide_publication_gate, docs_frontend_bazaro_frontend_guide_bff_live_scoring, docs_frontend_bazaro_frontend_guide_fail_closed, docs_frontend_bazaro_frontend_guide_results_withheld_public_build [INFERRED 0.85]
- **BFF scoring request hardening** — docs_frontend_audit_security_audit_ssrf_target_allowlist, docs_frontend_audit_security_audit_bounded_body_read, docs_frontend_audit_security_audit_sanitise, docs_frontend_audit_security_audit_bug_05, docs_frontend_audit_frontend_file_inventory_live_scoring_data_flow [INFERRED 0.85]
- **Static export pipeline with validation and leak scanning** — scripts_export_web_data, docs_frontend_frontend_architecture_zod_schemas, docs_frontend_implementation_architecture_validate_export, apps_web_scripts_scan_public_build, docs_frontend_implementation_architecture_data_contract_inventory [INFERRED 0.85]
- **Fail-closed public deployment controls** — docs_frontend_audit_frontend_file_inventory_two_builds, docs_frontend_audit_security_audit_fail_closed_public_build, docs_frontend_audit_frontend_file_inventory_public_build_scan, docs_frontend_audit_repository_baseline_trust_boundaries, docs_frontend_audit_repository_baseline_web_build_context [INFERRED 0.85]
- **3D landing hero design, tech choice and gating** — docs_frontend_visual_direction_3d_hero_concept, docs_frontend_research_and_tech_decisions_r3f_3d, docs_frontend_frontend_adr_adr_10_hero_gating, docs_frontend_frontend_adr_adr_05_react_pin [INFERRED 0.85]
- **Honest API health and model state reporting** — docs_frontend_audit_resilience_test_report_degraded_health_state, docs_frontend_audit_resilience_test_report_504_vs_502, docs_frontend_audit_resilience_test_report_health_cache, docs_frontend_audit_resilience_test_report_checksum_mismatch, docs_frontend_audit_resilience_test_report_bug_12 [INFERRED 0.85]
- **REAL / SYNTHETIC / EXTERNAL STUDY provenance labelling across docs and components** — docs_frontend_frontend_architecture_provenance_labelling, docs_frontend_design_system_provenancebadge, docs_frontend_design_system_syntheticbanner, docs_frontend_visual_direction_colour_roles, docs_frontend_design_system_chart_grammar [INFERRED 0.85]
- **Prerequisites for public live scoring** — docs_frontend_deployment_runbook_public_live_scoring_blocked, docs_frontend_deployment_comparison_owner_decisions_o2_o3_o4, docs_frontend_frontend_repository_audit_cloud_scoring_blockers, docs_frontend_deployment_comparison_model_bundles, docs_frontend_deployment_runbook_manifest_json [INFERRED 0.85]
- **Accessibility decisions backed by research sources** — docs_frontend_audit_frontend_research_ledger_recharts_accessibility, docs_frontend_audit_frontend_research_ledger_motion_accessibility, docs_frontend_audit_frontend_research_ledger_radix_dialog, docs_frontend_audit_frontend_research_ledger_sc_2_4_11_focus_not_obscured, docs_frontend_audit_accessibility_audit_chart_accessible_alternatives, docs_frontend_audit_accessibility_audit_reduced_motion, docs_frontend_audit_accessibility_audit_mobile_drawer_focus_trap, docs_frontend_audit_accessibility_audit_scroll_padding_top [INFERRED 0.85]
- **Successive frontend audit passes from implementation to final verification** — docs_frontend_post_implementation_audit, docs_frontend_post_deployment_audit, docs_frontend_bug_fix_register, docs_frontend_post_fix_independent_audit, docs_frontend_final_verification_matrix [INFERRED 0.85]

## Communities (94 total, 22 thin omitted)

### Community 0 - "Web export and legacy dashboard"
Cohesion: 0.06
Nodes (59): ApiUnavailable, base_url(), _call(), health(), models(), score(), fmt_x(), metric_row() (+51 more)

### Community 1 - "Point-in-time features"
Cohesion: 0.05
Nodes (44): feature_report(), leakage_audit(), load_tables(), log(), main(), perturb_future(), write_markdown(), build_feature_matrix() (+36 more)

### Community 2 - "Synthetic membership (Target B)"
Cohesion: 0.05
Nodes (46): leakage_audit(), load(), log(), main(), quartile_join_rates(), write_md(), embargo_split(), build_target_b_labels() (+38 more)

### Community 3 - "API proxy and contract"
Cohesion: 0.06
Nodes (62): dynamic, GET(), dynamic, GET(), dynamic, fail(), json(), POST() (+54 more)

### Community 4 - "App shell and file inventory"
Cohesion: 0.05
Nodes (54): inter, metadata, spaceGrotesk, viewport, MarketingLayout(), NotFound(), metadata, WorkspaceLayout() (+46 more)

### Community 5 - "Uplift study"
Cohesion: 0.07
Nodes (29): log(), main(), bootstrap(), evaluate(), log(), main(), write_md(), aggregate_purchases() (+21 more)

### Community 6 - "Release checklist, Loop 10 review"
Cohesion: 0.06
Nodes (40): HealthResponse, ModelHealth, ModelMetadata, ModelTestMetrics, Reason, ScoreRequest, ScoreResponse, ScoreResult (+32 more)

### Community 7 - "Workspace analytics pages"
Cohesion: 0.23
Nodes (32): metadata, PlannerPage(), DataQualityPage(), metadata, ExplainabilityPage(), metadata, metadata, OverviewPage() (+24 more)

### Community 8 - "Frontend ADRs and architecture"
Cohesion: 0.07
Nodes (24): WithheldNotice / WithheldPage, Frontend Architecture Decision Records, PUBLICATION_PERMISSION_REVIEW.md, BAZARO_API_ORIGIN (server-only), Backend-for-frontend route handlers, Model artifact route with SHA256 manifest, OpenAPI-generated types (api.gen.ts), Scoring Playground (+16 more)

### Community 9 - "Canonical database"
Cohesion: 0.07
Nodes (19): build_bridge_coupon_product(), build_dim_calendar(), build_dim_campaign(), build_dim_coupon(), build_dim_customer(), build_dim_product(), build_dim_store(), build_fact_campaign_exposure() (+11 more)

### Community 10 - "Design system and System page"
Cohesion: 0.12
Nodes (28): RouteError(), metadata, ScoringPage(), metadata, PublicSystem(), SystemPage(), ErrorState(), NotConfiguredState() (+20 more)

### Community 11 - "Initial risk register"
Cohesion: 0.09
Nodes (29): npm audit: 0 vulnerabilities in 670 packages, Next.js Content Security Policy guide, Vercel preview sharing and deployment protection docs, web.dev Web Vitals and lab vs field data, Initial Risk and Issue Register (Phases 0-2), Baseline Playwright probes R1-R11, BUG-02 Health polled once per widget, BUG-03 Stale score shown after model switch (+21 more)

### Community 12 - "Accessibility audit"
Cohesion: 0.09
Nodes (30): Accessibility Audit (Phase 4), A11Y-01 Collapse button lacked aria-controls, axe-core WCAG 2.2 automated checks (10 routes, local and public builds), BUG-13 Reflow with text at 200%, Manual screen-reader pass (NVDA / VoiceOver), follow-up F-01, Mobile drawer focus trap (Radix Dialog), Provenance badges REAL / SYNTHETIC / EXTERNAL STUDY (not colour alone), Reduced motion handling (prefers-reduced-motion, MotionConfig) (+22 more)

### Community 13 - "Guide: product walkthrough"
Cohesion: 0.08
Nodes (27): Demo fallback path when API or models unavailable, Timed route-by-route demo script, 3D basket hero with SVG fallback, Analytics workspace (/app, eight pages), BFF live scoring path (/api/score), Campaign planner, Data quality page and lineage diagram, Demo checklist (5-8 minutes) (+19 more)

### Community 14 - "Model metrics, Target B training"
Cohesion: 0.11
Nodes (17): cluster_bootstrap(), _f(), log(), main(), write_md(), evaluate_scores(), expected_calibration_error(), pr_auc() (+9 more)

### Community 15 - "Target A labels"
Cohesion: 0.11
Nodes (13): main(), build_target_a_labels(), campaign_target_commodities(), _fixtures(), _labels_for_purchase_days(), test_boundary_half_open_window(), test_censoring_excludes_incomplete_window(), test_flag_mode_requires_the_flag_column() (+5 more)

### Community 16 - "Web export schema"
Cohesion: 0.12
Nodes (24): dataQuality, explainability, exportIndex, load(), planner, withheldDoc(), DataQualityDoc, ExplainabilityDoc (+16 more)

### Community 17 - "Design recommendations"
Cohesion: 0.10
Nodes (23): Contrast tokens test (tokens.test.ts), three / @react-three/fiber (landing hero only), Design Recommendations (Phase 3), D-1 Make planner input errors visible, D-2 Offline visibly different from API down, D-3 Document withheld components in design system, D-4 Pixel-level visual regression (toHaveScreenshot, P2), D-5 Dark theme (not planned) (+15 more)

### Community 18 - "Open issues and CI"
Cohesion: 0.11
Nodes (26): R-08 D-23 premium definition still open, Open issues and next steps, F-07 CSP without unsafe-inline, F-09 Rate limiting before any public scoring, F-10 Mobile check on Vercel itself, O-2 Vercel AI-training opt-out, O-3 Two tracked 50-row samples keyed by real household IDs, O-4 D-23 premium definition (+18 more)

### Community 19 - "Guide and demo script"
Cohesion: 0.09
Nodes (15): Bazaro 7-minute demo script, Before you start setup (stack healthy, 2/2 models loaded), One-page quick demo checklist, Bazaro frontend and system walkthrough guide, Bazaro Frontend and System Walkthrough Guide, D-23 premium definition open decision, Docker Compose stack (api, dashboard, web), Limitations and future work (+7 more)

### Community 20 - "End-to-end and responsive tests"
Cohesion: 0.14
Nodes (16): SHOT_WIDTHS, PUBLIC_URL, ROUTES, WIDTHS, Audit bug fixes BUG-01 to BUG-13 and A11Y-01, GitHub Actions CI workflow (.github/workflows/ci.yml), Bug-fix register: frontend audit 2026-11-26, A11Y-01 Sidebar collapse button lacked aria-controls (+8 more)

### Community 21 - "Methodology and provenance UI"
Cohesion: 0.16
Nodes (21): H2(), metadata, MethodologyPage(), TOC, LandingPage(), metadata, SectionHead(), STEPS (+13 more)

### Community 22 - "Deployment and publication"
Cohesion: 0.10
Nodes (20): load(), DEPLOYMENT_DECISIONS.md, Vercel Authentication / Deployment Protection, Vercel Project bazaro-propensity-engine-web, npm run build:public, Two Builds from One Codebase (local vs public), O-1 Publication permission for dataset-derived results, Target B synthetic status labelled everywhere (+12 more)

### Community 23 - "Verification and performance"
Cohesion: 0.13
Nodes (23): Performance and 3D audit (Phase 5), 3D hero checks (WebGL fallback, DPR cap, disposal, reduced motion), BUG-07 probe WebGL context release, Lighthouse lab results (LCP <= 0.91 s, CLS 0, A11y 100), TBT above 200 ms from Recharts/Radix hydration (F-03), BUG-13 Horizontal overflow with text resized to 200% (WCAG 1.4.4), Vitest testTimeout raised 5 s to 20 s, Final verification matrix (+15 more)

### Community 24 - "Post-deployment audit"
Cohesion: 0.12
Nodes (20): P0 acceptance criteria (brief section 19), Public build and output scan (788 markers, none found), Scanner negative test (full-data build fails, 6,118 hits), Target A and B separate and correctly labelled, Post-deployment audit: public website on Vercel, Search indexing off (robots disallow, X-Robots-Tag noindex), P2 Vercel Node 24.x setting ignored for engines Node 26.x, P2 Temporary preview share link (+12 more)

### Community 25 - "Static export approach"
Cohesion: 0.13
Nodes (17): LineageDiagram / ArchitectureDiagram, Frontend Architecture (proposal), Approach A: static allowlisted export, Frontend backlog (P0/P1/P2), Campaign Planner, Streamlit legacy dashboard, Workspace routes (/app/*), Zod schemas for export validation (+9 more)

### Community 26 - "Premium tier classification"
Cohesion: 0.18
Nodes (15): classify_products(), _number(), parse_size(), _reference_prices(), _tier(), _products(), test_definition_c_ranks_private_label_only_among_private_label(), test_metadata_columns_are_recorded() (+7 more)

### Community 27 - "Project README (introduction)"
Cohesion: 0.19
Nodes (19): ARCHITECTURE.md, TARGET_B_LABEL_SPEC.md, DPDP_GOVERNANCE_NOTE.md, MODEL_CARD_TARGET_B.md, README.md (docs/presentations), PROJECT_PROGRESS.md, TARGET_B_SYNTHETIC_ASSUMPTIONS.md, Project README (introduction) (+11 more)

### Community 28 - "Bug-fix register"
Cohesion: 0.13
Nodes (20): BUG-02 Duplicate /api/health requests and timers, BUG-03 Stale score shown after model switch or Reset, BUG-04 Offline browser reported as API unreachable, BUG-05 /api/health and /api/models returned 200 for errors, BUG-06 /api/score buffered whole body before 64 KB cap, BUG-08 No CI, BUG-12 Stale cached /api/models success after API went down, CI workflow .github/workflows/ci.yml (web, python, public jobs) (+12 more)

### Community 29 - "API manifest tests"
Cohesion: 0.14
Nodes (14): create_app(), health(), _bundle(), client(), test_missing_model_degrades_health_and_returns_503(), test_real_target_a_model_agrees_with_direct_scoring(), models_with_manifest(), test_api_reports_manifest_versions_as_verified() (+6 more)

### Community 30 - "Resilience and fault injection"
Cohesion: 0.12
Nodes (14): Data flow: aggregate export to the screen (Zod-validated at build), Resilience and failure-injection report (Phase 8), Resilience acceptance criteria (brief §12), BUG-12 stale cached metadata after a failure, Model checksum mismatch against MANIFEST.json, Degraded health state (never false healthy), Three-layer failure injection (containers, browser, unit upstream), BFF 15 s health cache with ?fresh=1 bypass (+6 more)

### Community 31 - "Loop 0 audits and runbook"
Cohesion: 0.16
Nodes (13): Frontend Repository Audit (Loop 0), Blockers to Cloud Scoring, Finding F-01: Stale Model Versions in API, Placeholder Git Author Identity, Implementation Start Audit (Loop 0), Allowlisted Export with Zod Schemas, Findings F-01 to F-06 Resolutions, F-01: stale model versions in the API (+5 more)

### Community 32 - "README: services and routes"
Cohesion: 0.20
Nodes (18): API.md, DASHBOARD.md, API smoke test, bazaro Python package (src/bazaro/), Docker Compose runtime, Limitation: local prototypes with no authentication, Model bundles (artifacts/models/), Next.js web app (landing page and analytics workspace) (+10 more)

### Community 33 - "Owner decisions and hosting (Loop 1)"
Cohesion: 0.19
Nodes (19): Deployment Comparison, FastAPI + LightGBM API Image, Local Docker Only (Option 5), Model Bundles (licensed-derived joblib), Owner Decisions O-2 / O-3 / O-4, Render Free Web Service, Selfhost.dev, Deployment Runbook (+11 more)

### Community 34 - "Scoring playground"
Cohesion: 0.26
Nodes (15): buildRecord(), FAMILY_LABEL, familyOf(), groupFeatures(), initialInputs(), Inputs, ORDER, outsideRange() (+7 more)

### Community 35 - "Implementation architecture"
Cohesion: 0.11
Nodes (4): features, Implementation Architecture, Runtime modes (local Docker vs analytics-only), web-public analytics-only preview service

### Community 36 - "Baseline models"
Cohesion: 0.19
Nodes (13): log(), main(), _row(), segment_metrics(), write_markdown(), make_dummy_pipeline(), make_logistic_pipeline(), make_preprocessor() (+5 more)

### Community 37 - "API response models"
Cohesion: 0.14
Nodes (11): HealthResponse, ModelHealth, ModelMetadata, ModelTestMetrics, Reason, ScoreRequest, ScoreResponse, ScoreResult (+3 more)

### Community 38 - "Web export privacy tests"
Cohesion: 0.12
Nodes (3): _strip(), test_committed_export_is_up_to_date(), test_no_real_sample_row_values_leak_into_the_export()

### Community 39 - "3D hero and WebGL probe"
Cohesion: 0.19
Nodes (12): HeroFallback(), BasketFrame(), Composition(), HeroScene(), useAssets(), HeroScene, HeroVisual(), Mode (+4 more)

### Community 40 - "Rolling-origin check"
Cohesion: 0.19
Nodes (11): calibrated(), fit_lgbm_fixed(), fit_lr(), log(), main(), plot(), seg_metrics(), write_md() (+3 more)

### Community 41 - "Purged time split"
Cohesion: 0.21
Nodes (10): _purge_masks(), purge_report(), _raw_folds(), time_split(), _frame(), test_purge_can_be_switched_off_for_comparison_only(), test_purge_report_counts_every_row(), test_real_folds_are_mature() (+2 more)

### Community 42 - "README: labels, features and pipeline"
Cohesion: 0.17
Nodes (13): FEATURE_DICTIONARY.md, Decision D-23 (official premium definition), Eleven-step reproduction pipeline, Half-open 30-day label window, LightGBM, calibrated, Project mentor, Point-in-time features (62, with leakage audit), Premium definitions A, B and C (premium tier sensitivity) (+5 more)

### Community 43 - "Evaluation curves and explanations"
Cohesion: 0.19
Nodes (7): log(), main(), write_markdown(), decile_table(), reliability_table(), test_decile_table_has_ten_rows_cumulative_lift_and_top_row_matches_top_decile_lift(), test_reliability_table_bins_predictions_and_reports_observed_rate()

### Community 45 - "LightGBM model code"
Cohesion: 0.22
Nodes (6): fit_lgbm(), to_lgbm_frame(), _matrix(), test_fit_lgbm_early_stops_on_validation_and_outputs_probabilities(), test_fit_lgbm_is_deterministic_with_fixed_seed(), test_to_lgbm_frame_makes_categoricals_category_dtype_and_keeps_nan()

### Community 46 - "Chart components"
Cohesion: 0.31
Nodes (13): axis, BarListChart(), ColumnChart(), Deferred(), Fmt, format(), LineChart(), Series (+5 more)

### Community 47 - "README: Target A evidence"
Cohesion: 0.24
Nodes (13): TARGET_A_LABEL_SPEC.md, MODEL_CARD_TARGET_A.md, Brief targets (PR-AUC >= 4x base rate, lift >= 3x, ECE <= 0.02), Expected calibration error (ECE), Limitation: 97.6% of the Target A test fold is one TypeA campaign wave, Logistic regression, calibrated, Out-of-time test fold (Target A), PR-AUC divided by base rate (+5 more)

### Community 48 - "Design tokens and chart grammar"
Cohesion: 0.14
Nodes (9): ChartFrame, Colour Tokens (globals.css / tokens.ts), DataTable, ProvenanceBadge, SyntheticBanner, tokens.test.ts contrast/drift test, WCAG 2.2 AA and Core Web Vitals targets, Colour roles with measured contrast (+1 more)

### Community 49 - "Planner and audit regression tests"
Cohesion: 0.21
Nodes (5): NoopResizeObserver, renderPlanner(), parseShare(), DEFS, PlannerPoint

### Community 50 - "Data exposure audit"
Cohesion: 0.23
Nodes (12): Public build axe coverage (e2e/public.spec.ts), Data Exposure Audit (Phases 6 and 7), BAZARO_DATA_PUBLICATION export aliasing to stubs, BFF drops model_card and strips paths from errors, Docker web build context limited to apps/web, scan-public-build.mjs public build scanner (788 markers), target_a_features_sample.csv (real household rows), target_b_membership_sample_SYNTHETIC.csv (synthetic labels on real keys) (+4 more)

### Community 51 - "Architecture diagram scripts"
Cohesion: 0.37
Nodes (9): arrow(), _base(), box(), build(), mid(), text(), band(), build() (+1 more)

### Community 52 - "Premium definition sensitivity"
Cohesion: 0.27
Nodes (9): flag_for(), log(), main(), name(), product_stats(), raw_schema(), status_for(), validation_metrics() (+1 more)

### Community 53 - "Model manifest"
Cohesion: 0.23
Nodes (6): library_versions(), ManifestMismatch, read_manifest(), sha256_of(), verify(), write_manifest()

### Community 54 - "Repository baseline and trust boundaries"
Cohesion: 0.18
Nodes (6): Public build scanner (scripts/scan-public-build.mjs), Repository baseline (Phase 0), Docker services: api, dashboard, web, web-public, Git baseline (commit 08238bf, audit branch audit/frontend-reverse-engineering), Two tracked 50-row sample CSVs (real household keys), Trust boundaries (private repo, local Docker stack, public Vercel)

### Community 55 - "Security and dependency audits"
Cohesion: 0.20
Nodes (10): Dependency Audit (Phase 7.2), ESLint 9.39.5 end-of-support (follow-up F-06), Container image vulnerability scanning not run (follow-up F-08), Licence review (MIT / ISC / SIL OFL; transitive inventory not run), next 16.4.6 (exact pin), F-06 ESLint upgrade, F-08 Container image scanning (Trivy or Docker Scout), Revisit ESLint 10 once eslint-plugin-react supports it (+2 more)

### Community 56 - "Formatting helpers"
Cohesion: 0.42
Nodes (10): ScoreResultView(), fmtDay(), fmtDayRange(), fmtDecimal(), fmtProbability(), fmtRatio(), fmtSigned(), fmtUSD() (+2 more)

### Community 57 - "Visual direction and 3D hero decisions"
Cohesion: 0.18
Nodes (7): BrandMark, Typography: Space Grotesk + Inter, Visual Direction (proposal), 3D hero: From basket to better decisions, Brand mark: basket square, quarter-arc, dot, Motion rules (landing vs workspace), ADR-10: 3D hero gating

### Community 58 - "Loop 0: hosting and parity"
Cohesion: 0.20
Nodes (10): Analytics-only Public Demo on Vercel, Vercel Hobby Plan, Scoring Playground (/app/scoring), Streamlit Parity Mapping, Aggregate-median Demo Vector, budget_plan (top-share targeting), FastAPI Contract (/health, /models, /score), Report Inventory and Public-safety Classification (+2 more)

### Community 59 - "Public build scanner"
Cohesion: 0.22
Nodes (9): browserFacing(), collect(), GEN, hits, list, PRIVATE, ROOT, tokens (+1 more)

### Community 60 - "LightGBM training script"
Cohesion: 0.31
Nodes (8): log(), main(), _row(), segment_metrics(), verdict(), write_markdown(), describe_split(), d()

### Community 61 - "Canonical database build"
Cohesion: 0.33
Nodes (4): log(), main(), _write_markdown(), write_table()

### Community 62 - "Guide PDF builder"
Cohesion: 0.36
Nodes (6): docker_path(), front_matter(), main(), print_pdf(), render_pages(), to_html()

### Community 63 - "Colour tokens and contrast test"
Cohesion: 0.36
Nodes (5): COLORS, contrast(), css, luminance(), TOKEN_TO_CSS

### Community 64 - "API contract export"
Cohesion: 0.39
Nodes (5): contract(), _normalise(), _ts_type(), typescript(), write()

### Community 65 - "Next.js config and CSP"
Cohesion: 0.33
Nodes (5): csp, EXPORT_DOCS, nextConfig, securityHeaders, ADR-0008

### Community 66 - "README: uplift and planner"
Cohesion: 0.33
Nodes (5): README.md (data/raw), UPLIFT_MODULE.md, Web route /app/campaign-planner, Uplift model (stretch goal), X5 RetailHero randomised SMS campaign

### Community 67 - "dunnhumby profiling"
Cohesion: 0.53
Nodes (4): main(), profile_big(), profile_small(), sha256()

### Community 68 - "API smoke test"
Cohesion: 0.60
Nodes (4): call(), compare(), main(), records()

### Community 70 - "Small: schema"
Cohesion: 0.40
Nodes (5): CANONICAL_SCHEMA.md, ER_DIAGRAM.md, DATA_DICTIONARY.md, Canonical database (12 tables, 23 integrity checks), Web route /app/data-quality

### Community 71 - "Small: build_frontend_diagrams.py"
Cohesion: 0.60
Nodes (3): deployment(), frontend(), scene()

### Community 72 - "Small: profile_uci_online_retail_ii.py"
Cohesion: 0.60
Nodes (3): main(), profile_frame(), sha256()

### Community 74 - "Small: lineage.tsx"
Cohesion: 0.83
Nodes (3): Arrow(), Box(), LineageDiagram()

## Ambiguous Edges - Review These
- `O-3 Written permission to publish dataset-derived results` → `O-3 Third-party hosting of a dunnhumby-derived model`  [AMBIGUOUS]
  docs/frontend/RELEASE_CHECKLIST.md · relation: conceptually_related_to
- `Rule: no licensed data in git or in images` → `DPDP_GOVERNANCE_NOTE.md`  [AMBIGUOUS]
  README.md · relation: conceptually_related_to

## Knowledge Gaps
- **35 isolated node(s):** `CI Workflow (.github/workflows/ci.yml, public e2e)`, `Implementation Loops 0-10`, `dunnhumby Terms and Conditions`, `X5 RetailHero Uplift Dataset`, `Docker web build context limited to apps/web` (+30 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 415 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **22 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Project README (introduction)` connect `Project README (introduction)` to `Web export and legacy dashboard`, `Point-in-time features`, `Synthetic membership (Target B)`, `Uplift study`, `Release checklist, Loop 10 review`, `Design system and System page`, `Model metrics, Target B training`, `Target A labels`, `Open issues and CI`, `Post-deployment audit`, `Static export approach`, `Loop 0 audits and runbook`, `README: services and routes`, `Owner decisions and hosting (Loop 1)`, `Implementation architecture`, `Baseline models`, `Rolling-origin check`, `README: labels, features and pipeline`, `Evaluation curves and explanations`, `README: Target A evidence`, `Premium definition sensitivity`, `LightGBM training script`, `Canonical database build`, `README: uplift and planner`, `API smoke test`, `Small: schema`?**
  _High betweenness centrality (0.333) - this node is a cross-community bridge._
- **What connects `CI Workflow (.github/workflows/ci.yml, public e2e)`, `Implementation Loops 0-10`, `dunnhumby Terms and Conditions` to the rest of the system?**
  _35 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Web export and legacy dashboard` be split into smaller, more focused modules?**
  _Cohesion score 0.05760905760905761 - nodes in this community are weakly interconnected._
- **Why does `Data Exposure Audit (Phases 6 and 7)` connect `Data exposure audit` to `Web export and legacy dashboard`, `Next.js config and CSP`, `Point-in-time features`, `Implementation architecture`, `API proxy and contract`, `Synthetic membership (Target B)`, `API smoke test`, `Web export privacy tests`, `Initial risk register`, `API endpoint tests`, `Open issues and CI`, `Guide and demo script`, `Verification and performance`, `Repository baseline and trust boundaries`, `Security and dependency audits`, `Deployment and publication`, `Public build scanner`, `Loop 0 audits and runbook`?**
  _High betweenness centrality (0.164) - this node is a cross-community bridge._
- **Should `Point-in-time features` be split into smaller, more focused modules?**
  _Cohesion score 0.054340396445659606 - nodes in this community are weakly interconnected._

### Low-confidence Hints
_AMBIGUOUS edges — the extractor was unsure. Verify before acting on these._

- **What is the exact relationship between `O-3 Written permission to publish dataset-derived results` and `O-3 Third-party hosting of a dunnhumby-derived model`?**
  _Edge tagged AMBIGUOUS (relation: conceptually_related_to) - confidence is low._
- **What is the exact relationship between `Rule: no licensed data in git or in images` and `DPDP_GOVERNANCE_NOTE.md`?**
  _Edge tagged AMBIGUOUS (relation: conceptually_related_to) - confidence is low._
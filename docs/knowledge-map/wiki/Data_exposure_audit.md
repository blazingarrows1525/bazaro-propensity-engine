# Data exposure audit

> 13 nodes · cohesion 0.23

## Key Concepts

- **Data Exposure Audit (Phases 6 and 7)** (34 connections) — `docs/frontend/audit/DATA_EXPOSURE_AUDIT.md`
- **scan-public-build.mjs public build scanner (788 markers)** (4 connections) — `docs/frontend/audit/DATA_EXPOSURE_AUDIT.md`
- **R-01 Household-keyed CSV samples tracked in private repo** (4 connections) — `docs/frontend/audit/INITIAL_RISK_REGISTER.md`
- **R-01: Data exposure (owner): Two 50-row CSV samples keyed by real household IDs are tracked in the private repository, ** (4 connections) — `docs/frontend/audit/INITIAL_RISK_REGISTER.md`
- **BAZARO_DATA_PUBLICATION export aliasing to stubs** (3 connections) — `docs/frontend/audit/DATA_EXPOSURE_AUDIT.md`
- **R-01 safe removal plan for household-keyed samples** (3 connections) — `docs/frontend/audit/DATA_EXPOSURE_AUDIT.md`
- **BUG-09 .env.example missing publication/deployment switches** (3 connections) — `docs/frontend/audit/INITIAL_RISK_REGISTER.md`
- **Public build axe coverage (e2e/public.spec.ts)** (2 connections) — `docs/frontend/audit/ACCESSIBILITY_AUDIT.md`
- **BFF drops model_card and strips paths from errors** (2 connections) — `docs/frontend/audit/DATA_EXPOSURE_AUDIT.md`
- **target_a_features_sample.csv (real household rows)** (2 connections) — `docs/frontend/audit/DATA_EXPOSURE_AUDIT.md`
- **target_b_membership_sample_SYNTHETIC.csv (synthetic labels on real keys)** (2 connections) — `docs/frontend/audit/DATA_EXPOSURE_AUDIT.md`
- **webexport.py allowlisted aggregate export** (2 connections) — `docs/frontend/audit/DATA_EXPOSURE_AUDIT.md`
- **Docker web build context limited to apps/web** (1 connections) — `docs/frontend/audit/DATA_EXPOSURE_AUDIT.md`

## Relationships

- [Repository baseline and trust boundaries](Repository_baseline_and_trust_boundaries.md) (3 shared connections)
- [Initial risk register](Initial_risk_register.md) (3 shared connections)
- [Open issues and CI](Open_issues_and_CI.md) (2 shared connections)
- [Public build scanner](Public_build_scanner.md) (2 shared connections)
- [Next.js config and CSP](Next.js_config_and_CSP.md) (2 shared connections)
- [Web export and legacy dashboard](Web_export_and_legacy_dashboard.md) (2 shared connections)
- [Loop 0 audits and runbook](Loop_0_audits_and_runbook.md) (2 shared connections)
- [API proxy and contract](API_proxy_and_contract.md) (2 shared connections)
- [Accessibility audit](Accessibility_audit.md) (1 shared connections)
- [Guide and demo script](Guide_and_demo_script.md) (1 shared connections)
- [Deployment and publication](Deployment_and_publication.md) (1 shared connections)
- [Security and dependency audits](Security_and_dependency_audits.md) (1 shared connections)

## Source Files

- `docs/frontend/audit/ACCESSIBILITY_AUDIT.md`
- `docs/frontend/audit/DATA_EXPOSURE_AUDIT.md`
- `docs/frontend/audit/INITIAL_RISK_REGISTER.md`

## Audit Trail

- EXTRACTED: 45 (94%)
- INFERRED: 3 (6%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*
# Repository baseline and trust boundaries

> 12 nodes · cohesion 0.18

## Key Concepts

- **Repository baseline (Phase 0)** (16 connections) — `docs/frontend/audit/REPOSITORY_BASELINE.md`
- **Public build scanner (scripts/scan-public-build.mjs)** (4 connections) — `docs/frontend/audit/FRONTEND_FILE_INVENTORY.md`
- **Fail-closed public build (A06 Insecure Design control)** (4 connections) — `docs/frontend/audit/SECURITY_AUDIT.md`
- **Trust boundaries (private repo, local Docker stack, public Vercel)** (3 connections) — `docs/frontend/audit/REPOSITORY_BASELINE.md`
- **target_a_features_sample.csv** (3 connections) — `reports/features/target_a_features_sample.csv`
- **.gitignore** (2 connections) — `.gitignore`
- **Two tracked 50-row sample CSVs (real household keys)** (2 connections) — `docs/frontend/audit/REPOSITORY_BASELINE.md`
- **Web build context limited to apps/web** (2 connections) — `docs/frontend/audit/REPOSITORY_BASELINE.md`
- **target_b_membership_sample_SYNTHETIC.csv** (2 connections) — `reports/synthetic/target_b_membership_sample_SYNTHETIC.csv`
- **.dockerignore** (1 connections) — `apps/web/.dockerignore`
- **Docker services: api, dashboard, web, web-public** (1 connections) — `docs/frontend/audit/REPOSITORY_BASELINE.md`
- **Git baseline (commit 08238bf, audit branch audit/frontend-reverse-engineering)** (1 connections) — `docs/frontend/audit/REPOSITORY_BASELINE.md`

## Relationships

- [Data exposure audit](Data_exposure_audit.md) (3 shared connections)
- [Loop 0 audits and runbook](Loop_0_audits_and_runbook.md) (3 shared connections)
- [App shell and file inventory](App_shell_and_file_inventory.md) (2 shared connections)
- [Resilience and fault injection](Resilience_and_fault_injection.md) (2 shared connections)
- [Deployment and publication](Deployment_and_publication.md) (2 shared connections)
- [Guide and demo script](Guide_and_demo_script.md) (1 shared connections)
- [End-to-end and responsive tests](End-to-end_and_responsive_tests.md) (1 shared connections)
- [Next.js config and CSP](Next.js_config_and_CSP.md) (1 shared connections)
- [Public build scanner](Public_build_scanner.md) (1 shared connections)
- [API proxy and contract](API_proxy_and_contract.md) (1 shared connections)

## Source Files

- `.gitignore`
- `apps/web/.dockerignore`
- `docs/frontend/audit/FRONTEND_FILE_INVENTORY.md`
- `docs/frontend/audit/REPOSITORY_BASELINE.md`
- `docs/frontend/audit/SECURITY_AUDIT.md`
- `reports/features/target_a_features_sample.csv`
- `reports/synthetic/target_b_membership_sample_SYNTHETIC.csv`

## Audit Trail

- EXTRACTED: 25 (86%)
- INFERRED: 4 (14%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*
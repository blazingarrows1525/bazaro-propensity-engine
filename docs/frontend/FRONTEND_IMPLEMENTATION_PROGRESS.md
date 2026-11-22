# Frontend implementation progress

| Loop | Scope | Status | Evidence |
|---|---|---|---|
| 0 | Fresh repository and runtime audit | done | IMPLEMENTATION_START_AUDIT.md |
| 1 | Architecture and decision records | done | IMPLEMENTATION_ARCHITECTURE.md, FRONTEND_ADR.md |
| 2 | Design-system foundation | done | DESIGN_SYSTEM.md, `src/app/globals.css`, token contrast test |
| 3 | Next.js scaffold and shell | done | `apps/web`, lockfile, workspace shell, drawer |
| 4 | Landing page and 3D hero | done | `/`, `components/landing/*`, fallback tests |
| 5 | Static export and workspace pages | done | `scripts/export_web_data.py`, 8 pages, export privacy tests |
| 6 | BFF and scoring playground | done | `/api/*`, `/app/scoring`, live scoring e2e |
| 7 | Responsive, accessibility, interaction | done (automated); manual screen-reader pass open | e2e axe + 8 widths |
| 8 | Performance and security | done | LIGHTHOUSE_SUMMARY.md, header tests, image audit |
| 9 | Docker integration and deployment readiness | done for local; public preview prepared, not deployed | Compose `web`, `web-public`, `web-tests`, `web-e2e`; DEPLOYMENT_RUNBOOK.md |
| 10 | Post-implementation audit | done | POST_IMPLEMENTATION_AUDIT.md, REMAINING_IMPROVEMENTS.md, RELEASE_CHECKLIST.md |

## Streamlit parity

| Streamlit page | Web app equivalent | Difference |
|---|---|---|
| Overview | `/app/overview` | adds live per-model status and verified versions |
| Target A · Model quality | `/app/target-a` | adds PR curve, reliability chart, premium A/B/C sensitivity, data tables |
| Target A · Campaign planner | `/app/campaign-planner` | same `budget_plan` numbers (precomputed in Python), plus number field and reset |
| Target B · Membership (SYNTHETIC) | `/app/target-b` | adds generator design, bootstrap intervals, 20 integrity checks |
| Score households | `/app/scoring` | starts from aggregate medians instead of real sample rows (privacy); form built from the API's feature list |
| — | `/methodology`, `/app/explainability`, `/app/data-quality`, `/app/system`, `/` | new |

Streamlit stays available until the owner accepts this parity.

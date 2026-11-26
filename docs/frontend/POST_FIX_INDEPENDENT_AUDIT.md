# Post-fix independent audit (Phase 13)

Second audit, 2026-11-26, after all fixes. It is independent **in procedure**: every image was
rebuilt from the final code, every command was re-run, and the code and documents were re-read.
No result was copied from the first pass. It was done by the same agent that made the fixes, not by
a separate reviewer.

## 1. Procedure and outcomes

| Step (brief §17) | What was done | Outcome |
|---|---|---|
| 1. Review `git diff` and `git status` | 76 files: 34 modified (5 of them regenerated e2e screenshots), 42 new (tests, CI workflow, audit docs, guide screenshots, 2 PDFs, 1 TSV, 1 build script) | only intended changes |
| 2. Accidental data, secrets, outputs, artefacts | grep of the whole diff and every new text file for secret and path patterns and the owner's e-mail; `git diff --stat` on `src/bazaro`, the export, `reports/evaluation`, `reports/synthetic`, `artifacts` | none; no data, model or methodology file changed. PDF previews (`docs/frontend/pdf-qa/`) and temporary HTML are gitignored |
| 3. All Docker suites on the final code | consolidated run 20:43–20:47 UTC: images rebuilt, services recreated | unit 124 ✓, e2e 90 ✓ (3 scenario-only skips), pytest 248 ✓, all 4 services healthy |
| 4. Full build and public scan | `web` build ✓; `web-public` build → scan OK (788 markers); negative scan → exit 1 (6,118 hits) | fail-closed confirmed |
| 5. API/BFF integration and failure states | 19 resilience cases (real containers, browser, unit injection) | all pass |
| 6. E2E on all routes | both builds, 10 routes | pass |
| 7. Accessibility scans and keyboard pass | axe 10 routes × 2 builds; focus-indicator walk; text-resize 200 %; drawer and skip-link tests | pass. The text-resize test **found BUG-13 during this audit**, which was fixed and re-verified |
| 8. Final screenshots | `docs/frontend/screenshots/*` (e2e) and `screenshots/guide/*` (PDF) | captured from the Docker containers |
| 9. Lighthouse and bundles | 9 Lighthouse runs; route JS table | documented; lab only |
| 10. Dependency and security checks | `npm audit` (0), security review, production path probes | no P0 |
| 11. PDF and demo | both PDFs built, every page rendered and inspected | 4 rounds of layout fixes (blank pages, flattened nested lists, literal `[ ]`, wrapped code lines); final pages clean |
| 12. Reopen every PDF page after final generation | final previews checked: guide 17 pages, demo 4 pages | clean |
| 13. Re-check public build for forbidden markers | Docker public image scan in the final run; CI-simulated public build scan | OK |
| 14. Compare with the baseline | below | – |
| 15. Data methodology and model metrics unchanged | no diff in the export, pipeline or reports; the same export values appear in screenshots (e.g. Target A PR-AUC ÷ base rate 8.40×, top-decile lift 6.43×) | unchanged |

## 2. Baseline vs final

| Measure | Baseline (`08238bf`) | Final |
|---|---|---|
| Unit tests | 105 | **124** |
| E2E tests | 57 | **90** (+3 scenario-only) |
| Reproduction probes R1–R11 | R1–R5 failing | all passing; converted into permanent tests |
| axe coverage | local build only | local + public |
| Widths checked | 8 | 10 (adds 360, 1920) + text at 200 % |
| `/api/health`, `/api/models` errors | HTTP 200 | 502 / 503 / 504 |
| Health requests on the System page | 2 | 1 |
| Body read on chunked upload | 1 MB read | ≤ 64 KB + one chunk |
| Pages overflowing at 200 % text | 8 of 10 | 0 |
| CI | none | workflow added; simulated green (first GitHub run pending) |
| Lighthouse (mobile) | LCP ≤ 0.93 s, CLS 0, TBT 372–615 ms | LCP ≤ 0.91 s, CLS 0, TBT 218–410 ms (variation treated as lab noise) |
| npm audit | 0 | 0 |

**No regression was found.** One intended visual change: the 4-up KPI grid now chooses its column
count from the available width (still 4 across on desktop, 2 on phones). Wider columns appear only
with enlarged text.

## 3. Issues found by this second audit

| Found | Action |
|---|---|
| BUG-13: text at 200 % made 8 routes scroll sideways (the new test failed in the first final run) | fixed in 5 places; 10/10 pass |
| The first KPI-grid fix (10 rem) made phone KPIs single-column | adjusted to 9 rem; 2 columns on phones restored; layout suites re-run (69 passed) |
| The resilience "api-down" expectation assumed 502; a stopped container yields 504 through a DNS timeout | the test now accepts both honest states and documents why; it is not a product defect |
| CI simulation showed 5 unit timeouts on a slow mount (2 in existing tests) | Vitest `testTimeout` 20 s; all 124 pass in the Linux container |
| The PDF had layout defects | fixed and re-inspected |

## 4. What remains open

See `OPEN_ISSUES_AND_NEXT_STEPS.md`. In short:

- **Owner actions:** publication permission, AI-training opt-out, the samples, D-23, and push/PR
  and deployment of this branch.
- **Engineering follow-ups:** manual screen-reader pass, first GitHub CI run, mobile TBT, chart code
  on withheld public pages (F-11), pixel regression, ESLint upgrade, CSP SRI, image scanning, rate
  limiting before any public scoring.

# Frontend audit summary (2026-11-26)

A complete reverse-engineering, bug-fix, security, resilience and documentation pass over the
Next.js frontend (`apps/web`). Branch `audit/frontend-reverse-engineering`, based on `master`
`9397d71`. Everything was run in Docker and re-verified on the final code.

## Outcome in one paragraph

- **No P0 issue was found.** There was no data leak, no security hole, no wrong REAL/SYNTHETIC
  label and no crash.
- **Fourteen issues were confirmed and fixed**, each with a regression test that failed before the
  fix. Two affected core interactions: the planner's number field could not be retyped, and a late
  score could appear under the wrong model.
- The rest made states more honest (offline, HTTP status codes, stale model metadata), hardened the
  BFF (bounded body reading), fixed reflow with enlarged text (WCAG 1.4.4), and added CI.
- The public build remains fail-closed, and live scoring remains local-only.
- A plain-language PDF guide (17 pages) and a demo script PDF (4 pages) were produced and visually
  inspected.

## Where to read more

| Question | Document |
|---|---|
| What did we start from? | `audit/REPOSITORY_BASELINE.md`, `audit/FRONTEND_FILE_INVENTORY.md` |
| What was suspected and what was real? | `audit/INITIAL_RISK_REGISTER.md` |
| What was fixed, how, and with which tests? | `BUG_FIX_REGISTER.md` |
| Is it accessible? | `audit/ACCESSIBILITY_AUDIT.md` |
| Is it fast? | `audit/PERFORMANCE_AUDIT.md` |
| Is it secure, and does data leak? | `audit/SECURITY_AUDIT.md`, `audit/DATA_EXPOSURE_AUDIT.md`, `audit/DEPENDENCY_AUDIT.md` |
| What happens when things fail? | `audit/RESILIENCE_TEST_REPORT.md` |
| Why this visual style? | `audit/DESIGN_RECOMMENDATIONS.md`, `audit/FRONTEND_RESEARCH_LEDGER.md` |
| What exactly was verified? | `FINAL_VERIFICATION_MATRIX.md`, `POST_FIX_INDEPENDENT_AUDIT.md` |
| What is left? | `OPEN_ISSUES_AND_NEXT_STEPS.md` |
| How do I explain and demo it? | `BAZARO_FRONTEND_GUIDE.pdf`, `BAZARO_DEMO_SCRIPT.pdf` (sources: `.md`) |

## Final numbers

- **Unit:** 124 passed.
- **E2E:** 90 passed (+3 scenario-only).
- **Fault scenarios:** all passed.
- **Python:** 248 passed.
- **Public scan:** OK; the negative test fails as intended.
- **`npm audit`:** 0 vulnerabilities.
- **Lighthouse (lab, mobile):** LCP ≤ 0.91 s, CLS 0, accessibility 100.

## What needs the owner

1. Approve **push and pull request** for this branch. CI then runs on GitHub for the first time.
2. Merging deploys to Vercel. Note that `/api/health` and `/api/models` on the public site change
   from 200 to 503 (BUG-05).
3. **Publication permission**, the **Vercel AI-training opt-out** and the **two tracked samples**,
   unchanged from the deployment audit.
4. A person to run the **manual screen-reader pass**.

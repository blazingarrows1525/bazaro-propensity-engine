# Implementation start audit (Loop 0)

Date: 2026-11-22. Record of the repository state when the frontend implementation started.

| Check | Result |
|---|---|
| `origin/master` after `git fetch` | `26fcedfe13dc9faef376a6b4a4568e526871ff2f` (merge of PR #1) — no newer push |
| Local base | identical to `origin/master`; working tree clean |
| Feature branch | `feature/nextjs-frontend`, created from `origin/master` (upstream unset, so nothing can be pushed to `master` by accident) |
| `apps/web` | did not exist; scaffolded new |
| Git author | still the placeholder `Your Name <your-email@example.com>`; not changed (owner decision O-5) |
| Docker | Engine 29.9.3 running; Node LTS image `node:26.13.1-bookworm-slim` and `mcr.microsoft.com/playwright:v1.65.1-noble` resolve |
| Port 8000 on this machine | taken by an unrelated local service; the stack runs with `BAZARO_PORT=8010` here |

## Findings carried in from the proposal audit, re-verified

| ID | Finding | Status at start | Resolution in this branch |
|---|---|---|---|
| F-01 | API reports Target A `1.1`, Target B `1.0` while serving v2.0 bundles | confirmed on the running container | fixed: checksummed artifact manifest (`artifacts/models/MANIFEST.json`), API reports `2.0` / `verified` |
| F-02 | `/health` and `/models` untyped | confirmed | fixed: Pydantic `HealthResponse`, `ModelMetadata`, `ScoreResponse` |
| F-03 | `/health` error text contains the container path | confirmed | fixed: public-safe error strings, path logged server-side only |
| F-04 | No typed report contract; dashboard broke on a report change | confirmed | fixed for the web app: allowlisted export + Zod schemas validated at build |
| F-05 | Row-level samples (real household keys) in `reports/` | confirmed | never exported; privacy validator and tests reject identifiers |
| F-06 | `reports/qa/pytest_summary.txt` says 126 tests | confirmed | regenerated with the current counts at the end of this work |

## Raw data and artifacts cannot reach the web image

The web image is built with `context: ./apps/web`. `data/`, `artifacts/` and `reports/` are outside
that context, so Docker cannot copy them. The only report-derived input is the allowlisted export
in `apps/web/src/data/generated/` and one aggregate figure in `apps/web/public/figures/`.

## Blockers at start

None for local Docker. Public live scoring stays blocked on owner decisions O-2 (Vercel Hobby use
terms), O-3 (hosting a model derived from dunnhumby data) and O-4 (public abuse controls); see
`DEPLOYMENT_RUNBOOK.md`.

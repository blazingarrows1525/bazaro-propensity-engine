# Remaining improvements

Ranked by what they add to correctness, trust, usability or maintainability. Nothing here is
needed for the local Docker v1.

## P0 — owner decisions (block public use, not local use)

| ID | Item | Why |
|---|---|---|
| D-23 | Choose the official premium definition (A, or C at a price share) | The live Target A label is still the private-label proxy |
| O-2 | Decide whether the analytics-only build may be published, and whether the use is "personal or non-commercial" under Vercel Hobby | Provider terms; also covers publishing aggregates of academic-use data |
| O-3 | Decide whether a model derived from dunnhumby data may be hosted by a third party | Required before any public live scoring |
| O-5 | Set the real Git author identity (`git config user.name/user.email`) | Commits still use the placeholder `Your Name` |

## P1 — worth doing next

| Item | Expected benefit |
|---|---|
| GitHub Actions running `tests`, `web-tests` and `web-e2e` on every pull request | `.github/workflows/` is empty; regressions are caught only locally today |
| Reduce mobile total blocking time (370–620 ms lab) | Smaller hydration cost: render static SVG charts on the server for the first paint, or split Recharts per route |
| Manual screen-reader pass (NVDA and VoiceOver) on the scoring form and charts | Automated axe checks do not prove WCAG conformance |
| Owner parity review of web app vs Streamlit, then move Streamlit to a `legacy-dashboard` Compose profile | One supported UI; the parity table is in FRONTEND_IMPLEMENTATION_PROGRESS.md |
| Export PNG images of the two new Excalidraw scenes and add them to the deck | The deck predates the frontend |
| Silence Recharts "width(0)" warnings in the jsdom page tests (mock ResponsiveContainer) | Clean test output |
| Revisit ESLint 10 once eslint-plugin-react supports it | ESLint 9.39.5 is past upstream support (dev-only tool) |

## P2 — optional

| Item | Note |
|---|---|
| Public live scoring | Only after O-3, API token auth, rate limiting, private checksummed artifact store, `/docs` off |
| Dark theme | Tokens are already semantic |
| Aggregate CSV download of chart tables | Data is already allowlisted and aggregate |
| Smaller 3D chunk (237 KB gzip) | Import only the used Three.js classes; already lazy and desktop-only |
| Multi-seed Target B view | Needs the multi-seed sensitivity from backlog P1-03 first |
| Smaller e2e image (4.9 GB) | Install only Playwright and axe instead of the full lockfile |

# Final presentation

- **Deck (12 slides):** https://claude.ai/artifact/AGABqQxGx1U3ybHUKqGCVr. It is private
  until shared from the deck's Share menu. Download it as PowerPoint or PDF from Share, then Export.
- **Demo script:** [DEMO_SCRIPT.md](DEMO_SCRIPT.md), with the live walk-through, expected values, fallbacks and likely questions.
- **Diagrams:** both are drawn in Excalidraw, and their editable sources are in `docs/architecture/`.
  - `architecture.excalidraw`: system architecture (slide 4)
  - `evaluation_timeline.excalidraw`: feature and outcome windows and the chronological splits (slide 5)
- **Screenshot:** `assets/dashboard_campaign_planner.jpg`, taken from the running dashboard (slide 10).

Style, following the mentor's guidance: a light theme with minimal visuals. Headings use Space
Grotesk and text uses Inter. Blue marks Target A (real data) and plum marks Target B (SYNTHETIC).

| # | Slide | Point |
|--:|---|---|
| 1 | Bazaro Propensity Engine | Title |
| 2 | Two questions, two kinds of evidence | Target A is real, Target B is synthetic, and they are never combined |
| 3 | A real grocer, two years of baskets | The dunnhumby data and the canonical layer |
| 4 | How it fits together | Architecture (Excalidraw) |
| 5 | No peeking at the future | Leakage controls and splits (Excalidraw) |
| 6 | Every brief target met on unseen campaigns | Target A: 8.3×, 6.4×, 0.003 |
| 7 | Target the top 10% of offers… | 64% of purchases reached; propensity is not uplift |
| 8 | It holds across campaign waves | Rolling origin and the caveats |
| 9 | Learning a simulated membership | Target B design and synthetic results |
| 10 | Scored live, always in Docker | API, dashboard and QA |
| 11 | Built to be trusted | Provenance, DPDP, limits |
| 12 | What comes next | Real membership data, uplift, operations |

Every figure on the slides comes from the committed reports in `reports/evaluation/` and
`reports/synthetic/`, which the Day 20 clean rebuild reproduced exactly (`reports/qa/QA_REPORT.md`).

# Final presentation

- **Deck (12 slides):**
  - [Bazaro_Propensity_Engine_Final_Presentation.pptx](Bazaro_Propensity_Engine_Final_Presentation.pptx): PowerPoint, editable,
    with fonts every computer has (the headings fall back to Arial);
  - [Bazaro_Propensity_Engine_Final_Presentation.pdf](Bazaro_Propensity_Engine_Final_Presentation.pdf): the same slides as
    designed, for reading without PowerPoint.

  Both are exported from the deck's live version, https://claude.ai/artifact/AGABqQxGx1U3ybHUKqGCVr, which is private
  until shared from its Share menu. Export again from Share › Export after changing it.
- **Demo script:** [DEMO_SCRIPT.md](DEMO_SCRIPT.md), with the live walk-through, expected values, fallbacks and likely questions.
- **Diagrams:** both are drawn in Excalidraw, and their editable sources are in `docs/architecture/`.
  - `architecture.excalidraw`: system architecture (slide 4)
  - `evaluation_timeline.excalidraw`: feature and outcome windows and the chronological splits (slide 5)
- **Screenshot:** `assets/live_score_target_a.png`, a Target A score taken from the public site on 2026-11-30 (slide 10).

Style, following the mentor's guidance: a light theme with minimal visuals. Headings use Space
Grotesk and text uses Inter. Blue marks Target A (real data) and plum marks Target B (SYNTHETIC).

| # | Slide | Point |
|--:|---|---|
| 1 | Bazaro Propensity Engine | Title |
| 2 | Two questions, two kinds of evidence | Target A is real, Target B is synthetic, and they are never combined |
| 3 | A real grocer, two years of baskets | The dunnhumby data and the canonical layer |
| 4 | How it fits together | Architecture (Excalidraw); the web app has since replaced the dashboard |
| 5 | No peeking at the future | Leakage controls and splits (Excalidraw) |
| 6 | Every brief target met on unseen campaigns | Target A: 8.4×, 6.4×, 0.003 |
| 7 | Target the top 10% of offers… | 64% of purchases reached; propensity is not uplift |
| 8 | It holds across campaign waves | Rolling origin and the caveats |
| 9 | Learning a simulated membership | Target B design and synthetic results |
| 10 | Scored live, in Docker and online | API, web app, and the public site's scorer checked against the API |
| 11 | Built to be trusted | Provenance, DPDP, limits, test counts |
| 12 | What comes next | Real membership data, uplift, operations |

Every figure on the slides comes from the committed reports in `reports/evaluation/` and
`reports/synthetic/`, which the Day 20 clean rebuild reproduced exactly (`reports/qa/QA_REPORT.md`),
and from the release checks in `docs/frontend/POST_DEPLOYMENT_AUDIT.md`.

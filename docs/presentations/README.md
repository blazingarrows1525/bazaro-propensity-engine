# Final presentation

**Deck (12 slides and 2 backup slides):**

- [Bazaro_Propensity_Engine_Final_Presentation.pptx](Bazaro_Propensity_Engine_Final_Presentation.pptx): PowerPoint, editable,
  with fonts every computer has (the headings fall back to Arial);
- [Bazaro_Propensity_Engine_Final_Presentation.pdf](Bazaro_Propensity_Engine_Final_Presentation.pdf): the same slides as
  designed, for reading without PowerPoint.

Both are exported from the deck's live version, https://claude.ai/artifact/AGABqQxGx1U3ybHUKqGCVr, which is private
until shared from its Share menu. Export again from Share › Export after changing it.

Changed on 2026-12-22 for the redesigned web app: a new picture on slide 10, and backup slides 13 and 14. These
three slides were rendered from the live version's source and put into both files; the other eleven are the
exported ones, untouched. The files with the old picture are in
[docs/archive/handover_2026-11-30](../archive/handover_2026-11-30/README.md).

- **Demo script:** [DEMO_SCRIPT.md](DEMO_SCRIPT.md), with the live walk-through, expected values, fallbacks and likely questions.
- **Diagrams**, both drawn in Excalidraw, with their editable sources in `docs/architecture/`: `architecture.excalidraw`,
  the system architecture (slide 4), and `evaluation_timeline.excalidraw`, the time
  windows and splits (slide 5).
- **Screenshots**, taken from the public site on 2026-12-22, in `assets/`: `live_score_target_a.png`, a Target A score
  (slide 10); `data_exploration.png`, the interactive data exploration (slide 13); `best_list_for_each_offer.png`, the
  campaign planner's best list for each offer (slide 14).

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
| 13 | Two years of shopping, open to explore | Backup: the interactive data exploration; real data, aggregates only |
| 14 | The best list for each offer | Backup: 27 offers, each ranked on its own; scenario-estimated |

Every figure on the slides comes from the committed reports in `reports/evaluation/` and
`reports/synthetic/`, which the Day 20 clean rebuild reproduced exactly (`reports/qa/QA_REPORT.md`),
and from the release checks in `docs/frontend/POST_DEPLOYMENT_AUDIT.md`. The two backup slides use `reports/eda/eda_dashboard.json` and `reports/evaluation/offers_by_category.md` (2026-12-22).

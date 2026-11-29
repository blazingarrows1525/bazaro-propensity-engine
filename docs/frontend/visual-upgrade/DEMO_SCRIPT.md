# Demo script — Signal Studio upgrade (about 8 minutes)

A walk through the upgraded site, saying what the viewer should see at each step. Written at the final
audit (Loop 9, 2026-11-28). Every label and value below appears in the pages of the local build captured
in `screenshots/loop8/final/`, or is asserted by the tests named in `TEST_PLAN.md`. The project's
earlier 10-minute demo of the models and API is `docs/presentations/DEMO_SCRIPT.md`.

## Before you start (off camera)

1. Start the stack in Docker:

   ```bash
   bash scripts/docker/verify.sh
   ```

   This builds the images, starts them and leaves them running. Alternatively, follow
   `docs/frontend/DEPLOYMENT_RUNBOOK.md` §1.
2. Open the local build at `http://localhost:<BAZARO_WEB_PORT>` (3000 by default) and the public build
   at `http://localhost:<BAZARO_WEB_PUBLIC_PORT>` (3001 by default).
3. Use a desktop window of at least 1280 × 800 for the landing, and Chrome with hardware acceleration
   on.

## 1. The landing hero (1 minute)

- **Point to:** the headline "Turn retail signals into sharper campaign decisions." and the two
  buttons, "Explore the workspace" and "Read the methodology". They are in the page before any 3D
  loads.
- **Show:** beside them, the Signal Observatory. A basket on a plinth, signal forms rising from it, and
  two scales: Target A in blue and solid, Target B in plum and dashed. The caption "Illustrative geometry
  · no data values" says the shapes carry no numbers.
- **Hover** a numbered stop to show its name tag. **Click** stop 2, "Validate": the camera moves, the
  note under the scene changes, the counter reads "2 of 5 explored", and the page scrolls to that
  chapter.
- **Press Pause:** the scene stops, and a stop still moves the camera. **Press Reset:** back to stop 1.
- **Drag** the scene sideways to turn it.

## 2. The scroll story (2 minutes)

- **Scroll** through the five chapters. The pinned scene follows each one, and the header marks the
  section in view. The chapters:
  - "Blanket promotions treat every basket the same.";
  - "Built so the numbers can be trusted, and their limits seen.";
  - "From basket to calibrated, explained score.";
  - "Two targets, two scores, kept apart.";
  - "Rank first, then decide how far down to go."
- **In "Decide":** move the cut-off slider, and point to the note that propensity is not uplift.
- **Between the hero and chapter 1:** the evidence band shows the Target A out-of-time test, labelled
  REAL. It reads 8.40× PR-AUC over the base rate, 6.43× lift in the top-scored tenth, calibration error
  0.003, and 64% of purchases in the top 10% of scores.

## 3. The workspace (3 minutes)

- **Overview:** two separate panels, each with four metrics in a 2 × 2 grid and a definition button
  beside each label. Target A is REAL (blue, solid badge). Target B is SYNTHETIC (plum, dashed badge)
  and opens with its synthetic notice. The two are never combined.
- **Target A:** hover a bar to read its tooltip. Open "View data table" under a chart for the exact
  values.
- **Campaign planner:** drag the share slider or type a number. The outputs update and briefly glow,
  and the caveat stays: this is a historical scenario, not a causal estimate.
- **Explainability:** the SHAP bars keep each feature name readable. The beeswarm is drawn in the site's
  palette.
- **Scoring playground** (local build only): open a feature group (its chevron turns), then score with
  Target A. The result shows a calibrated probability with its reasons.
- **Data quality:** the lineage keeps X5 RetailHero apart from the dunnhumby data.
- **System health:** which models the API has loaded, with their verified versions.

## 4. Built for everyone (1 minute)

- **Keyboard:** Tab from the buttons into the scene. Arrow keys move between stops, and Enter chooses
  one. Every focus stop shows a ring.
- **Phone width (390 px):** the picture sits between the headline and its supporting text. The menu
  opens a drawer that starts with a link home.
- **Reduced motion:** turn it on in the operating system and reload. A static picture replaces the
  scene, nothing animates, and nothing is pinned.

## 5. The public build (1 minute)

- **Open the public build:** the same landing and workspace, but every dataset-derived result is
  replaced by a "Results withheld" note.
- **Scoring:** says live scoring is available in the local Docker build. No prediction is ever shown.

## If something goes wrong

- **No 3D (old GPU, or WebGL off):** the static picture and the stop list appear instead. Continue with
  the scroll story.
- **API stopped:** the header says the API is unreachable. The analytics still work, and scoring shows
  no score.

# Demo script — 6 minutes

Use a desktop window of at least 1280 × 800. Live scoring needs the local Docker build, or a deployment with
scoring switched on. Every value below is from the project's own test export.

| Time | Do | Say |
|---|---|---|
| **0:00 Landing** | Show the first screen. Drag the instrument a little. | "Bazaro ranks households by how likely they are to use an offer. This instrument shows how, and it carries no data." |
| **0:30 Open it** | Press **Open the instrument**. Read the five names. Press **Close**. | "Five steps: observe, validate, understand, estimate, decide. Blue is learned from real data. Dashed plum is simulated." |
| **1:00 Story** | Scroll through the chapters; the scene follows. | "Each chapter is one part of the instrument." |
| **1:40 Decide** | Move the chapter 5 slider from 10 % to 20 %. | "This is the real test curve. Contact the top 10 % and you reach 64 % of the purchases that happened; 20 % reaches 82 %. It is a past result, not the effect of a coupon." |
| **2:10 Overview** | Open the workspace. | "Two targets, never combined. Target A is REAL. Target B is SYNTHETIC, because no public membership data exists." |
| **2:40 Target A** | Use **On this page** to jump to *Ranking and calibration*. Open one data table. | "Its precision–recall score is 8.40 times the base rate, the top tenth holds 6.43 times its share of buyers, and its calibration error is 0.003." |
| **3:20 Planner** | Move the slider; watch the gold point. | "Going further down the list reaches more buyers, but each step is worth less." |
| **3:50 Scoring** | Press **Score**. | "One vector of medians, no real person. 4.5 %, against a base rate of 6.6 %. Blue bars raised the score, grey ones lowered it." |
| **4:40 Data quality** | Point at *Target B labels* in the lineage. | "It says what feeds each part. The separate X5 study has no arrows, because it is never joined." |
| **5:10 Methodology** | Show the timeline of folds. | "Training always ends before testing begins, with a gap for outcomes to finish." |
| **5:40 Close** | Back to the landing. | "A high score means likely to buy, not persuaded by a coupon. Proving that needs a real experiment." |

**If the 3D scene does not appear**, the same parts are shown as drawings: the demo still works. This happens with
reduced motion, on phones, and where the browser has no WebGL.

**If scoring says it is not available**, say so and open *Explainability*, which holds the same example already
scored.

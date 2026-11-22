/** Metric definitions shown in popovers and on the methodology page (one source of wording). */
export const DEFS = {
  prAucRatio:
    "Area under the precision–recall curve divided by the base rate. 1× is random ranking; the ceiling is 1 ÷ base rate. Ratios are only comparable on the same population and label.",
  prAuc: "Area under the precision–recall curve (average precision). It rewards putting positives at the top of the ranking.",
  lift: "Positive rate among the top 10% of scores divided by the positive rate overall. 1× means no better than random targeting.",
  ece: "Expected calibration error: the average gap between predicted probability and observed rate across 10 equal-width probability bins, weighted by the number of rows in each bin. Lower is better calibrated.",
  baseRate: "Share of rows with a positive outcome in the evaluated fold.",
  rocAuc: "Probability that a random positive is scored above a random negative.",
  capture: "Share of all observed positives that fall inside the targeted top share of scores.",
  hitRate: "Observed positive rate inside the targeted top share.",
} as const;

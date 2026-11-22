# Target A — premium definition sensitivity (real data)

> Private label is not the same as premium. This check rebuilds Target A with a price-based premium flag and trains the same calibrated LightGBM on the same chronological split. Nothing is tuned for the new definition.

## Definition

A product is **price-tier premium** if its median shelf unit price on days 1–223 is in the top third of its sub-commodity (sub-commodities with at least 5 priced products). Shelf price adds back retail and coupon-match discounts. The reference period ends before the first Target A cutoff (day 224), so the flag uses no future data. Pack size is not normalised, because the size field is free text.

Check: the canonical tables reproduce the official private-label labels exactly: **yes**.

## How far the two flags overlap

| Measure | Value |
|---|--:|
| Products | 92,353 |
| Priced in the reference period | 48,695 |
| Private-label products | 13,816 |
| Price-tier premium products | 15,920 |
| Private-label products that are price-tier premium | 17.7% |
| Price-tier premium products that are private label | 9.2% |
| Median price percentile in sub-commodity, private label | 0.31 |
| Median price percentile in sub-commodity, national brand | 0.56 |

## Labels

| Definition | Observations | Base rate |
|---|--:|--:|
| private label | 408,404 | 7.62% |
| price tier | 637,598 | 5.89% |

On the 354,877 observations both definitions share: 7,641 are positive under both, 20,105 only under private label, 14,648 only under price tier.

## Calibrated LightGBM, out-of-time test fold

| Definition | Test rows | Base rate | PR-AUC | ÷ base | ROC-AUC | Lift | ECE | New-to-premium lift | Habitual lift |
|---|--:|--:|--:|--:|--:|--:|--:|--:|--:|
| private_label (official) | 146,326 | 0.067 | 0.556 | 8.34× | 0.914 | 6.42× | 0.0028 | 3.78× | 3.71× |
| price_tier (sensitivity) | 220,756 | 0.056 | 0.454 | 8.13× | 0.902 | 6.20× | 0.0028 | 4.23× | 3.64× |

## Reading

- Private label is mostly a value tier here: its median price percentile is 0.31, against 0.56 for national brands, and only 18% of private-label products are in the top price third.
- The two definitions mostly disagree on which purchases count, so they are different targets, not two measurements of one target.
- The pipeline is robust to the choice: under the price-tier definition the model still meets all three brief targets (PR-AUC 8.13× base, lift 6.20×, ECE 0.0028).
- Limits: no pack-size normalisation; 47% of products were not sold in the reference period and are treated as non-premium; the flag is fixed at day 223 and does not track later price changes.

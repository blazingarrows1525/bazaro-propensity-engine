# Target A — premium definition comparison (real data)

> Private label is not the same as premium. This report compares three candidate business targets. It does **not** pick one: the choice rests on business validity, and needs owner/mentor approval. Model numbers use a locked protocol (LightGBM, 200 trees, default settings, purged train fold -> validation fold; test fold unused).

| Code | Definition |
|---|---|
| A | private label (BRAND == Private): a store-brand flag |
| B | top price tier by unit price within sub-commodity and size dimension, all brands |
| C | private label in the top price tier among private-label products of the same group |

Prices: median shelf price per item, days 1–223 only (before the first cutoff, day 224). Unit price uses parsed pack sizes; groups need at least 5 comparable products. Unclassifiable products are UNKNOWN, never silently non-premium.

## Products

| Definition | In scope | Flagged | Unknown | Unknown share | Unknown share of purchase lines | Flagged that are private label |
|---|--:|--:|--:|--:|--:|--:|
| A private label | 92,353 | 13,816 | 0 | 0.0% | 0.0% | 100% |
| B top 20% | 92,353 | 6,486 | 61,290 | 66.4% | 30.2% | 8% |
| C top 20% | 13,816 | 1,158 | 8,267 | 59.8% | 31.0% | 100% |
| B top 25% | 92,353 | 7,930 | 61,290 | 66.4% | 30.2% | 8% |
| C top 25% | 13,816 | 1,459 | 8,267 | 59.8% | 31.0% | 100% |
| B top 33% | 92,353 | 10,738 | 61,290 | 66.4% | 30.2% | 9% |
| C top 33% | 13,816 | 1,952 | 8,267 | 59.8% | 31.0% | 100% |
| B top 40% | 92,353 | 12,844 | 61,290 | 66.4% | 30.2% | 9% |
| C top 40% | 13,816 | 2,317 | 8,267 | 59.8% | 31.0% | 100% |

## Labels

| Definition | Rows | Positives | Base rate | Categories | Habitual share of rows | Positive under both this and A | Only A | Only this |
|---|--:|--:|--:|--:|--:|--:|--:|--:|
| A private label | 408,404 | 30,548 | 7.48% | 162 | 31.0% | — | — | — |
| B top 20% | 473,990 | 15,580 | 3.29% | 172 | 20.5% | 2,971 | 19,693 | 6,321 |
| C top 20% | 196,150 | 2,350 | 1.20% | 82 | 9.8% | 2,350 | 18,814 | 0 |
| B top 25% | 494,361 | 19,755 | 4.00% | 175 | 23.8% | 3,769 | 19,542 | 7,984 |
| C top 25% | 204,525 | 3,176 | 1.55% | 86 | 11.9% | 3,176 | 18,352 | 0 |
| B top 33% | 516,610 | 28,590 | 5.53% | 182 | 29.2% | 5,090 | 19,037 | 11,320 |
| C top 33% | 214,998 | 4,753 | 2.21% | 89 | 15.4% | 4,753 | 17,663 | 0 |
| B top 40% | 536,563 | 35,828 | 6.68% | 183 | 32.2% | 6,270 | 18,377 | 14,372 |
| C top 40% | 220,249 | 6,801 | 3.09% | 90 | 19.2% | 6,801 | 16,303 | 0 |

## Locked validation-fold model (ranking only; test fold not used)

| Definition | Valid rows | Base rate | PR-AUC ÷ base | ROC-AUC | Top-decile lift | New-to-premium lift | Habitual lift |
|---|--:|--:|--:|--:|--:|--:|--:|
| A private label | 139,157 | 6.95% | 8.40× | 0.917 | 6.53× | 4.01× | 3.68× |
| C top 20% | 66,774 | 1.11% | 20.29× | 0.919 | 7.30× | 5.13× | 3.91× |
| C top 25% | 67,851 | 1.50% | 15.71× | 0.909 | 6.83× | 4.68× | 3.54× |
| B top 33% | 161,024 | 4.57% | 8.56× | 0.898 | 6.20× | 4.20× | 3.55× |
| C top 33% | 72,159 | 2.18% | 13.90× | 0.907 | 6.80× | 4.45× | 3.58× |
| C top 40% | 74,313 | 3.01% | 12.21× | 0.910 | 6.81× | 4.23× | 3.56× |

Reading guide: a definition should be chosen for what Bazaro means by premium, then checked for coverage (unknown shares) and enough positives. The model columns show the pipeline can learn each target; they are not the selection criterion.

**Do not compare PR-AUC ÷ base rate across definitions.** Its ceiling is 1 ÷ base rate, so a rarer target (C top 20%, base rate about 1%) can score a much higher ratio without being a better model or a better definition. Lift and ROC-AUC are the more comparable columns, and they are close for every definition.

Unknown products are mostly products never sold in the reference period (days 1–223). Weighted by purchases, about 30% of lines fall on unclassifiable products under B and C; under the label rule these purchases do not count as premium, which makes B and C conservative.

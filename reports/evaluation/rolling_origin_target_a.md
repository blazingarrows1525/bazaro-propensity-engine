# Target A — rolling-origin check (real data)

> Each origin trains only on observations whose 30-day outcome window ([cutoff, cutoff + 30), half-open) closed before the origin, then scores the campaigns from that origin to the next. Settings are fixed across origins (115 trees, C = 0.1); calibration uses out-of-fold scores inside the training window. The official test result in the model card is unchanged.

## Overall by origin

| Origin | Train rows | Eval rows | TypeA share of eval | Model | Base rate | PR-AUC | ÷ base | Lift | ECE | Mean predicted |
|--:|--:|--:|--:|---|--:|--:|--:|--:|--:|--:|
| 412 | 24,758 | 97,961 | 96.7% | LightGBM | 0.088 | 0.582 | 6.61× | 5.94× | 0.0200 | 0.108 |
| 412 | 24,758 | 97,961 | 96.7% | logistic | 0.088 | 0.553 | 6.27× | 5.79× | 0.0565 | 0.145 |
| 504 | 122,209 | 139,359 | 99.7% | LightGBM | 0.069 | 0.573 | 8.25× | 6.55× | 0.0033 | 0.073 |
| 504 | 122,209 | 139,359 | 99.7% | logistic | 0.069 | 0.556 | 8.01× | 6.41× | 0.0069 | 0.063 |
| 587 | 261,876 | 146,326 | 97.6% | LightGBM | 0.066 | 0.557 | 8.49× | 6.48× | 0.0036 | 0.062 |
| 587 | 261,876 | 146,326 | 97.6% | logistic | 0.066 | 0.539 | 8.21× | 6.29× | 0.0105 | 0.056 |

## By segment, wave and campaign type

| Origin | Segment | n | Base rate | LightGBM PR-AUC | LightGBM lift | LightGBM ECE | Logistic PR-AUC | Logistic lift | Logistic ECE |
|--:|---|--:|--:|--:|--:|--:|--:|--:|--:|
| 412 | habitual (prior premium buyer in category) | 30,793 | 0.248 | 0.637 | 3.26× | 0.0342 | 0.611 | 3.14× | 0.0929 |
| 412 | new to premium in category | 67,168 | 0.015 | 0.036 | 3.17× | 0.0135 | 0.029 | 2.60× | 0.0399 |
| 412 | wave day 412 (TypeA) | 94,688 | 0.088 | 0.577 | 5.89× | 0.0207 | 0.548 | 5.75× | 0.0576 |
| 412 | wave day 435 (TypeB) | 2,640 | 0.025 | 0.520 | 8.06× | 0.0119 | 0.464 | 7.91× | 0.0264 |
| 412 | wave day 463 (TypeB) | 123 | 0.122 | 0.362 | 3.15× | 0.0452 | 0.260 | 2.52× | 0.0564 |
| 412 | wave day 477 (TypeB) | 510 | 0.353 | 0.840 | 2.61× | 0.0436 | 0.802 | 2.61× | 0.0369 |
| 412 | all TypeA | 94,688 | 0.088 | 0.577 | 5.89× | 0.0207 | 0.548 | 5.75× | 0.0576 |
| 412 | all TypeB | 3,273 | 0.080 | 0.746 | 7.54× | 0.0110 | 0.702 | 7.54× | 0.0282 |
| 504 | habitual (prior premium buyer in category) | 42,424 | 0.203 | 0.623 | 3.70× | 0.0118 | 0.606 | 3.65× | 0.0201 |
| 504 | new to premium in category | 96,935 | 0.011 | 0.040 | 3.99× | 0.0004 | 0.031 | 3.24× | 0.0012 |
| 504 | wave day 504 (TypeA) | 138,933 | 0.069 | 0.573 | 6.55× | 0.0034 | 0.556 | 6.42× | 0.0069 |
| 504 | wave day 531 (TypeC) | 224 | 0.062 | 0.332 | 3.48× | 0.0286 | 0.323 | 3.48× | 0.0359 |
| 504 | wave day 575 (TypeB) | 202 | — | too few positives (5) | | | | | |
| 504 | all TypeA | 138,933 | 0.069 | 0.573 | 6.55× | 0.0034 | 0.556 | 6.42× | 0.0069 |
| 504 | all TypeB | 202 | — | too few positives (5) | | | | | |
| 504 | all TypeC | 224 | 0.062 | 0.332 | 3.48× | 0.0286 | 0.323 | 3.48× | 0.0359 |
| 587 | habitual (prior premium buyer in category) | 44,461 | 0.193 | 0.606 | 3.72× | 0.0117 | 0.588 | 3.67× | 0.0301 |
| 587 | new to premium in category | 101,865 | 0.010 | 0.034 | 3.97× | 0.0001 | 0.026 | 3.23× | 0.0020 |
| 587 | wave day 587 (TypeA) | 142,758 | 0.065 | 0.549 | 6.43× | 0.0036 | 0.531 | 6.25× | 0.0103 |
| 587 | wave day 624 (TypeB) | 406 | 0.490 | 0.872 | 1.94× | 0.0289 | 0.866 | 1.89× | 0.0627 |
| 587 | wave day 646 (TypeB) | 2,562 | 0.030 | 0.487 | 8.16× | 0.0073 | 0.415 | 7.90× | 0.0098 |
| 587 | wave day 659 (TypeB) | 600 | 0.082 | 0.455 | 4.49× | 0.0204 | 0.447 | 4.69× | 0.0420 |
| 587 | all TypeA | 142,758 | 0.065 | 0.549 | 6.43× | 0.0036 | 0.531 | 6.25× | 0.0103 |
| 587 | all TypeB | 3,568 | 0.091 | 0.752 | 7.29× | 0.0069 | 0.736 | 7.13× | 0.0201 |

## Reading

- Ranking holds at every origin: LightGBM lift 5.94× to 6.55×, and it beats the logistic baseline on PR-AUC and ECE at each origin.
- Calibration depends on recent data. At origin 412, trained on only two earlier TypeA waves, LightGBM predicts a mean of 0.108 against an observed 0.088, and its ECE 0.0200 misses the 0.02 target. Later origins, with more waves to learn from, pass.
- New-to-premium households keep a lift above 3× at every origin, but on a base rate near 1%, so their PR-AUC stays low.
- Every evaluation period is dominated by one TypeA wave, so these results say little about TypeB or TypeC campaigns. The model is not claimed to generalise equally to them.
- Segments with fewer than 100 rows or 10 positives are listed but not scored.
- Figure: `reports/figures/model/06_rolling_origin.png`.

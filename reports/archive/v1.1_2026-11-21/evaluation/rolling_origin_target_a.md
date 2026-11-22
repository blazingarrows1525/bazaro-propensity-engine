# Target A — rolling-origin check (real data)

> Each origin trains only on observations whose 30-day outcome window (cutoff to cutoff + 30, inclusive) closed before the origin, then scores the campaigns from that origin to the next. Settings are fixed across origins (171 trees, C = 0.1); calibration uses out-of-fold scores inside the training window. The official test result in the model card is unchanged.

## Overall by origin

| Origin | Train rows | Eval rows | TypeA share of eval | Model | Base rate | PR-AUC | ÷ base | Lift | ECE | Mean predicted |
|--:|--:|--:|--:|---|--:|--:|--:|--:|--:|--:|
| 412 | 24,758 | 97,961 | 96.7% | LightGBM | 0.090 | 0.583 | 6.49× | 5.86× | 0.0231 | 0.113 |
| 412 | 24,758 | 97,961 | 96.7% | logistic | 0.090 | 0.553 | 6.15× | 5.75× | 0.0622 | 0.152 |
| 504 | 122,209 | 139,359 | 99.7% | LightGBM | 0.071 | 0.577 | 8.16× | 6.49× | 0.0025 | 0.073 |
| 504 | 122,209 | 139,359 | 99.7% | logistic | 0.071 | 0.559 | 7.90× | 6.39× | 0.0073 | 0.064 |
| 587 | 261,876 | 146,326 | 97.6% | LightGBM | 0.067 | 0.562 | 8.41× | 6.45× | 0.0049 | 0.062 |
| 587 | 261,876 | 146,326 | 97.6% | logistic | 0.067 | 0.543 | 8.14× | 6.28× | 0.0108 | 0.056 |

## By segment, wave and campaign type

| Origin | Segment | n | Base rate | LightGBM PR-AUC | LightGBM lift | LightGBM ECE | Logistic PR-AUC | Logistic lift | Logistic ECE |
|--:|---|--:|--:|--:|--:|--:|--:|--:|--:|
| 412 | habitual (prior premium buyer in category) | 30,793 | 0.253 | 0.638 | 3.21× | 0.0357 | 0.612 | 3.06× | 0.1011 |
| 412 | new to premium in category | 67,168 | 0.015 | 0.039 | 3.11× | 0.0173 | 0.030 | 2.64× | 0.0444 |
| 412 | wave day 412 (TypeA) | 94,688 | 0.090 | 0.578 | 5.81× | 0.0236 | 0.549 | 5.69× | 0.0632 |
| 412 | wave day 435 (TypeB) | 2,640 | 0.025 | 0.519 | 8.06× | 0.0151 | 0.459 | 7.91× | 0.0324 |
| 412 | wave day 463 (TypeB) | 123 | 0.130 | 0.391 | 2.37× | 0.0450 | 0.291 | 2.96× | 0.0841 |
| 412 | wave day 477 (TypeB) | 510 | 0.355 | 0.841 | 2.65× | 0.0435 | 0.785 | 2.60× | 0.0504 |
| 412 | all TypeA | 94,688 | 0.090 | 0.578 | 5.81× | 0.0236 | 0.549 | 5.69× | 0.0632 |
| 412 | all TypeB | 3,273 | 0.081 | 0.746 | 7.48× | 0.0115 | 0.682 | 7.41× | 0.0339 |
| 504 | habitual (prior premium buyer in category) | 42,424 | 0.207 | 0.628 | 3.66× | 0.0081 | 0.609 | 3.60× | 0.0211 |
| 504 | new to premium in category | 96,935 | 0.011 | 0.042 | 4.03× | 0.0003 | 0.032 | 3.30× | 0.0013 |
| 504 | wave day 504 (TypeA) | 138,933 | 0.071 | 0.578 | 6.49× | 0.0025 | 0.559 | 6.39× | 0.0072 |
| 504 | wave day 531 (TypeC) | 224 | 0.067 | 0.357 | 3.90× | 0.0289 | 0.393 | 4.54× | 0.0389 |
| 504 | wave day 575 (TypeB) | 202 | — | too few positives (5) | | | | | |
| 504 | all TypeA | 138,933 | 0.071 | 0.578 | 6.49× | 0.0025 | 0.559 | 6.39× | 0.0072 |
| 504 | all TypeB | 202 | — | too few positives (5) | | | | | |
| 504 | all TypeC | 224 | 0.067 | 0.357 | 3.90× | 0.0289 | 0.393 | 4.54× | 0.0389 |
| 587 | habitual (prior premium buyer in category) | 44,461 | 0.196 | 0.611 | 3.71× | 0.0159 | 0.593 | 3.65× | 0.0308 |
| 587 | new to premium in category | 101,865 | 0.010 | 0.036 | 3.89× | 0.0002 | 0.027 | 3.13× | 0.0021 |
| 587 | wave day 587 (TypeA) | 142,758 | 0.066 | 0.554 | 6.41× | 0.0049 | 0.536 | 6.26× | 0.0106 |
| 587 | wave day 624 (TypeB) | 406 | 0.498 | 0.874 | 1.96× | 0.0349 | 0.869 | 1.91× | 0.0572 |
| 587 | wave day 646 (TypeB) | 2,562 | 0.030 | 0.477 | 8.05× | 0.0079 | 0.411 | 7.67× | 0.0106 |
| 587 | wave day 659 (TypeB) | 600 | 0.083 | 0.447 | 4.60× | 0.0196 | 0.441 | 4.40× | 0.0417 |
| 587 | all TypeA | 142,758 | 0.066 | 0.554 | 6.41× | 0.0049 | 0.536 | 6.26× | 0.0106 |
| 587 | all TypeB | 3,568 | 0.092 | 0.753 | 7.18× | 0.0089 | 0.739 | 7.18× | 0.0196 |

## Reading

- Ranking holds at every origin: LightGBM lift 5.86× to 6.49×, and it beats the logistic baseline on PR-AUC and ECE at each origin.
- Calibration depends on recent data. At origin 412, trained on only two earlier TypeA waves, LightGBM predicts a mean of 0.113 against an observed 0.090, and its ECE 0.0231 misses the 0.02 target. Later origins, with more waves to learn from, pass.
- New-to-premium households keep a lift above 3× at every origin, but on a base rate near 1%, so their PR-AUC stays low.
- Every evaluation period is dominated by one TypeA wave, so these results say little about TypeB or TypeC campaigns. The model is not claimed to generalise equally to them.
- Segments with fewer than 100 rows or 10 positives are listed but not scored.
- Figure: `reports/figures/model/06_rolling_origin.png`.

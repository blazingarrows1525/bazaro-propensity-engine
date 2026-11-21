# Uplift stretch goal — X5 RetailHero (real randomised SMS campaign)

> **Separate study.** X5 RetailHero is a different, real retailer. Its customers are never joined to dunnhumby and nothing here is Bazaro data. It is used because only a randomised treatment/control experiment can measure what a campaign causes.

Test fold: 40,008 clients. Purchase rate 63.7% with the SMS against 60.3% without: an average effect of **+3.32 points**.

## Test results

| Ranking | Uplift in top 30% | 95% CI | Qini AUC | 95% CI |
|---|--:|---|--:|---|
| random | +3.73 pts | +2.04 to +5.69 | 0.00020 | -0.00100 to 0.00150 |
| propensity only | +1.89 pts | +0.89 to +3.10 | -0.00061 | -0.00180 to 0.00070 |
| two-model | +6.47 pts | +4.45 to +8.19 | 0.00370 | 0.00220 to 0.00510 |
| class transformation | +8.06 pts | +6.33 to +9.85 | 0.00533 | 0.00410 to 0.00660 |

Uplift in top 30%: purchase rate of SMS clients minus no-SMS clients among the 30% ranked highest (the original competition metric). Qini AUC: mean gap above random targeting, per client. Intervals: 500 bootstrap resamples of the test fold.

Tree counts chosen on the validation fold: two-model 100, class transformation 100, propensity only 600.

## Uplift by decile

**class transformation**

| Decile | Clients | SMS rate | No-SMS rate | Uplift |
|--:|--:|--:|--:|--:|
| 1 | 4,001 | 68.6% | 53.8% | +14.8 pts |
| 2 | 4,001 | 61.1% | 56.0% | +5.1 pts |
| 3 | 4,001 | 61.3% | 57.4% | +3.9 pts |
| 4 | 4,001 | 63.8% | 61.1% | +2.7 pts |
| 5 | 4,001 | 64.2% | 63.0% | +1.2 pts |
| 6 | 4,001 | 63.9% | 62.7% | +1.2 pts |
| 7 | 4,001 | 65.0% | 60.5% | +4.5 pts |
| 8 | 4,001 | 62.8% | 61.7% | +1.1 pts |
| 9 | 4,000 | 60.6% | 60.8% | -0.3 pts |
| 10 | 4,000 | 64.6% | 65.2% | -0.6 pts |

**propensity only**

| Decile | Clients | SMS rate | No-SMS rate | Uplift |
|--:|--:|--:|--:|--:|
| 1 | 4,001 | 97.4% | 95.9% | +1.5 pts |
| 2 | 4,001 | 89.8% | 89.1% | +0.8 pts |
| 3 | 4,001 | 83.7% | 81.8% | +1.8 pts |
| 4 | 4,001 | 75.9% | 74.0% | +2.0 pts |
| 5 | 4,001 | 70.2% | 64.9% | +5.3 pts |
| 6 | 4,001 | 61.4% | 56.6% | +4.8 pts |
| 7 | 4,001 | 51.2% | 48.5% | +2.8 pts |
| 8 | 4,001 | 44.5% | 41.8% | +2.6 pts |
| 9 | 4,000 | 35.8% | 33.7% | +2.1 pts |
| 10 | 4,000 | 22.0% | 21.8% | +0.2 pts |

## Scenario (scenario-estimated, not a forecast)

Extra buyers caused by the SMS, per 10,000 clients in a campaign like this one:

| Strategy | Extra buyers |
|---|--:|
| sms everyone | 332 |
| sms top 30pct by class transformation | 242 |
| sms top 30pct by propensity | 57 |

Sending to the top 30% reaches 3,000 clients; sending to everyone reaches 10,000. The numbers come from this test fold and carry the intervals above; they are not Bazaro estimates.

Figures: `reports/figures/uplift/01_qini_curves.png`, `02_uplift_by_decile.png`.

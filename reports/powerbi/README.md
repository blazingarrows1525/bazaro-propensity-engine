# Power BI report

Five pages for week 7 of the internship timeline, "Visualization & storytelling (Power BI)". The report is built only
from the totals and averages that are already public in this repository. It holds no household rows.

## Open it

1. Install [Power BI Desktop](https://www.microsoft.com/power-platform/products/power-bi/desktop) on Windows. It is free; this report was made with version 2.155.
2. Double-click `Bazaro.pbip` in this folder.
3. The first time, press **Refresh now** in the bar above the page. The tables are part of the project, so it takes a few seconds and needs no other file, no sign-in and no internet.

## Present it (about 8 minutes)

| Page | What to say | What to show |
|---|---|---|
| 1. Sales and shopping patterns | Two years of real shopping: $8.06 million, 276,484 baskets, 2,500 households. The store's own brand is 27.8% of sales | Choose a department at the top or click a bar: the page follows. The dark columns are the first five and the last seven days of the month |
| 2. Campaigns and own-brand uptake | Campaigns went to households that already spent 4.4 times as much, so comparing the groups does not measure a campaign. Habit is what predicts a purchase: 57% against 1% | The two bars of earlier spend, then the bars by last purchase |
| 3. Target A | The best-scored tenth of the offers holds 64% of the purchases. All three goals of the brief are met: 6.43× (3×), 8.40× (4×) and an error of 0.003 (0.02) | The first column against the dotted average |
| 4. Campaign planner | One best list for each offer is worth $2,026, one length for all $1,799, contacting everyone $1,626. These are scenario estimates from four example values, not data | Choose Beef at the top left: its best list is the top 30%. Raise the profit to $6 and it becomes the top 40% |
| 5. Target B (SYNTHETIC) | The sign-ups are simulated. The model reaches 2.21× (95% interval 1.7× to 3.1×), below the 3× of the brief | The pink notice, then the table of what is real and what is simulated |

Keep to these words: the score says who is **likely** to buy, not who buys because of a coupon. Say **own brand**, not
premium. Weekday names are **inferred** from the holidays. Target B is always **SYNTHETIC**.

Solid lines and filled bars are real, dashed lines and hollow bars are simulated, dotted lines are comparisons.

## The pages

![Page 1: sales and shopping patterns](pictures/1-sales.png)
![Page 2: campaigns and own-brand uptake](pictures/2-campaigns.png)
![Page 3: Target A, how good is the list](pictures/3-target-a.png)
![Page 4: campaign planner](pictures/4-planner.png)
![Page 5: Target B, membership sign-up, SYNTHETIC](pictures/5-target-b-SYNTHETIC.png)

## Where the numbers come from

`scripts/build_powerbi_tables.py` reads `reports/eda/eda_dashboard.json` and three files in
`apps/web/src/data/generated/`, and writes 23 small tables twice: to `data/*.csv` for reading, and into the report's
model. `tests/analysis/test_powerbi_tables.py` checks that all three agree.

When the JSON files change: run `python -I scripts/build_powerbi_tables.py`, open the report, press **Refresh**, save.

Checked on 2026-12-22 in Power BI Desktop: all 6,095 table rows and 342 headline values equal the JSON files, and the 27
best lists equal the ones the website's planner computed that day. The simpler website of 2026-12-31 no longer shows a
list for each offer; this report does.

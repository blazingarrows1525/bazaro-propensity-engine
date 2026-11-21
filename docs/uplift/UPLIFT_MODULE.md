# Uplift module (stretch goal): who does a campaign actually move?

> **Separate real study.** X5 RetailHero is a different, real retailer: a Russian grocer that ran a
> randomised SMS campaign. Its customers are never joined to dunnhumby, and nothing here is
> Bazaro data. It answers a question the propensity models cannot: what does a campaign *cause*?

## Why this module exists

Target A ranks households by how likely they are to buy premium. Its model card warns that the
top of that ranking is mostly households that already buy premium, so a coupon may change little
for them. Measuring that needs a randomised experiment, where some customers get the campaign
and comparable ones don't. dunnhumby has no such control group. X5 RetailHero does.

## Data

| Table | Rows | Use |
|---|--:|---|
| `uplift_train` | 200,039 clients | treatment flag (SMS or not, 49.98% treated) and outcome (purchased during the campaign) |
| `clients` | 400,162 | loyalty-card issue and redeem dates, age, gender |
| `purchases` | 45,786,568 lines | purchase history, all recorded before the campaign |

The files are the scikit-uplift `fetch_x5` copies of the X5 RetailHero competition data, from
`https://sklift.s3.eu-west-2.amazonaws.com/`. They are downloaded to
`data/raw/x5_retailhero/` (gitignored), and their checksums are in `data/raw/README.md`.

## Method

- **Features (24, `src/bazaro/uplift/features.py`).** Transaction counts and spend, recency and tenure, stores visited, loyalty points earned and spent, activity in the last 30 days, basket size, age, gender and loyalty-card timing. Every feature predates the campaign.
- **Split.** A stratified random split into 60% train, 20% validation and 20% test, by treatment and outcome, with seed 42. A random split is correct here because treatment was randomised.
- **Rankings compared on the test fold, scored once:**
  - random targeting, the reference
  - propensity only: LightGBM's P(buy), ignoring treatment, the way Target A ranks
  - two-model learner: P(buy with SMS) minus P(buy without SMS)
  - class transformation: Jaskowski and Jaroszewicz (2012), valid because treatment is a 50/50 split
- **Tuning.** Each learner's tree count is chosen on the validation fold by Qini.
- **Metrics (`src/bazaro/uplift/metrics.py`, hand-checked in tests).**
  - Uplift in the top 30% is the purchase rate of SMS clients minus no-SMS clients among the 30% ranked highest. It was the competition metric.
  - Qini AUC is the mean gap above random targeting, per client.
  - Intervals come from 500 bootstrap resamples of the test fold.

## Results (test fold, 40,008 clients)

The SMS raised the purchase rate from 60.3% to 63.7%, an average effect of **+3.3 points**.

| Ranking | Uplift in top 30% | 95% CI | Qini AUC |
|---|--:|---|--:|
| Random | +3.7 pts | +2.0 to +5.7 | 0.0002 |
| Propensity only | +1.9 pts | +0.9 to +3.1 | −0.0006 |
| Two-model | +6.5 pts | +4.5 to +8.2 | 0.0037 |
| **Class transformation** | **+8.1 pts** | +6.3 to +9.9 | **0.0053** |

![Qini curves](../../reports/figures/uplift/01_qini_curves.png)

What this shows:

- **Uplift targeting works.** Among the top 30% by class transformation, the SMS adds 8.1 points, more than twice its average effect. In the top decile it adds 14.8 points.
- **Propensity targeting does not find persuadable customers.** It does no better than random: its intervals overlap random's, and its Qini is slightly below zero. In its top decile, 97.4% of clients buy with the SMS and 95.9% buy without it, so the message changes almost nothing for them.
- **For Bazaro,** this supports the caution in the Target A model card. Use propensity to estimate who will buy. Use a controlled test and an uplift model to decide who should get a coupon.

### Scenario (scenario-estimated, not a forecast)

Per 10,000 clients in a campaign like this one:

| Strategy | SMS sent | Extra buyers caused |
|---|--:|--:|
| Send to everyone | 10,000 | 332 |
| Send to the top 30% by class transformation | 3,000 | 242 |
| Send to the top 30% by propensity | 3,000 | 57 |

Targeting by uplift reaches about 73% of the extra buyers with 30% of the messages. These numbers
come from one test fold and carry the intervals above. They are not Bazaro estimates, and no
margin is attached because the data has no product margins.

## Reproduce

```bash
python -I scripts/build_x5_features.py
```

```bash
python -I scripts/train_uplift.py
```

The first script streams the 4 GB purchase file in about 2 minutes. The second trains and
evaluates in about 30 seconds, and a rerun gives byte-identical results. Tests are in
`tests/uplift/test_uplift.py`: metrics on hand-checked examples, a simulation with known uplift,
and purchase aggregation, including a transaction split across file chunks.

## Limits

- One campaign, one channel (SMS) and one retailer. The size of the effect will not transfer to Bazaro, but the method will.
- The outcome is any purchase during the campaign, not a premium purchase.
- The uplift scores rank clients well, but individual uplift estimates are noisy. Use them to rank, not as per-client effects.

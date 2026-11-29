"""Build Target B: SYNTHETIC Bazaro Plus membership -> SYNTHETIC labels -> REAL behaviour features.

PROVENANCE (shown on every output)
    real transactions and household IDs  (dunnhumby); real campaign exposures feed FEATURES only
    SYNTHETIC membership events and SYNTHETIC membership offers  (bazaro.synthetic.membership v2, fixed seed)
    SYNTHETIC Target B labels    (bazaro.labels.target_b)

Inputs : data/processed/canonical/*.parquet  (real, from scripts/build_canonical_db.py)
Outputs: data/synthetic/bazaro_plus_membership_SYNTHETIC.parquet        (gitignored, reproducible)
         data/synthetic/bazaro_plus_offers_SYNTHETIC.parquet             (gitignored, reproducible)
         data/synthetic/target_b_labels_SYNTHETIC.parquet                (gitignored, reproducible)
         data/processed/features/target_b_features.parquet               (gitignored)
         reports/synthetic/target_b_build_report.json + .md              (committed, statistics only)
         reports/synthetic/target_b_membership_sample_SYNTHETIC.csv      (local only, git-ignored, 50 rows)
Run:  python -I scripts/build_target_b.py [--seed 20261121]
"""
from __future__ import annotations

import argparse
import json
import sys
import time
from pathlib import Path

import numpy as np
import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src"))
from bazaro.evaluation.split import TARGET_B_SPLIT, embargo_split  # noqa: E402
from bazaro.features.target_b import build_target_b_features  # noqa: E402
from bazaro.labels.target_b import (HORIZON_DAYS, build_target_b_labels, scoring_days,  # noqa: E402
                                    validate_offers, validate_target_b)
from bazaro.synthetic.membership import (COEF, DEFAULT_SEED, ELIGIBILITY, GENERATOR_VERSION,  # noqa: E402
                                         OFFERS, PROGRAM, build_activity, simulate_programme)

CANON = ROOT / "data/processed/canonical"
SYN = ROOT / "data/synthetic"
FEAT = ROOT / "data/processed/features"
REPORT = ROOT / "reports/synthetic"
BANNER = ("SYNTHETIC membership and SYNTHETIC Target B labels, generated on REAL dunnhumby households "
          "and transactions. Results show whether the pipeline learns the simulated process; they are "
          "not evidence about real membership signups.")


def log(msg):
    print(f"[{time.strftime('%H:%M:%S')}] {msg}", flush=True)


def load():
    log("loading canonical tables (real) ...")
    t = {"tx": pd.read_parquet(CANON / "fact_transaction_line.parquet",
                               columns=["customer_id", "basket_id", "day", "product_id", "sales_value",
                                        "coupon_disc", "retail_disc", "store_id"]),
         "dim_product": pd.read_parquet(CANON / "dim_product.parquet",
                                        columns=["product_id", "commodity_desc", "is_premium"]),
         "dim_customer": pd.read_parquet(CANON / "dim_customer.parquet"),
         "redemptions": pd.read_parquet(CANON / "fact_coupon_redemption.parquet")}
    camp = pd.read_parquet(CANON / "dim_campaign.parquet")
    t["exposures"] = pd.read_parquet(CANON / "fact_campaign_exposure.parquet").merge(
        camp[["campaign_id", "start_day"]], on="campaign_id", how="left")
    return t


def leakage_audit(t, labels, cutoffs):
    """Change or duplicate EVERY real row at/after each cutoff; features at that cutoff must not move."""
    out = {}
    for c in cutoffs:
        lab = labels[labels["scoring_day"] == c]
        base = build_target_b_features(lab, **t)
        p = {k: v.copy() for k, v in t.items()}
        fut = p["tx"]["day"] >= c
        p["tx"].loc[fut, "sales_value"] = p["tx"].loc[fut, "sales_value"] * 7 + 1
        p["tx"].loc[fut, "basket_id"] += 10**12
        p["tx"] = pd.concat([p["tx"], p["tx"][fut].assign(day=c)], ignore_index=True)
        p["exposures"] = pd.concat([p["exposures"], p["exposures"].assign(start_day=c)], ignore_index=True)
        p["redemptions"] = pd.concat([p["redemptions"], p["redemptions"].assign(day=c)], ignore_index=True)
        pert = build_target_b_features(lab, **p)
        same = base.reset_index(drop=True).equals(pert.reset_index(drop=True))
        out[str(c)] = {"rows": int(len(lab)), "invariant": bool(same)}
        log(f"  leakage audit cutoff {c}: invariant={same}")
    return out


def quartile_join_rates(membership, act, name, start, end):
    v = pd.Series(act.window_sum(name, start, end), index=act.customer_ids)
    joined = membership.set_index("customer_id")["signup_day"].notna()
    q = pd.qcut(v.rank(method="first"), 4, labels=["Q1 (low)", "Q2", "Q3", "Q4 (high)"])
    return {str(k): round(float(joined[q == k].mean()), 4) for k in q.cat.categories}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--seed", type=int, default=DEFAULT_SEED)
    args = ap.parse_args()
    for d in (SYN, FEAT, REPORT):
        d.mkdir(parents=True, exist_ok=True)

    t = load()
    txp = t["tx"].merge(t["dim_product"][["product_id", "is_premium"]], on="product_id", how="left")
    txp["is_premium"] = txp["is_premium"].fillna(0)
    act = build_activity(txp, t["dim_customer"]["customer_id"].to_numpy())

    log(f"simulating SYNTHETIC membership (seed={args.seed}, v{GENERATOR_VERSION}) ...")
    mem, offers = simulate_programme(act, seed=args.seed)
    labels = build_target_b_labels(mem, act, days=scoring_days())
    checks = {**validate_target_b(mem, labels, act), **validate_offers(offers, mem, act)}
    failed = [k for k, v in checks.items() if not v["passed"]]
    log(f"  membership={len(mem):,}  label rows={len(labels):,}  positives={int(labels['label'].sum()):,}  "
        f"failed checks={failed}")
    if failed:
        raise SystemExit(f"integrity checks failed: {failed}")

    log("building REAL point-in-time features ...")
    feats = build_target_b_features(labels, **t)
    audit = leakage_audit(t, labels, [148, 344, 568])
    if not all(v["invariant"] for v in audit.values()):
        raise SystemExit("leakage audit failed")

    mem.to_parquet(SYN / "bazaro_plus_membership_SYNTHETIC.parquet", index=False)
    offers.to_parquet(SYN / "bazaro_plus_offers_SYNTHETIC.parquet", index=False)
    labels.to_parquet(SYN / "target_b_labels_SYNTHETIC.parquet", index=False)
    feats.to_parquet(FEAT / "target_b_features.parquet", index=False)
    mem.sample(50, random_state=0).sort_values("customer_id").to_csv(
        REPORT / "target_b_membership_sample_SYNTHETIC.csv", index=False)

    lf = labels.rename(columns={"scoring_day": "cutoff_day"})
    tr, va, te = embargo_split(lf, **TARGET_B_SPLIT)

    def fold(p):
        return {"rows": int(len(p)), "positives": int(p["label"].sum()),
                "base_rate": round(float(p["label"].mean()), 4),
                "unique_households": int(p["customer_id"].nunique()),
                "unique_positive_households": int(p.loc[p["label"] == 1, "customer_id"].nunique()),
                "scoring_days": sorted(int(x) for x in p["cutoff_day"].unique())}

    signups = mem["signup_day"].dropna().astype(int)
    rep = {
        "banner": BANNER,
        "provenance": {"transactions": "real (dunnhumby)", "household_ids": "real (dunnhumby)",
                       "campaign_exposures": "real (dunnhumby); features only, not used by the generator",
                       "membership_offers": "SYNTHETIC", "membership_events": "SYNTHETIC",
                       "target_b_labels": "SYNTHETIC", "features": "real behaviour, as-of scoring day"},
        "generator": {"version": GENERATOR_VERSION, "seed": args.seed, "program": PROGRAM,
                      "eligibility": ELIGIBILITY, "coefficients": COEF, "offers": OFFERS},
        "offers": {"offers_sent": int(len(offers)), "households_offered": int(offers["customer_id"].nunique()),
                   "offer_days": sorted(int(d) for d in offers["offer_day"].unique())},
        "membership": {"households": int(len(mem)),
                       "status_at_end": {k: int(v) for k, v in mem["status_at_end"].value_counts().items()},
                       "joined_share": round(float(mem["signup_day"].notna().mean()), 4),
                       "signups_by_quarter_of_programme": {
                           f"days {a}-{min(a + 89, PROGRAM['data_end_day'])}": int(((signups >= a) & (signups < a + 90)).sum())
                           for a in range(PROGRAM["launch_day"], PROGRAM["data_end_day"] + 1, 90)}},
        "behaviour_check": {
            "join_rate_by_programme_spend_quartile": quartile_join_rates(mem, act, "spend", PROGRAM["launch_day"], 712),
            "join_rate_by_programme_basket_quartile": quartile_join_rates(mem, act, "baskets", PROGRAM["launch_day"], 712)},
        "labels": {"horizon_days": HORIZON_DAYS, "rows": int(len(labels)), "positives": int(labels["label"].sum()),
                   "by_scoring_day": [{"scoring_day": int(d), "eligible_non_members": int(len(g)),
                                       "positives": int(g["label"].sum()), "rate": round(float(g["label"].mean()), 4)}
                                      for d, g in labels.groupby("scoring_day")]},
        "split": {"boundaries": TARGET_B_SPLIT, "train": fold(tr), "valid": fold(va), "test": fold(te),
                  "dropped_in_embargo_gaps": int(len(lf) - len(tr) - len(va) - len(te))},
        "integrity_checks": checks,
        "leakage_audit": audit,
        "features": {"n_features": len(feats.attrs["feature_columns"]), "columns": feats.attrs["feature_columns"]},
    }
    (REPORT / "target_b_build_report.json").write_text(json.dumps(rep, indent=2, default=str), encoding="utf-8")
    write_md(rep)
    log("done.")


def write_md(r):
    L = ["# Target B build report (SYNTHETIC membership)", "",
         f"> **{r['banner']}**", "",
         "| Layer | Provenance |", "|---|---|"]
    L += [f"| {k.replace('_', ' ')} | {v} |" for k, v in r["provenance"].items()]
    g = r["generator"]
    L += ["", f"Generator v{g['version']}, seed {g['seed']}. Assumptions: "
          "`docs/synthetic/TARGET_B_SYNTHETIC_ASSUMPTIONS.md`.", "",
          "## Synthetic membership", "", "| Status at day 711 | Households |", "|---|--:|"]
    L += [f"| {k} | {v:,} |" for k, v in r["membership"]["status_at_end"].items()]
    L += ["", f"Joined share: {r['membership']['joined_share']:.1%}.", "",
          "| Programme period | Signups |", "|---|--:|"]
    L += [f"| {k} | {v:,} |" for k, v in r["membership"]["signups_by_quarter_of_programme"].items()]
    L += ["", "### Does behaviour drive signup? (join rate by quartile)", "",
          "| Quartile | by spend | by baskets |", "|---|--:|--:|"]
    bs, bb = r["behaviour_check"].values()
    L += [f"| {q} | {bs[q]:.1%} | {bb[q]:.1%} |" for q in bs]
    L += ["", "## Labels (signup within 90 days of the scoring day)", "",
          "| Scoring day | Eligible non-members | Positives | Rate |", "|--:|--:|--:|--:|"]
    L += [f"| {x['scoring_day']} | {x['eligible_non_members']:,} | {x['positives']:,} | {x['rate']:.1%} |"
          for x in r["labels"]["by_scoring_day"]]
    s = r["split"]
    L += ["", "## Chronological split with embargo gaps", "",
          "| Fold | Scoring days | Rows | Positives | Base rate | Households | Positive households |",
          "|---|---|--:|--:|--:|--:|--:|"]
    for f in ("train", "valid", "test"):
        x = s[f]
        L.append(f"| {f} | {', '.join(map(str, x['scoring_days']))} | {x['rows']:,} | {x['positives']:,} | "
                 f"{x['base_rate']:.1%} | {x['unique_households']:,} | {x['unique_positive_households']:,} |")
    L += ["", f"Rows dropped in the embargo gaps: {s['dropped_in_embargo_gaps']:,}.", "",
          "## Integrity checks", "", "| Check | Passed | Violations |", "|---|---|--:|"]
    L += [f"| {k} | {'yes' if v['passed'] else 'NO'} | {v['violations']} |" for k, v in r["integrity_checks"].items()]
    L += ["", "## Leakage audit (real data, every row at or after the cutoff changed or duplicated)", "",
          "| Cutoff | Rows | Features unchanged |", "|--:|--:|---|"]
    L += [f"| {c} | {v['rows']:,} | {'yes' if v['invariant'] else 'NO'} |" for c, v in r["leakage_audit"].items()]
    L += ["", f"Features: {r['features']['n_features']} (real behaviour, as-of the scoring day)."]
    (REPORT / "target_b_build_report.md").write_text("\n".join(L) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()

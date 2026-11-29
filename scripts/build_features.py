"""Build the Target A point-in-time feature matrix from the canonical DB (real data).

Inputs  (gitignored, produced by scripts/build_canonical_db.py + scripts/build_target_a_labels.py):
  data/processed/canonical/*.parquet
  data/processed/target_a_labels.parquet
Outputs:
  data/processed/features/target_a_features.parquet   (gitignored — derived from licensed data)
  reports/features/feature_report.json + .md          (committed — stats only)
  reports/features/target_a_features_sample.csv        (local only, git-ignored — 50-row inspection sample)
  reports/features/leakage_audit.json                  (committed — real-data invariance audit)

Run:  python -I scripts/build_features.py [--skip-audit]
"""
from __future__ import annotations

import json
import sys
import time
from pathlib import Path

import numpy as np
import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src"))
from bazaro.features.point_in_time import OBS_KEYS, build_feature_matrix, feature_columns  # noqa: E402

CANON = ROOT / "data/processed/canonical"
LABELS = ROOT / "data/processed/target_a_labels.parquet"
OUT_DIR = ROOT / "data/processed/features"
REPORT_DIR = ROOT / "reports/features"


def log(msg: str) -> None:
    print(f"[{time.strftime('%H:%M:%S')}] {msg}", flush=True)


def load_tables() -> dict:
    log("loading canonical tables ...")
    t = {
        "labels": pd.read_parquet(LABELS),
        "tx": pd.read_parquet(CANON / "fact_transaction_line.parquet",
                              columns=["customer_id", "basket_id", "day", "product_id", "sales_value",
                                       "coupon_disc", "retail_disc", "store_id"]),
        "dim_product": pd.read_parquet(CANON / "dim_product.parquet",
                                       columns=["product_id", "commodity_desc", "is_premium"]),
        "dim_customer": pd.read_parquet(CANON / "dim_customer.parquet"),
        "dim_campaign": pd.read_parquet(CANON / "dim_campaign.parquet"),
        "bridge": pd.read_parquet(CANON / "bridge_coupon_product.parquet"),
        "redemptions": pd.read_parquet(CANON / "fact_coupon_redemption.parquet"),
    }
    exp = pd.read_parquet(CANON / "fact_campaign_exposure.parquet")
    t["exposures"] = exp.merge(t["dim_campaign"][["campaign_id", "start_day"]], on="campaign_id", how="left")
    log(f"  labels={len(t['labels']):,}  tx={len(t['tx']):,}  exposures={len(t['exposures']):,}")
    return t


# ---------------------------------------------------------------- leakage audit (real data)
def perturb_future(t: dict, cutoff: int) -> dict:
    """Return copies of the tables where EVERY row at/after `cutoff` is changed or duplicated.

    Nothing new is invented about any customer: existing future rows are scaled, re-keyed,
    re-assigned to other real products, and duplicated onto the cutoff day itself. If any
    feature for an observation with cutoff <= `cutoff` moves, the pipeline leaks.
    """
    p = {k: v.copy() for k, v in t.items()}
    tx = p["tx"]
    fut = (tx["day"] >= cutoff).to_numpy()
    rng = np.random.default_rng(cutoff)
    tx.loc[fut, "sales_value"] = tx.loc[fut, "sales_value"] * 7 + 1
    tx.loc[fut, "coupon_disc"] = tx.loc[fut, "coupon_disc"] - 1
    tx.loc[fut, "retail_disc"] = tx.loc[fut, "retail_disc"] - 1
    tx.loc[fut, "basket_id"] = tx.loc[fut, "basket_id"] + 10**12
    tx.loc[fut, "store_id"] = tx.loc[fut, "store_id"] + 10**6
    tx.loc[fut, "product_id"] = rng.permutation(tx.loc[fut, "product_id"].to_numpy())  # other real products
    dup = tx[fut].sample(frac=0.2, random_state=cutoff).assign(day=cutoff)                # rows exactly at cutoff
    p["tx"] = pd.concat([tx, dup], ignore_index=True)

    red = p["redemptions"]
    rf = red["day"] >= cutoff
    p["redemptions"] = pd.concat([red, red[rf].assign(day=cutoff)], ignore_index=True)

    ex = p["exposures"]
    ef = ex["start_day"] >= cutoff
    p["exposures"] = pd.concat([ex, ex[ef].assign(campaign_id=ex["campaign_id"].max() + 1000, start_day=cutoff)],
                               ignore_index=True)
    return p


def leakage_audit(t: dict) -> dict:
    cutoffs = np.sort(t["labels"]["feature_cutoff_day"].unique())
    picks = sorted({int(cutoffs[0]), int(cutoffs[len(cutoffs) // 2]), int(cutoffs[-1])})
    results = []
    for c in picks:
        sub = t["labels"][t["labels"]["feature_cutoff_day"] <= c].reset_index(drop=True)
        args = {k: v for k, v in t.items() if k != "labels"}
        t0 = time.time()
        base = build_feature_matrix(sub, **args)
        pert = build_feature_matrix(sub, **perturb_future(args, c))
        try:
            pd.testing.assert_frame_equal(base, pert)
            ok, detail = True, ""
        except AssertionError as e:  # pragma: no cover - only on a leak
            ok, detail = False, str(e)[:500]
        results.append({"cutoff_day": c, "observations_checked": int(len(sub)),
                        "future_tx_rows_perturbed": int((t["tx"]["day"] >= c).sum()),
                        "invariant": ok, "detail": detail, "seconds": round(time.time() - t0, 1)})
        log(f"  audit cutoff={c}: {len(sub):,} obs, invariant={ok}")
    return {"method": "perturb every transaction/redemption/exposure row at or after the cutoff "
                      "(scale, re-key, reassign product, duplicate onto cutoff day) and rebuild; "
                      "features for observations with cutoff <= that day must be identical",
            "cutoffs_checked": picks, "all_invariant": all(r["invariant"] for r in results), "results": results}


# ---------------------------------------------------------------- feature report
def feature_report(m: pd.DataFrame, labels: pd.DataFrame, build_seconds: float, audit: dict | None) -> dict:
    from sklearn.metrics import roc_auc_score

    y = labels.set_index("observation_id").loc[m["observation_id"], "label"].to_numpy()
    feats = feature_columns(m)
    rows = []
    for c in feats:
        s = m[c]
        info = {"feature": c, "family": c.split("_")[0] if c != "campaign_type" else "camp",
                "dtype": str(s.dtype), "null_rate": round(float(s.isna().mean()), 5)}
        if pd.api.types.is_numeric_dtype(s):
            v = s.astype("float64")
            info.update({"mean": round(float(v.mean()), 5), "std": round(float(v.std()), 5),
                         "min": round(float(v.min()), 5), "p50": round(float(v.median()), 5),
                         "max": round(float(v.max()), 5)})
            ok = v.notna().to_numpy()
            if ok.sum() > 1000 and 0 < y[ok].mean() < 1 and v[ok].nunique() > 1:
                auc = roc_auc_score(y[ok], v[ok].to_numpy())
                info["univariate_auc"] = round(float(auc), 4)
                info["suspicious"] = bool(abs(auc - 0.5) > 0.35)
        else:
            info["n_unique"] = int(s.nunique(dropna=True))
            info["top_values"] = {str(k): int(n) for k, n in s.value_counts(dropna=True).head(6).items()}
        rows.append(info)
    fam = pd.Series([r["family"] for r in rows]).value_counts().to_dict()
    ranked = sorted([r for r in rows if "univariate_auc" in r], key=lambda r: -abs(r["univariate_auc"] - 0.5))
    return {
        "source": "dunnhumby The Complete Journey (real data) via canonical DB",
        "observations": int(len(m)), "n_features": len(feats), "features_by_family": fam,
        "windows_days": m.attrs.get("windows"), "build_seconds": round(build_seconds, 1),
        "positive_base_rate": round(float(y.mean()), 5),
        "no_history_rate": round(float((m["cust_has_history"] == 0).mean()), 5),
        "no_commodity_history_rate": round(float((m["cc_has_history"] == 0).mean()), 5),
        "top_univariate_auc": [{"feature": r["feature"], "auc": r["univariate_auc"]} for r in ranked[:12]],
        "suspicious_features": [r["feature"] for r in rows if r.get("suspicious")],
        "leakage_audit": audit, "features": rows,
    }


def write_markdown(rep: dict) -> None:
    L = ["# Target A — Point-in-Time Feature Report", "",
         "> Features built from **real** dunnhumby data strictly before each observation's cutoff day "
         "(`day < feature_cutoff_day`). Definitions: `docs/features/FEATURE_DICTIONARY.md`.", "",
         f"- Observations: **{rep['observations']:,}**  ·  Features: **{rep['n_features']}**  ·  "
         f"Windows: {rep['windows_days']} days  ·  Build: {rep['build_seconds']}s",
         f"- Positive base rate (from labels, not stored in matrix): {rep['positive_base_rate']:.4f}",
         f"- Observations with no pre-cutoff purchase history: {rep['no_history_rate']:.2%}  ·  "
         f"no history in the target commodity: {rep['no_commodity_history_rate']:.2%}",
         f"- Features by family: " + ", ".join(f"`{k}`={v}" for k, v in rep["features_by_family"].items()), ""]
    a = rep.get("leakage_audit")
    if a:
        L += ["## Leakage audit (real data)", "", f"_{a['method']}_", "",
              "| Cutoff day | Observations checked | Future tx rows perturbed | Invariant | Seconds |",
              "|--:|--:|--:|---|--:|"]
        for r in a["results"]:
            L.append(f"| {r['cutoff_day']} | {r['observations_checked']:,} | {r['future_tx_rows_perturbed']:,} | "
                     f"{'PASS' if r['invariant'] else 'FAIL'} | {r['seconds']} |")
        L += ["", f"**Result: {'ALL INVARIANT — no leakage detected' if a['all_invariant'] else 'LEAK DETECTED'}**", ""]
    L += ["## Strongest univariate signals (AUC vs label; 0.5 = no signal)", "",
          "| Feature | Univariate AUC |", "|---|--:|"]
    for r in rep["top_univariate_auc"]:
        L.append(f"| `{r['feature']}` | {r['auc']:.4f} |")
    L += ["", f"Flagged by the screen (|AUC−0.5| > 0.35): {rep['suspicious_features'] or 'none'}", "",
          "> How to read the flag: it is a *screen*, not a verdict. A pre-cutoff feature with high "
          "univariate AUC is leakage only if the leakage audit above is **not** invariant. When the audit "
          "passes, a strong feature is strong because the behaviour is habitual — here, households that "
          "already bought private label in the target commodity convert at a far higher rate "
          "(label stats: ~21.7% vs ~1.3%). That is exactly the propensity-≠-uplift caution in the label spec.", "",
          "## Feature statistics", "",
          "| Feature | Family | Type | Null rate | Mean | P50 | Min | Max | Uni-AUC |", "|---|---|---|--:|--:|--:|--:|--:|--:|"]
    for r in rep["features"]:
        if "mean" in r:
            L.append(f"| `{r['feature']}` | {r['family']} | {r['dtype']} | {r['null_rate']:.3f} | {r['mean']:.3f} | "
                     f"{r['p50']:.3f} | {r['min']:.3f} | {r['max']:.3f} | {r.get('univariate_auc', float('nan')):.3f} |")
        else:
            top = ", ".join(f"{k}:{v:,}" for k, v in list(r["top_values"].items())[:3])
            L.append(f"| `{r['feature']}` | {r['family']} | {r['dtype']} | {r['null_rate']:.3f} | "
                     f"{r['n_unique']} unique — {top} | | | | |")
    (REPORT_DIR / "feature_report.md").write_text("\n".join(L), encoding="utf-8")


def main() -> None:
    skip_audit = "--skip-audit" in sys.argv
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    REPORT_DIR.mkdir(parents=True, exist_ok=True)
    t = load_tables()

    log("building feature matrix ...")
    t0 = time.time()
    m = build_feature_matrix(**t)
    build_seconds = time.time() - t0
    log(f"  matrix: {m.shape[0]:,} rows x {len(feature_columns(m))} features in {build_seconds:.1f}s")

    m.to_parquet(OUT_DIR / "target_a_features.parquet", index=False)
    m.head(50).to_csv(REPORT_DIR / "target_a_features_sample.csv", index=False)

    audit = None
    audit_path = REPORT_DIR / "leakage_audit.json"
    if not skip_audit:
        log("leakage audit on real data ...")
        audit = leakage_audit(t)
        audit_path.write_text(json.dumps(audit, indent=2), encoding="utf-8")
    elif audit_path.exists():
        audit = json.loads(audit_path.read_text(encoding="utf-8"))
        log(f"  --skip-audit: reusing previous audit from {audit_path.name} (cutoffs {audit['cutoffs_checked']})")

    log("writing feature report ...")
    rep = feature_report(m, t["labels"], build_seconds, audit)
    (REPORT_DIR / "feature_report.json").write_text(json.dumps(rep, indent=2), encoding="utf-8")
    write_markdown(rep)
    status = "OK" if (audit is None or audit["all_invariant"]) else "LEAK DETECTED"
    log(f"done - {status}.  matrix: {OUT_DIR / 'target_a_features.parquet'}")
    log(f"  report: {REPORT_DIR / 'feature_report.md'}")
    if rep["suspicious_features"]:
        log(f"  WARNING suspicious univariate AUC: {rep['suspicious_features']}")


if __name__ == "__main__":
    main()

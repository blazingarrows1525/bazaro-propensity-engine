"""Build the canonical Bazaro database from raw dunnhumby CSVs.

Outputs (all gitignored — derived from licensed raw data):
  * data/processed/bazaro.db                 — single queryable SQLite database
  * data/processed/canonical/*.parquet       — one parquet per canonical table
  * reports/data_quality/cleaning_report.json + .md  — committed (no raw data)

Run:  python -I scripts/build_canonical_db.py
"""
from __future__ import annotations
import json, sqlite3, sys, time
from pathlib import Path

import numpy as np
import pandas as pd
import pyarrow as pa
import pyarrow.parquet as pq

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src"))
from bazaro.db import canonical as C  # noqa: E402

RAW = (ROOT / "data/raw/dunnhumby_complete_journey/dunnhumby_The-Complete-Journey/"
       "dunnhumby_The-Complete-Journey CSV")
OUT_PARQUET = ROOT / "data/processed/canonical"
DB_PATH = ROOT / "data/processed/bazaro.db"
REPORT_DIR = ROOT / "reports/data_quality"
PROMO_CHUNK = 2_000_000


def log(msg):
    print(f"[{time.strftime('%H:%M:%S')}] {msg}", flush=True)


def write_table(con, df, name):
    """Write a DataFrame to both SQLite and parquet.

    Default row-wise insert (no method='multi'): the multi-row INSERT batches
    chunksize*ncols bind parameters into one statement, which trips SQLite's
    SQLITE_MAX_VARIABLE_NUMBER limit on wider tables.
    """
    df.to_sql(name, con, if_exists="replace", index=False, chunksize=50_000)
    pq.write_table(pa.Table.from_pandas(df, preserve_index=False), OUT_PARQUET / f"{name}.parquet")
    log(f"  wrote {name}: {len(df):,} rows")


def main():
    OUT_PARQUET.mkdir(parents=True, exist_ok=True)
    REPORT_DIR.mkdir(parents=True, exist_ok=True)
    if DB_PATH.exists():
        DB_PATH.unlink()
    con = sqlite3.connect(DB_PATH)
    t0 = time.time()

    # ── load small/medium raw tables ──
    log("loading raw tables …")
    product = pd.read_csv(RAW / "product.csv")
    hh_demo = pd.read_csv(RAW / "hh_demographic.csv")
    campaign_desc = pd.read_csv(RAW / "campaign_desc.csv")
    campaign_table = pd.read_csv(RAW / "campaign_table.csv")
    coupon = pd.read_csv(RAW / "coupon.csv")
    coupon_redempt = pd.read_csv(RAW / "coupon_redempt.csv")
    log("loading transaction_data (2.6M rows) …")
    tx = pd.read_csv(RAW / "transaction_data.csv")

    # ── facts from transactions ──
    log("building fact_transaction_line …")
    fact_txn = C.build_fact_transaction_line(tx)

    # ── dimensions ──
    log("building dimensions …")
    dim_product = C.build_dim_product(product)
    dim_customer = C.build_dim_customer(fact_txn["customer_id"].values, hh_demo)
    dim_calendar = C.build_dim_calendar(tx[["DAY", "WEEK_NO"]])
    dim_campaign = C.build_dim_campaign(campaign_desc)
    dim_coupon = C.build_dim_coupon(coupon)

    # ── other facts ──
    fact_exposure = C.build_fact_campaign_exposure(campaign_table)
    bridge_cp = C.build_bridge_coupon_product(coupon)
    fact_redempt = C.build_fact_coupon_redemption(coupon_redempt)
    fact_membership = C.empty_fact_membership()

    # ── stream causal_data -> fact_promotion (SQLite + parquet) ──
    log(f"streaming causal_data -> fact_promotion (chunks of {PROMO_CHUNK:,}) …")
    promo_rows = 0
    promo_products: set[int] = set()
    promo_stores: set[int] = set()
    pq_writer = None
    reader = pd.read_csv(RAW / "causal_data.csv", chunksize=PROMO_CHUNK,
                         dtype={"display": "string", "mailer": "string"})
    for i, chunk in enumerate(reader):
        clean = C.clean_promotion_chunk(chunk)
        clean.to_sql("fact_promotion", con, if_exists="append", index=False)
        tbl = pa.Table.from_pandas(clean, preserve_index=False)
        if pq_writer is None:
            pq_writer = pq.ParquetWriter(OUT_PARQUET / "fact_promotion.parquet", tbl.schema)
        pq_writer.write_table(tbl)
        promo_rows += len(clean)
        promo_products.update(clean["product_id"].unique().tolist())
        promo_stores.update(clean["store_id"].unique().tolist())
        log(f"    chunk {i+1}: {promo_rows:,} rows cumulative")
    if pq_writer is not None:
        pq_writer.close()
    con.execute("CREATE INDEX IF NOT EXISTS ix_promo_prod ON fact_promotion(product_id)")
    con.execute("CREATE INDEX IF NOT EXISTS ix_promo_store ON fact_promotion(store_id)")

    # dim_store = union of transaction + promotion stores
    dim_store = C.build_dim_store(np.concatenate([
        fact_txn["store_id"].values, np.fromiter(promo_stores, dtype="int64")]))

    dims = {"dim_product": dim_product, "dim_customer": dim_customer,
            "dim_store": dim_store, "dim_calendar": dim_calendar,
            "dim_campaign": dim_campaign, "dim_coupon": dim_coupon}
    facts = {"fact_transaction_line": fact_txn, "fact_campaign_exposure": fact_exposure,
             "bridge_coupon_product": bridge_cp, "fact_coupon_redemption": fact_redempt,
             "fact_membership": fact_membership}

    # ── write dims + light facts ──
    log("writing canonical tables …")
    for name, df in dims.items():
        write_table(con, df, name)
    write_table(con, fact_txn, "fact_transaction_line")
    for name in ("fact_campaign_exposure", "bridge_coupon_product",
                 "fact_coupon_redemption", "fact_membership"):
        write_table(con, facts[name], name)

    # helpful indexes
    for stmt in (
        "CREATE INDEX IF NOT EXISTS ix_txn_cust ON fact_transaction_line(customer_id)",
        "CREATE INDEX IF NOT EXISTS ix_txn_prod ON fact_transaction_line(product_id)",
        "CREATE INDEX IF NOT EXISTS ix_txn_day ON fact_transaction_line(day)",
        "CREATE INDEX IF NOT EXISTS ix_exp_cust ON fact_campaign_exposure(customer_id)",
    ):
        con.execute(stmt)
    con.commit()

    # ── validation report ──
    log("validating …")
    promo_stats = {"rows": promo_rows,
                   "product_ids": np.fromiter(promo_products, dtype="int64"),
                   "store_ids": np.fromiter(promo_stores, dtype="int64")}
    report = C.validate_canonical(dims, facts, promo_stats)
    report["build_seconds"] = round(time.time() - t0, 1)
    report["source"] = "dunnhumby The Complete Journey (real data)"
    report["db_path"] = str(DB_PATH.relative_to(ROOT))
    report["parquet_dir"] = str(OUT_PARQUET.relative_to(ROOT))

    (REPORT_DIR / "cleaning_report.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
    _write_markdown(report)
    con.close()

    status = "ALL CHECKS PASSED" if report["passed"] else "SOME CHECKS FAILED"
    log(f"done in {report['build_seconds']}s — {status}")
    log(f"  DB: {DB_PATH}")
    log(f"  report: {REPORT_DIR/'cleaning_report.md'}")


def _write_markdown(rep: dict):
    lines = ["# Data Cleaning & Validation Report", "",
             "> Canonical database built from **real** dunnhumby data. "
             "Cleaning = standardisation + validation, not fabricated row edits.", "",
             f"- Source: {rep['source']}",
             f"- Build time: {rep['build_seconds']}s",
             f"- SQLite DB: `{rep['db_path']}`  ·  Parquet: `{rep['parquet_dir']}/`",
             f"- Checks: **{rep['summary']['checks_run']}** run, "
             f"**{rep['summary']['checks_failed']}** failed  →  "
             f"**{'ALL PASSED' if rep['passed'] else 'FAILURES PRESENT'}**", "",
             "## Table row counts", "", "| Table | Rows | PK | Dup PK |", "|---|--:|---|--:|"]
    for t, info in rep["tables"].items():
        lines.append(f"| `{t}` | {info['rows']:,} | {info.get('pk','—')} | {info.get('duplicate_pk','—')} |")
    lines += ["", "## Checks", "", "| Check | Result | Detail |", "|---|---|---|"]
    for c in rep["checks"]:
        lines.append(f"| {c['check']} | {'PASS' if c['passed'] else 'FAIL'} | {c['detail']} |")
    lines += ["", "## Observations (real data properties, not defects)", "",
              "| Observation | Count | % | Note |", "|---|--:|--:|---|"]
    for o in rep.get("observations", []):
        lines.append(f"| {o['observation']} | {o['count']:,} | {o['pct']} | {o['note']} |")
    lines += ["", "## Null coverage (selected)", ""]
    dc = rep["tables"]["dim_customer"]
    demo_nulls = {k: v for k, v in dc["null_counts"].items() if k != "customer_id"}
    worst = max(demo_nulls.values()) if demo_nulls else 0
    lines.append(f"- `dim_customer`: {dc['rows']:,} households; demographics populated for "
                 f"~{dc['rows']-worst:,} (rest null — expected, only a subset has demographics).")
    (REPORT_DIR / "cleaning_report.md").write_text("\n".join(lines), encoding="utf-8")


if __name__ == "__main__":
    main()

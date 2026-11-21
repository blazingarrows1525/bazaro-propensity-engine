"""Build client features for the X5 RetailHero uplift study (real data, separate from dunnhumby).

Inputs : data/raw/x5_retailhero/{uplift_train,clients,purchases}.csv.gz   (gitignored)
         Source: scikit-uplift's fetch_x5 files, https://sklift.s3.eu-west-2.amazonaws.com/
Output : data/processed/x5/x5_features.parquet                           (gitignored)
         reports/uplift/x5_feature_report.json                            (committed, statistics only)

purchases.csv.gz is ~4 GB uncompressed, so it is streamed in chunks. The file is grouped by
client; the last client of each chunk is carried into the next one, so every client is aggregated
from complete history. The grouping is checked on the fly and the build stops if it is violated.
All purchases precede the SMS campaign, so no feature can see the outcome.

Run:  python -I scripts/build_x5_features.py
"""
from __future__ import annotations

import json
import sys
import time
from pathlib import Path

import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src"))
from bazaro.uplift.features import LINE_COLS, TXN_COLS, aggregate_purchases, client_features  # noqa: E402

RAW = ROOT / "data/raw/x5_retailhero"
OUT = ROOT / "data/processed/x5"
REPORT = ROOT / "reports/uplift"
CHUNK = 2_000_000
USECOLS = sorted(set(TXN_COLS + LINE_COLS))


def log(msg):
    print(f"[{time.strftime('%H:%M:%S')}] {msg}", flush=True)


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    REPORT.mkdir(parents=True, exist_ok=True)
    train = pd.read_csv(RAW / "uplift_train.csv.gz")
    clients = pd.read_csv(RAW / "clients.csv.gz")
    wanted = set(train["client_id"])

    log("pass 1: last purchase date ...")
    last = max(c["transaction_datetime"].max()
               for c in pd.read_csv(RAW / "purchases.csv.gz", usecols=["transaction_datetime"], chunksize=CHUNK * 3))
    ref = pd.Timestamp(last).normalize() + pd.Timedelta(days=1)
    log(f"  last purchase {last}; reference date {ref.date()}")

    log("pass 2: aggregating purchases by client ...")
    parts, carry, prev_last, n_lines = [], None, None, 0
    for i, chunk in enumerate(pd.read_csv(RAW / "purchases.csv.gz", usecols=USECOLS, chunksize=CHUNK)):
        n_lines += len(chunk)
        df = chunk if carry is None else pd.concat([carry, chunk], ignore_index=True)
        last_client = df["client_id"].iloc[-1]
        carry = df[df["client_id"] == last_client]
        work = df[df["client_id"] != last_client]
        if len(work):
            starts = work["client_id"].ne(work["client_id"].shift()).sum()
            if starts != work["client_id"].nunique() or (prev_last is not None and work["client_id"].iloc[0] in seen_last):
                raise SystemExit("purchases.csv.gz is not grouped by client; chunked aggregation would be wrong")
            seen_last = {work["client_id"].iloc[-1]}
            prev_last = work["client_id"].iloc[-1]
            work = work[work["client_id"].isin(wanted)]
            if len(work):
                parts.append(aggregate_purchases([work], ref=ref))
        if i % 5 == 0:
            log(f"  {n_lines:,} lines")
    if carry is not None and len(carry):
        parts.append(aggregate_purchases([carry[carry["client_id"].isin(wanted)]], ref=ref)
                     if carry["client_id"].iloc[0] in wanted else pd.DataFrame())
    feats = pd.concat([p for p in parts if len(p)], ignore_index=True)
    if feats["client_id"].duplicated().any():
        raise SystemExit("a client was aggregated twice")

    cf = client_features(clients[clients["client_id"].isin(wanted)], ref=ref)
    out = train.merge(cf, on="client_id", how="left").merge(feats, on="client_id", how="left")
    out.to_parquet(OUT / "x5_features.parquet", index=False)

    rep = {"source": "X5 RetailHero (real, randomised SMS campaign) via scikit-uplift fetch_x5 files",
           "purchase_lines_read": n_lines, "reference_date": str(ref.date()), "last_purchase": str(last),
           "clients": int(len(out)), "clients_with_purchases": int(out["n_txn"].notna().sum()),
           "treatment_share": round(float(out["treatment_flg"].mean()), 4),
           "target_rate": {"treated": round(float(out.loc[out.treatment_flg == 1, "target"].mean()), 4),
                           "control": round(float(out.loc[out.treatment_flg == 0, "target"].mean()), 4)},
           "features": [c for c in out.columns if c not in ("client_id", "treatment_flg", "target")]}
    (REPORT / "x5_feature_report.json").write_text(json.dumps(rep, indent=2), encoding="utf-8")
    log(f"done: {len(out):,} clients, {rep['clients_with_purchases']:,} with purchases, {len(rep['features'])} features")


if __name__ == "__main__":
    main()

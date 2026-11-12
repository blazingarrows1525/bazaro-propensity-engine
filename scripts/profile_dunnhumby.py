"""Profile the dunnhumby Complete Journey raw CSVs (memory-safe for large files).

Large tables (transaction_data ~141MB, causal_data ~695MB) are streamed in chunks for
row counts + null tallies; schema/sample from the header. Small tables read fully.
Verifies the Target-A-critical fields on the REAL file: product.BRAND (Private/National)
and the DEPARTMENT>COMMODITY_DESC>SUB_COMMODITY_DESC hierarchy.

Usage:
    python -I scripts/profile_dunnhumby.py <csv_dir> <out_dir>
"""
import sys, os, glob, json, hashlib, datetime as dt
import pandas as pd

BIG = 60 * 1024 * 1024  # 60 MB -> stream


def sha256(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for c in iter(lambda: f.read(1 << 20), b""):
            h.update(c)
    return h.hexdigest()


def profile_small(path):
    df = pd.read_csv(path, low_memory=False)
    cols = {}
    for c in df.columns:
        s = df[c]
        info = {"dtype": str(s.dtype), "null_pct": round(float(s.isna().mean() * 100), 3),
                "unique": int(s.nunique(dropna=True))}
        if s.nunique(dropna=True) <= 20:
            info["values"] = {str(k): int(v) for k, v in s.value_counts(dropna=False).head(20).items()}
        elif pd.api.types.is_numeric_dtype(s):
            info["min"], info["max"] = float(s.min()), float(s.max())
        cols[c] = info
    return {"rows": int(len(df)), "cols": list(df.columns), "columns": cols}, df


def profile_big(path, track_minmax=()):
    rows = 0
    header = None
    nulls = None
    mm = {k: [None, None] for k in track_minmax}
    for chunk in pd.read_csv(path, chunksize=250_000, low_memory=False):
        if header is None:
            header = list(chunk.columns)
            nulls = {c: 0 for c in header}
        rows += len(chunk)
        for c in header:
            nulls[c] += int(chunk[c].isna().sum())
        for k in track_minmax:
            if k in chunk.columns:
                lo, hi = chunk[k].min(), chunk[k].max()
                mm[k][0] = lo if mm[k][0] is None else min(mm[k][0], lo)
                mm[k][1] = hi if mm[k][1] is None else max(mm[k][1], hi)
    cols = {c: {"null_pct": round(nulls[c] / rows * 100, 3)} for c in header}
    for k, (lo, hi) in mm.items():
        if k in cols:
            cols[k]["min"], cols[k]["max"] = (float(lo), float(hi))
    return {"rows": rows, "cols": header, "columns": cols}


def main():
    csv_dir, out_dir = sys.argv[1], sys.argv[2]
    os.makedirs(out_dir, exist_ok=True)
    report = {"profiled_at": dt.datetime.now().isoformat(timespec="seconds"), "dir": csv_dir, "tables": {}}
    for path in sorted(glob.glob(os.path.join(csv_dir, "*.csv"))):
        name = os.path.basename(path)
        size = os.path.getsize(path)
        print(f"profiling {name} ({size/1e6:.1f} MB) ...")
        entry = {"size_mb": round(size / 1e6, 1), "sha256": sha256(path)}
        if size > BIG:
            track = ("day", "week_no") if "transaction" in name else ("week_no",)
            entry |= profile_big(path, track_minmax=track)
        else:
            rep, df = profile_small(path)
            entry |= rep
            if name == "product.csv":
                report["TARGET_A_PREMIUM_GATE"] = {
                    "BRAND_values": {str(k): int(v) for k, v in df["BRAND"].value_counts(dropna=False).items()} if "BRAND" in df.columns else "BRAND col missing",
                    "DEPARTMENT_n": int(df["DEPARTMENT"].nunique()) if "DEPARTMENT" in df.columns else None,
                    "COMMODITY_DESC_n": int(df["COMMODITY_DESC"].nunique()) if "COMMODITY_DESC" in df.columns else None,
                    "SUB_COMMODITY_DESC_n": int(df["SUB_COMMODITY_DESC"].nunique()) if "SUB_COMMODITY_DESC" in df.columns else None,
                }
        report["tables"][name] = entry
        print(f"   rows={entry.get('rows')} cols={entry.get('cols')}")

    with open(os.path.join(out_dir, "dunnhumby_profile.json"), "w", encoding="utf-8") as f:
        json.dump(report, f, indent=2)
    g = report.get("TARGET_A_PREMIUM_GATE")
    if g:
        print("\n== Target A premium gate (REAL file) ==")
        print("BRAND:", g["BRAND_values"])
        print(f"DEPARTMENT={g['DEPARTMENT_n']}  COMMODITY={g['COMMODITY_DESC_n']}  SUB_COMMODITY={g['SUB_COMMODITY_DESC_n']}")
    print("\nwrote", os.path.join(out_dir, "dunnhumby_profile.json"))


if __name__ == "__main__":
    main()

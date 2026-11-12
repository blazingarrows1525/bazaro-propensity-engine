"""Profile the dunnhumby Complete Journey raw CSVs once downloaded.

Auto-detects CSV/zip in the raw folder; profiles each table; and specifically verifies
the Target-A-critical fields on the REAL file: product brand (Private/National) and the
commodity hierarchy. Run isolated, passing the raw dir as an argument:

    python -I scripts/profile_dunnhumby.py data/raw/dunnhumby_complete_journey reports/profiling
"""
import sys, os, glob, json, hashlib, zipfile, datetime as dt
import pandas as pd


def sha256(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for c in iter(lambda: f.read(1 << 20), b""):
            h.update(c)
    return h.hexdigest()


def profile_csv(path, nrows_full=None):
    # read a sample for wide profiling; counts via a cheap full pass where feasible
    df = pd.read_csv(path, low_memory=False)
    rep = {"file": os.path.basename(path), "rows": int(len(df)), "cols": list(df.columns),
           "sha256": sha256(path)}
    cols = {}
    for c in df.columns:
        s = df[c]
        info = {"dtype": str(s.dtype), "nulls": int(s.isna().sum()),
                "null_pct": round(float(s.isna().mean() * 100), 3),
                "unique": int(s.nunique(dropna=True))}
        if s.nunique(dropna=True) <= 15:
            info["value_counts"] = {str(k): int(v) for k, v in s.value_counts(dropna=False).head(15).items()}
        cols[c] = info
    rep["columns"] = cols
    return rep, df


def main():
    raw_dir, out_dir = sys.argv[1], sys.argv[2]
    os.makedirs(out_dir, exist_ok=True)
    # extract any zip first
    for z in glob.glob(os.path.join(raw_dir, "*.zip")):
        print("extracting", z)
        with zipfile.ZipFile(z) as zf:
            zf.extractall(raw_dir)
    csvs = sorted(glob.glob(os.path.join(raw_dir, "**", "*.csv"), recursive=True))
    if not csvs:
        print("No CSVs found in", raw_dir, "- download the dataset there first.")
        return
    report = {"profiled_at": dt.datetime.now().isoformat(timespec="seconds"), "raw_dir": raw_dir, "tables": {}}
    product_df = None
    for path in csvs:
        try:
            rep, df = profile_csv(path)
        except Exception as e:  # noqa
            report["tables"][os.path.basename(path)] = {"error": str(e)}
            continue
        report["tables"][os.path.basename(path)] = rep
        name = os.path.basename(path).lower()
        if "product" in name and {"BRAND"} & set(df.columns) or "brand" in [c.lower() for c in df.columns]:
            product_df = df
        print(f"[{rep['file']}] rows={rep['rows']} cols={rep['cols']}")

    # Target-A premium gate verification on the REAL product file
    if product_df is not None:
        brand_col = next((c for c in product_df.columns if c.lower() == "brand"), None)
        hier = [c for c in product_df.columns if c.upper() in
                ("DEPARTMENT", "COMMODITY_DESC", "SUB_COMMODITY_DESC", "PRODUCT_CATEGORY", "PRODUCT_TYPE")]
        gate = {"brand_column": brand_col,
                "brand_values": {str(k): int(v) for k, v in product_df[brand_col].value_counts(dropna=False).items()} if brand_col else None,
                "category_hierarchy_columns": hier}
        report["TARGET_A_PREMIUM_GATE"] = gate
        print("\n== Target A premium gate ==")
        print("brand column:", brand_col, "values:", gate["brand_values"])
        print("category hierarchy:", hier)

    out = os.path.join(out_dir, "dunnhumby_profile.json")
    with open(out, "w", encoding="utf-8") as f:
        json.dump(report, f, indent=2)
    print("\nwrote", out)


if __name__ == "__main__":
    main()

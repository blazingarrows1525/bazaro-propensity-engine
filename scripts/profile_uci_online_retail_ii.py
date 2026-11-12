"""Profile the raw UCI Online Retail II workbook (both sheets).

Run isolated (`python -I`) with the data path passed as an argument so interpreter
imports never load code from the untrusted data directory.

Usage:
    python -I scripts/profile_uci_online_retail_ii.py <path_to_xlsx> <out_json>
"""
import sys, json, hashlib, datetime as dt
import pandas as pd


def sha256(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def profile_frame(df):
    out = {"rows": int(len(df)), "cols": list(df.columns), "dtypes": {c: str(t) for c, t in df.dtypes.items()}}
    col = {}
    for c in df.columns:
        s = df[c]
        info = {
            "nulls": int(s.isna().sum()),
            "null_pct": round(float(s.isna().mean() * 100), 3),
            "unique": int(s.nunique(dropna=True)),
        }
        if pd.api.types.is_numeric_dtype(s):
            info |= {"min": float(s.min()), "max": float(s.max()),
                     "mean": round(float(s.mean()), 4), "neg_count": int((s < 0).sum())}
        col[c] = info
    out["columns"] = col
    return out


def main():
    path, out_json = sys.argv[1], sys.argv[2]
    report = {"file": path, "sha256": sha256(path), "profiled_at": dt.datetime.now().isoformat(timespec="seconds")}
    xls = pd.ExcelFile(path, engine="openpyxl")
    report["sheets_found"] = xls.sheet_names
    report["per_sheet"] = {}
    total = 0
    for sh in xls.sheet_names:
        df = xls.parse(sh)
        total += len(df)
        p = profile_frame(df)
        # Invoice/date specifics
        if "InvoiceDate" in df.columns:
            d = pd.to_datetime(df["InvoiceDate"], errors="coerce")
            p["invoice_date_min"] = str(d.min())
            p["invoice_date_max"] = str(d.max())
            p["invoice_date_unparseable"] = int(d.isna().sum() - df["InvoiceDate"].isna().sum())
        if "Invoice" in df.columns:
            inv = df["Invoice"].astype(str)
            p["cancellation_invoices_c_prefix"] = int(inv.str.startswith("C").sum())
        if "Quantity" in df.columns:
            p["quantity_le_zero"] = int((df["Quantity"] <= 0).sum())
        if "Price" in df.columns:
            p["price_le_zero"] = int((df["Price"] <= 0).sum())
        report["per_sheet"][sh] = p
    report["total_rows_all_sheets"] = total
    with open(out_json, "w", encoding="utf-8") as f:
        json.dump(report, f, indent=2)
    # console summary (ascii-safe)
    print("sha256:", report["sha256"])
    print("sheets:", report["sheets_found"])
    print("total rows:", total)
    for sh, p in report["per_sheet"].items():
        print(f"[{sh}] rows={p['rows']} cols={p['cols']}")
        print(f"    date range: {p.get('invoice_date_min')} -> {p.get('invoice_date_max')}")
        cust = [c for c in p["columns"] if c.lower().startswith("customer")]
        if cust:
            c = cust[0]
            print(f"    {c} null_pct={p['columns'][c]['null_pct']} unique={p['columns'][c]['unique']}")
        print(f"    cancellations(C)={p.get('cancellation_invoices_c_prefix')} qty<=0={p.get('quantity_le_zero')} price<=0={p.get('price_le_zero')}")


if __name__ == "__main__":
    main()

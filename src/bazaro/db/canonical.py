"""Raw dunnhumby -> canonical tables (pure transforms) + validation.

Design goals:
  * Every canonical column maps to a VERIFIED source field (no invented data).
  * Cleaning here = renaming to snake_case keys, type coercion, de-duplication of
    dimension PKs, documented derived columns, and explicit validation — NOT
    silent row edits. The source is already clean (EDA: 0 negatives, 100% RI),
    so cleaning standardises and *proves* quality rather than fabricating fixes.
  * Demographic fields are intentionally anonymised by dunnhumby to
    classification_1..5 (see User Guide) — we preserve them as ordered
    categoricals and never map them to age/income/etc.

Pure transforms take DataFrames and return DataFrames so they are unit-testable
on tiny fixtures. IO (reading raw, streaming causal_data, writing SQLite/parquet)
lives in scripts/build_canonical_db.py.
"""
from __future__ import annotations
import numpy as np
import pandas as pd

# ───────────────────────── dimensions ──────────────────────────

def build_dim_product(product: pd.DataFrame) -> pd.DataFrame:
    """1 row / product. Adds auditable is_premium = (BRAND == 'Private')."""
    df = product.rename(columns={
        "PRODUCT_ID": "product_id",
        "MANUFACTURER": "manufacturer_id",
        "DEPARTMENT": "department",
        "BRAND": "brand",
        "COMMODITY_DESC": "commodity_desc",
        "SUB_COMMODITY_DESC": "sub_commodity_desc",
        "CURR_SIZE_OF_PRODUCT": "curr_size",
    })
    for c in ("department", "commodity_desc", "sub_commodity_desc", "curr_size"):
        df[c] = df[c].astype("string").str.strip()
    df["brand"] = df["brand"].astype("string").str.strip()
    df["is_premium"] = (df["brand"] == "Private").astype("int8")
    df["product_id"] = df["product_id"].astype("int64")
    df["manufacturer_id"] = pd.to_numeric(df["manufacturer_id"], errors="coerce").astype("Int64")
    return df.drop_duplicates("product_id").reset_index(drop=True)


def build_dim_customer(household_keys: np.ndarray, hh_demographic: pd.DataFrame) -> pd.DataFrame:
    """1 row / household (universe = all keys seen in transactions), left-joined
    to the anonymised demographic segmentation (only ~801 populated)."""
    base = pd.DataFrame({"customer_id": np.sort(np.unique(household_keys)).astype("int64")})
    demo = hh_demographic.rename(columns={"household_key": "customer_id"}).copy()
    # Keep source column names verbatim; they are intentionally anonymised.
    demo["customer_id"] = demo["customer_id"].astype("int64")
    for c in demo.columns:
        if c != "customer_id":
            demo[c] = demo[c].astype("string").str.strip()
    demo = demo.drop_duplicates("customer_id")
    out = base.merge(demo, on="customer_id", how="left")
    out["has_demographics"] = out.drop(columns="customer_id").notna().any(axis=1).astype("int8")
    return out.reset_index(drop=True)


def build_dim_store(store_ids: np.ndarray) -> pd.DataFrame:
    """1 row / store (union of transaction + promotion store ids)."""
    s = np.sort(np.unique(store_ids[~pd.isna(store_ids)])).astype("int64")
    return pd.DataFrame({"store_id": s})


def build_dim_calendar(day_week_pairs: pd.DataFrame) -> pd.DataFrame:
    """1 row / relative day 1..711. rel_weekday is (day-1)%7 — the *absolute*
    weekday is unknown (no calendar dates in the source)."""
    cal = (day_week_pairs.rename(columns={"DAY": "day", "WEEK_NO": "week_no"})
           .dropna(subset=["day"])
           .drop_duplicates("day")
           .sort_values("day").reset_index(drop=True))
    cal["day"] = cal["day"].astype("int64")
    cal["week_no"] = cal["week_no"].astype("Int64")
    cal["rel_weekday"] = ((cal["day"] - 1) % 7).astype("int8")
    return cal


def build_dim_campaign(campaign_desc: pd.DataFrame) -> pd.DataFrame:
    """1 row / campaign, carrying the exposure window [start_day, end_day]."""
    df = campaign_desc.rename(columns={
        "CAMPAIGN": "campaign_id",
        "DESCRIPTION": "campaign_type",
        "START_DAY": "start_day",
        "END_DAY": "end_day",
    })
    df["campaign_id"] = df["campaign_id"].astype("int64")
    df["campaign_type"] = df["campaign_type"].astype("string").str.strip()
    df["start_day"] = df["start_day"].astype("int64")
    df["end_day"] = df["end_day"].astype("int64")
    df["window_len"] = (df["end_day"] - df["start_day"]).astype("int64")
    return df.drop_duplicates("campaign_id").sort_values("campaign_id").reset_index(drop=True)


def build_dim_coupon(coupon: pd.DataFrame) -> pd.DataFrame:
    """1 row / coupon_upc, with the number of campaigns it belongs to.

    A coupon UPC can belong to several campaigns (171 of 1,135 do, up to 6), so no single
    campaign_id is stored here. The coupon x product x campaign mapping lives in
    bridge_coupon_product (B-03).
    """
    df = coupon.rename(columns={"COUPON_UPC": "coupon_upc", "CAMPAIGN": "campaign_id"})
    out = df.groupby("coupon_upc")["campaign_id"].nunique().rename("n_campaigns").reset_index()
    out["coupon_upc"] = out["coupon_upc"].astype("int64")
    out["n_campaigns"] = out["n_campaigns"].astype("int64")
    return out


# ─────────────────────────── facts ─────────────────────────────

def build_fact_transaction_line(tx: pd.DataFrame) -> pd.DataFrame:
    """Grain: basket_id x product line. Adds derived loyalty_price.

    Discount columns (retail_disc, coupon_disc, coupon_match_disc) are stored
    NEGATIVE in the source (they reduce price) — preserved verbatim. sales_value
    is retailer revenue net of loyalty + coupon-match discounts (User Guide).
    """
    df = tx.rename(columns={
        "household_key": "customer_id",
        "BASKET_ID": "basket_id",
        "DAY": "day",
        "PRODUCT_ID": "product_id",
        "QUANTITY": "quantity",
        "SALES_VALUE": "sales_value",
        "STORE_ID": "store_id",
        "RETAIL_DISC": "retail_disc",
        "TRANS_TIME": "trans_time",
        "WEEK_NO": "week_no",
        "COUPON_DISC": "coupon_disc",
        "COUPON_MATCH_DISC": "coupon_match_disc",
    })
    ints = ["customer_id", "basket_id", "day", "product_id", "quantity",
            "store_id", "trans_time", "week_no"]
    for c in ints:
        df[c] = pd.to_numeric(df[c], errors="coerce").astype("int64")
    for c in ["sales_value", "retail_disc", "coupon_disc", "coupon_match_disc"]:
        df[c] = pd.to_numeric(df[c], errors="coerce").astype("float64")
    # derived: per-unit price the shopper effectively paid under loyalty pricing
    q = df["quantity"].where(df["quantity"] > 0)
    df["loyalty_price"] = ((df["sales_value"] - (df["retail_disc"] + df["coupon_match_disc"])) / q)
    df.insert(0, "txn_line_id", np.arange(len(df), dtype="int64"))
    return df


def build_fact_campaign_exposure(campaign_table: pd.DataFrame) -> pd.DataFrame:
    """Grain: household x campaign — the Target A anchor."""
    df = campaign_table.rename(columns={
        "household_key": "customer_id",
        "CAMPAIGN": "campaign_id",
        "DESCRIPTION": "campaign_type",
    })
    df["customer_id"] = df["customer_id"].astype("int64")
    df["campaign_id"] = df["campaign_id"].astype("int64")
    df["campaign_type"] = df["campaign_type"].astype("string").str.strip()
    return df.drop_duplicates(["customer_id", "campaign_id"]).reset_index(drop=True)


def build_bridge_coupon_product(coupon: pd.DataFrame) -> pd.DataFrame:
    """Grain: coupon x product x campaign (which products each coupon covers, in each campaign).

    The same coupon UPC can appear in several campaigns, so the campaign is part of the key.
    Deduplicating on (coupon, product) alone used to keep only the first campaign and dropped
    7,238 real coupon-campaign links (B-03). Only exact duplicate rows are removed now.
    """
    df = coupon.rename(columns={
        "COUPON_UPC": "coupon_upc", "PRODUCT_ID": "product_id", "CAMPAIGN": "campaign_id"})
    for c in ("coupon_upc", "product_id", "campaign_id"):
        df[c] = df[c].astype("int64")
    return df[["coupon_upc", "product_id", "campaign_id"]].drop_duplicates().reset_index(drop=True)


def build_fact_coupon_redemption(coupon_redempt: pd.DataFrame) -> pd.DataFrame:
    """Grain: household x coupon x day."""
    df = coupon_redempt.rename(columns={
        "household_key": "customer_id", "DAY": "day",
        "COUPON_UPC": "coupon_upc", "CAMPAIGN": "campaign_id"})
    for c in ("customer_id", "day", "coupon_upc", "campaign_id"):
        df[c] = df[c].astype("int64")
    return df.reset_index(drop=True)


def clean_promotion_chunk(chunk: pd.DataFrame) -> pd.DataFrame:
    """Grain: product x store x week. Streamed in chunks (36.8M rows).
    display/mailer are categorical placement codes — kept verbatim as strings."""
    df = chunk.rename(columns={
        "PRODUCT_ID": "product_id", "STORE_ID": "store_id", "WEEK_NO": "week_no"})
    for c in ("product_id", "store_id", "week_no"):
        df[c] = pd.to_numeric(df[c], errors="coerce").astype("int64")
    df["display"] = df["display"].astype("string").str.strip()
    df["mailer"] = df["mailer"].astype("string").str.strip()
    return df


def empty_fact_membership() -> pd.DataFrame:
    """EMPTY: dunnhumby has no membership data. The canonical layer holds real data only;
    the SYNTHETIC Target B membership layer lives in data/synthetic/ (D-14)."""
    return pd.DataFrame({
        "customer_id": pd.Series([], dtype="int64"),
        "observation_day": pd.Series([], dtype="int64"),
        "eligibility": pd.Series([], dtype="string"),
        "signed_up_within_90d": pd.Series([], dtype="Int8"),
        "status": pd.Series([], dtype="string"),
    })


# ───────────────────────── validation ──────────────────────────

def validate_canonical(dims: dict, facts: dict, promo_stats: dict) -> dict:
    """Return a structured data-quality report (counts, nulls, referential
    integrity, range checks, duplicate-PK checks) plus informational
    observations (genuine data properties that are not defects)."""
    rep: dict = {"tables": {}, "checks": [], "observations": [], "passed": True}

    def record(table, df, pk=None):
        info = {"rows": int(len(df)), "columns": list(df.columns)}
        if pk is not None:
            dups = int(len(df) - df[pk].nunique()) if len(df) else 0
            info["pk"] = pk
            info["duplicate_pk"] = dups
            _check(rep, f"{table}.{pk} unique", dups == 0, f"{dups} duplicate keys")
        nulls = {c: int(df[c].isna().sum()) for c in df.columns}
        info["null_counts"] = nulls
        rep["tables"][table] = info

    dimp, dimc = dims["dim_product"], dims["dim_customer"]
    record("dim_product", dimp, "product_id")
    record("dim_customer", dimc, "customer_id")
    record("dim_store", dims["dim_store"], "store_id")
    record("dim_calendar", dims["dim_calendar"], "day")
    record("dim_campaign", dims["dim_campaign"], "campaign_id")
    record("dim_coupon", dims["dim_coupon"], "coupon_upc")

    ftl = facts["fact_transaction_line"]
    record("fact_transaction_line", ftl, "txn_line_id")
    record("fact_campaign_exposure", facts["fact_campaign_exposure"])
    record("bridge_coupon_product", facts["bridge_coupon_product"])
    bkey = ["coupon_upc", "product_id", "campaign_id"]
    bdups = int(facts["bridge_coupon_product"].duplicated(bkey).sum())
    rep["tables"]["bridge_coupon_product"].update({"pk": bkey, "duplicate_pk": bdups})
    _check(rep, "bridge_coupon_product.(coupon_upc, product_id, campaign_id) unique", bdups == 0,
           f"{bdups} duplicate keys")
    record("fact_coupon_redemption", facts["fact_coupon_redemption"])
    record("fact_membership", facts["fact_membership"])
    rep["tables"]["fact_promotion"] = {"rows": promo_stats["rows"],
                                       "columns": ["product_id", "store_id", "week_no", "display", "mailer"],
                                       "note": "streamed in chunks"}

    # ---- referential integrity (fact -> dim) ----
    prod_ids = set(dimp["product_id"].tolist())
    cust_ids = set(dimc["customer_id"].tolist())
    store_ids = set(dims["dim_store"]["store_id"].tolist())
    camp_ids = set(dims["dim_campaign"]["campaign_id"].tolist())
    coup_ids = set(dims["dim_coupon"]["coupon_upc"].tolist())

    _ri(rep, "transaction_line.product_id -> dim_product", ftl["product_id"], prod_ids)
    _ri(rep, "transaction_line.customer_id -> dim_customer", ftl["customer_id"], cust_ids)
    _ri(rep, "transaction_line.store_id -> dim_store", ftl["store_id"], store_ids)
    _ri(rep, "campaign_exposure.customer_id -> dim_customer", facts["fact_campaign_exposure"]["customer_id"], cust_ids)
    _ri(rep, "campaign_exposure.campaign_id -> dim_campaign", facts["fact_campaign_exposure"]["campaign_id"], camp_ids)
    _ri(rep, "bridge.product_id -> dim_product", facts["bridge_coupon_product"]["product_id"], prod_ids)
    _ri(rep, "bridge.campaign_id -> dim_campaign", facts["bridge_coupon_product"]["campaign_id"], camp_ids)
    _ri(rep, "bridge.coupon_upc -> dim_coupon", facts["bridge_coupon_product"]["coupon_upc"], coup_ids)
    _ri(rep, "redemption.coupon_upc -> dim_coupon", facts["fact_coupon_redemption"]["coupon_upc"], coup_ids)
    _ri(rep, "promotion.product_id -> dim_product", promo_stats["product_ids"], prod_ids)
    _ri(rep, "promotion.store_id -> dim_store", promo_stats["store_ids"], store_ids)

    # ---- value-range checks ----
    _check(rep, "transaction.quantity >= 0", int((ftl["quantity"] < 0).sum()) == 0,
           f"{int((ftl['quantity'] < 0).sum())} negative quantities")
    _check(rep, "transaction.sales_value >= 0", int((ftl["sales_value"] < 0).sum()) == 0,
           f"{int((ftl['sales_value'] < 0).sum())} negative sales values")
    _check(rep, "transaction.day in 1..711",
           bool(ftl["day"].between(1, 711).all()), "day out of 1..711")
    _check(rep, "transaction.week_no in 1..102",
           bool(ftl["week_no"].between(1, 102).all()), "week out of 1..102")

    # ---- informational observations (real data properties, not defects) ----
    pos_disc = int((ftl["retail_disc"] > 0).sum())
    rep["observations"].append({
        "observation": "positive retail_disc rows",
        "count": pos_disc,
        "pct": round(100 * pos_disc / max(len(ftl), 1), 4),
        "note": "loyalty-discount reversals/adjustments; discounts are normally <= 0. "
                "Tiny fraction — kept verbatim, not altered."})
    zero_q = int((ftl["quantity"] == 0).sum())
    rep["observations"].append({
        "observation": "zero-quantity rows (loyalty_price null)",
        "count": zero_q,
        "pct": round(100 * zero_q / max(len(ftl), 1), 4),
        "note": "per-unit loyalty_price is undefined when quantity=0; left null by design."})

    rep["summary"] = {
        "total_canonical_tables": len(rep["tables"]),
        "checks_run": len(rep["checks"]),
        "checks_failed": sum(1 for c in rep["checks"] if not c["passed"]),
        "all_passed": rep["passed"],
    }
    return rep


def _check(rep, name, passed, detail=""):
    rep["checks"].append({"check": name, "passed": bool(passed), "detail": "" if passed else detail})
    if not passed:
        rep["passed"] = False


def _ri(rep, name, series, allowed_set):
    s = pd.Series(series)
    missing = int((~s.isin(allowed_set)).sum())
    _check(rep, name, missing == 0, f"{missing} values not in dimension")

"""Client features for the X5 RetailHero uplift study (real data, all from before the SMS campaign).

X5 purchases are product lines; transaction-level fields (purchase_sum, points, store) repeat on
every line of a transaction. aggregate_purchases therefore builds transaction rows once (even when
a transaction is split across file chunks) and sums line-level fields separately.
"""
from __future__ import annotations

from typing import Iterable

import numpy as np
import pandas as pd

TXN_COLS = ["client_id", "transaction_id", "transaction_datetime", "purchase_sum", "regular_points_received",
            "express_points_received", "regular_points_spent", "express_points_spent", "store_id"]
LINE_COLS = ["client_id", "product_quantity", "trn_sum_from_iss"]
DAY = pd.Timedelta(days=1)


def aggregate_purchases(chunks: Iterable[pd.DataFrame], ref: pd.Timestamp | None = None) -> pd.DataFrame:
    """One row per client. `ref` defaults to the day after the last purchase in the data."""
    txn_parts, line_parts = [], []
    for c in chunks:
        txn_parts.append(c[TXN_COLS].drop_duplicates("transaction_id"))
        g = c[LINE_COLS].groupby("client_id")
        line_parts.append(pd.DataFrame({"n_lines": g.size(), "total_quantity": g["product_quantity"].sum(),
                                        "line_spend": g["trn_sum_from_iss"].sum()}))
    txn = pd.concat(txn_parts, ignore_index=True).drop_duplicates("transaction_id")
    txn["transaction_datetime"] = pd.to_datetime(txn["transaction_datetime"])
    lines = pd.concat(line_parts).groupby(level=0).sum()
    if ref is None:
        ref = txn["transaction_datetime"].max().normalize() + DAY

    txn["points_spent"] = (txn["regular_points_spent"] < 0) | (txn["express_points_spent"] < 0)
    txn["recent"] = txn["transaction_datetime"] >= ref - 30 * DAY
    g = txn.groupby("client_id")
    f = pd.DataFrame({
        "n_txn": g.size(),
        "total_spend": g["purchase_sum"].sum(),
        "mean_spend": g["purchase_sum"].mean(),
        "max_spend": g["purchase_sum"].max(),
        "recency_days": (ref - g["transaction_datetime"].max()) / DAY,
        "tenure_days": (ref - g["transaction_datetime"].min()) / DAY,
        "n_stores": g["store_id"].nunique(),
        "regular_points_received": g["regular_points_received"].sum(),
        "express_points_received": g["express_points_received"].sum(),
        "regular_points_spent": -g["regular_points_spent"].sum(),
        "express_points_spent": -g["express_points_spent"].sum(),
        "share_txn_points_spent": g["points_spent"].mean(),
        "n_txn_last_30": g["recent"].sum(),
        "spend_last_30": txn["purchase_sum"].where(txn["recent"], 0).groupby(txn["client_id"]).sum(),
    })
    f = f.join(lines, how="left")
    f["lines_per_txn"] = f["n_lines"] / f["n_txn"]
    return f.sort_index().rename_axis("client_id").reset_index()


def client_features(clients: pd.DataFrame, ref: pd.Timestamp) -> pd.DataFrame:
    """Loyalty-card and demographic features. Impossible ages (outside 14 to 100) become unknown."""
    issue = pd.to_datetime(clients["first_issue_date"], errors="coerce")
    redeem = pd.to_datetime(clients["first_redeem_date"], errors="coerce")
    age = pd.to_numeric(clients["age"], errors="coerce")
    return pd.DataFrame({
        "client_id": clients["client_id"],
        "age": age.where(age.between(14, 100)),
        "gender": clients["gender"].astype("category"),
        "days_since_first_issue": (ref - issue).dt.days.astype(float),
        "has_redeemed": redeem.notna().astype("int8"),
        "issue_to_redeem_days": (redeem - issue).dt.days.astype(float),
        "days_since_first_redeem": (ref - redeem).dt.days.astype(float),
    })

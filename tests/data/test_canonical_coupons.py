"""Coupon tables in the canonical layer: a coupon UPC can belong to several campaigns (B-03).

Fixture tables only; they pin down the deduplication rule.
"""
import os
import sys

import pandas as pd

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "..", "src"))
from bazaro.db.canonical import build_bridge_coupon_product, build_dim_coupon  # noqa: E402

RAW = pd.DataFrame({
    "COUPON_UPC": [1, 1, 1, 1, 2],
    "PRODUCT_ID": [10, 10, 11, 10, 20],
    "CAMPAIGN":   [8, 13, 8, 8, 8],      # coupon 1 / product 10 is in campaigns 8 and 13; row 4 repeats row 1
})


def test_bridge_keeps_every_campaign_a_coupon_belongs_to():
    b = build_bridge_coupon_product(RAW)
    got = set(map(tuple, b[["coupon_upc", "product_id", "campaign_id"]].to_numpy().tolist()))
    assert got == {(1, 10, 8), (1, 10, 13), (1, 11, 8), (2, 20, 8)}


def test_bridge_drops_exact_duplicate_rows_only():
    b = build_bridge_coupon_product(RAW)
    assert len(b) == 4
    assert not b.duplicated(["coupon_upc", "product_id", "campaign_id"]).any()


def test_dim_coupon_is_one_row_per_coupon_with_campaign_count():
    d = build_dim_coupon(RAW).set_index("coupon_upc")
    assert d.index.is_unique
    assert d.loc[1, "n_campaigns"] == 2
    assert d.loc[2, "n_campaigns"] == 1
    assert "campaign_id" not in d.columns     # a single campaign per coupon would be wrong

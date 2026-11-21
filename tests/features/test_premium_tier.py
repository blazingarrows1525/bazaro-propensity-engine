import os
import sys

import pandas as pd

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "..", "src"))
from bazaro.features.premium_tier import price_tier_flags  # noqa: E402


def _tx(rows):
    return pd.DataFrame(rows, columns=["product_id", "day", "quantity", "sales_value", "retail_disc", "coupon_match_disc"])


def _products():
    # sub-commodity S has six products priced 1..6; T has only two products
    return pd.DataFrame({"product_id": [1, 2, 3, 4, 5, 6, 7, 8],
                         "sub_commodity_desc": ["S"] * 6 + ["T", "T"],
                         "brand": ["Private", "National"] * 4})


def test_top_third_of_sub_commodity_is_premium():
    tx = _tx([(p, 10, 1, float(p), 0.0, 0.0) for p in range(1, 9)])
    f = price_tier_flags(tx, _products(), end_day=100, min_products=5).set_index("product_id")
    assert f.loc[[5, 6], "is_premium_tier"].tolist() == [1, 1]
    assert f.loc[[1, 2, 3, 4], "is_premium_tier"].sum() == 0
    assert f.loc[[7, 8], "is_premium_tier"].sum() == 0          # sub-commodity too small to rank


def test_shelf_price_adds_back_discounts_and_divides_by_quantity():
    # product 1 sells 2 units for 3.00 after a 1.00 retail discount -> shelf price 2.00 per unit
    tx = _tx([(1, 10, 2, 3.0, -1.0, 0.0)])
    f = price_tier_flags(tx, _products(), end_day=100, min_products=1).set_index("product_id")
    assert f.loc[1, "shelf_unit_price"] == 2.0


def test_only_the_reference_period_is_used():
    early = [(p, 10, 1, float(p), 0.0, 0.0) for p in range(1, 7)]
    late = [(1, 500, 1, 1000.0, 0.0, 0.0)]                      # product 1 becomes expensive later
    f = price_tier_flags(_tx(early + late), _products(), end_day=223, min_products=5).set_index("product_id")
    assert f.loc[1, "is_premium_tier"] == 0


def test_unsold_products_are_not_premium():
    tx = _tx([(p, 10, 1, float(p), 0.0, 0.0) for p in range(1, 6)])   # product 6 never sold
    f = price_tier_flags(tx, _products(), end_day=100, min_products=5).set_index("product_id")
    assert f.loc[6, "is_premium_tier"] == 0
    assert pd.isna(f.loc[6, "shelf_unit_price"])

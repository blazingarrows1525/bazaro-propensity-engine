"""Premium product classification (P0-01): size parsing, unit prices, definitions B and C, UNKNOWN handling."""
import os
import sys

import pandas as pd
import pytest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "..", "src"))
from bazaro.features.premium_tier import DEFINITION_VERSION, REFERENCE_END_DAY, classify_products, parse_size  # noqa: E402


# ---------------------------------------------------------------- size parser
@pytest.mark.parametrize("text, amount, dim", [
    ("16 OZ", 16.0, "oz_eq"),
    (".5 OZ", 0.5, "oz_eq"),
    ("2 LB", 32.0, "oz_eq"),
    ("1 1/2 LB", 24.0, "oz_eq"),
    ("1/2 GAL", 64.0, "oz_eq"),          # 0.5 gal = 64 fl oz
    ("1 GA", 128.0, "oz_eq"),
    ("1 GAL", 128.0, "oz_eq"),
    ("12 FL OZ", 12.0, "oz_eq"),
    ("1 QT", 32.0, "oz_eq"),
    ("12 CT", 12.0, "count"),
    ("6 PK", 6.0, "count"),
])
def test_parse_size_known_units(text, amount, dim):
    a, d = parse_size(text)
    assert d == dim
    assert a == pytest.approx(amount, rel=1e-3)


def test_parse_size_metric_units():
    assert parse_size("500 ML")[0] == pytest.approx(16.907, rel=1e-3)     # fl-oz equivalent
    assert parse_size("1 KG")[0] == pytest.approx(35.274, rel=1e-3)       # oz
    assert parse_size("1.5 LTR")[0] == pytest.approx(50.721, rel=1e-3)


@pytest.mark.parametrize("text", ["CTN", "18 INCH", "6 IN", "", None, "0 OZ", "SMALL"])
def test_parse_size_unknown_is_none_not_zero(text):
    assert parse_size(text) == (None, None)


# ---------------------------------------------------------------- classification
def _products():
    # sub-commodity S: five national-brand products and four private-label products, all in OZ
    rows = [(i, "S", "National", "10 OZ") for i in range(1, 6)] + \
           [(i, "S", "Private", "10 OZ") for i in range(6, 10)] + \
           [(10, "S", "Private", "CTN"),          # unreadable size
            (11, "S", "Private", "10 OZ"),         # never sold in the reference period
            (12, "T", "Private", "10 OZ")]         # sub-commodity with a single product
    return pd.DataFrame(rows, columns=["product_id", "sub_commodity_desc", "brand", "curr_size"])


def _tx(prices, day=10):
    return pd.DataFrame([(p, day, 1, v, 0.0, 0.0) for p, v in prices.items()],
                        columns=["product_id", "day", "quantity", "sales_value", "retail_disc", "coupon_match_disc"])


PRICES = {1: 10, 2: 11, 3: 12, 4: 13, 5: 14,     # national brands, the most expensive
          6: 1, 7: 2, 8: 3, 9: 4,                # private label, cheaper
          10: 9, 12: 5}


def test_definition_c_ranks_private_label_only_among_private_label():
    f = classify_products(_tx(PRICES), _products(), top_share=0.25, min_group=3).set_index("product_id")
    # among private label 6..9 (unit prices 0.1..0.4), the top quarter is product 9
    assert f.loc[9, "is_premium_private_label"] == 1
    assert f.loc[[6, 7, 8], "is_premium_private_label"].tolist() == [0, 0, 0]
    # all-brand tier (definition B) is taken by national brands; private label 9 is not in it
    assert f.loc[9, "is_premium_price_tier_all_brands"] == 0
    assert f.loc[5, "is_premium_price_tier_all_brands"] == 1
    assert f.loc[5, "is_premium_private_label"] == 0          # national brand is never premium private label


def test_unit_price_not_pack_price_decides():
    prods = pd.DataFrame({"product_id": [1, 2, 3, 4], "sub_commodity_desc": "S", "brand": "Private",
                          "curr_size": ["10 OZ", "40 OZ", "10 OZ", "10 OZ"]})
    # product 2 has the highest pack price but the lowest price per ounce
    f = classify_products(_tx({1: 2.0, 2: 4.0, 3: 1.0, 4: 3.0}), prods, top_share=0.25, min_group=3).set_index("product_id")
    assert f.loc[2, "is_premium_private_label"] == 0
    assert f.loc[4, "is_premium_private_label"] == 1
    assert f.loc[2, "price_comparability_method"] == "unit_price_oz_eq"


def test_unknowns_are_not_silently_non_premium():
    f = classify_products(_tx(PRICES), _products(), top_share=0.25, min_group=3).set_index("product_id")
    assert f.loc[10, "status_private_label"] == "UNKNOWN_SIZE" and pd.isna(f.loc[10, "is_premium_private_label"])
    assert f.loc[11, "status_private_label"] == "UNKNOWN_PRICE" and pd.isna(f.loc[11, "is_premium_private_label"])
    assert f.loc[12, "status_private_label"] == "GROUP_TOO_SMALL" and pd.isna(f.loc[12, "is_premium_private_label"])
    assert f.loc[1, "status_private_label"] == "NOT_PRIVATE_LABEL" and f.loc[1, "is_premium_private_label"] == 0


def test_metadata_columns_are_recorded():
    f = classify_products(_tx(PRICES), _products())
    assert (f["premium_definition_version"] == DEFINITION_VERSION).all()
    assert (f["price_reference_period_end"] == REFERENCE_END_DAY).all()
    assert f["is_private_label"].tolist()[:6] == [0, 0, 0, 0, 0, 1]


def test_only_the_reference_period_is_used():
    base = classify_products(_tx(PRICES), _products(), top_share=0.25, min_group=3)
    later = pd.concat([_tx(PRICES), _tx({6: 1000.0, 11: 50.0}, day=REFERENCE_END_DAY + 1)], ignore_index=True)
    pd.testing.assert_frame_equal(base, classify_products(later, _products(), top_share=0.25, min_group=3))

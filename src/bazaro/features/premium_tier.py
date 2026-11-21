"""Price-tier premium flag: a workaround for "private label is not the same as premium".

dunnhumby's BRAND column only says Private or National. Many private-label lines are value
lines, so BRAND = Private is a store-brand flag, not a premium flag. This module derives a
price-based alternative from REAL transactions:

    shelf unit price = (sales_value - retail_disc - coupon_match_disc) / quantity
        (the two discounts are stored as negatives, so subtracting adds them back)
    product price    = median shelf unit price over lines sold on days 1..end_day
    is_premium_tier  = 1 if the product's price is in the top `top_share` of its sub-commodity

Leakage: the prices come only from a reference period that ends before the first Target A
cutoff (day 224), so the flag is fixed before any observation and uses no future data.

Known limits: no pack-size normalisation (CURR_SIZE_OF_PRODUCT is free text), products not
sold in the reference period are left non-premium, and sub-commodities with fewer than
`min_products` priced products are not ranked.
"""
from __future__ import annotations

import pandas as pd

REFERENCE_END_DAY = 223      # last day before the first Target A cutoff (224)
TOP_SHARE = 1 / 3
MIN_PRODUCTS = 5


def price_tier_flags(tx: pd.DataFrame, dim_product: pd.DataFrame, end_day: int = REFERENCE_END_DAY,
                     top_share: float = TOP_SHARE, min_products: int = MIN_PRODUCTS) -> pd.DataFrame:
    """One row per product in `dim_product`: shelf_unit_price, price_pct_in_sub_commodity, is_premium_tier.

    tx columns: product_id, day, quantity, sales_value, retail_disc, coupon_match_disc
    """
    t = tx[(tx["day"] <= end_day) & (tx["quantity"] > 0)]
    unit = (t["sales_value"] - t["retail_disc"] - t["coupon_match_disc"]) / t["quantity"]
    price = unit.groupby(t["product_id"]).median().rename("shelf_unit_price")
    out = dim_product[["product_id", "sub_commodity_desc"]].merge(price.reset_index(), on="product_id", how="left")
    priced = out["shelf_unit_price"].notna()
    n_priced = out[priced].groupby("sub_commodity_desc")["product_id"].transform("size")
    pct = out[priced].groupby("sub_commodity_desc")["shelf_unit_price"].rank(pct=True, method="average")
    out["price_pct_in_sub_commodity"] = pct.where(n_priced >= min_products)
    out["is_premium_tier"] = (out["price_pct_in_sub_commodity"] > 1 - top_share).fillna(False).astype("int8")
    return out.drop(columns="sub_commodity_desc")

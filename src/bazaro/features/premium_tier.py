"""Premium product classification (definition version 2, 2026-11-22).

Private label is not the same as premium (mentor instruction). This module keeps the candidate
definitions as separate, auditable fields instead of renaming one into another:

    A  is_private_label                   BRAND == Private. A store-brand flag only.
    B  is_premium_price_tier_all_brands   top `top_share` of unit price in its comparable group,
                                          all brands. A price-premium sensitivity, not "premium private label".
    C  is_premium_private_label           private-label products in the top `top_share` of unit price
                                          among PRIVATE-LABEL products of the same comparable group.
                                          The closest observable proxy for a premium store-brand range;
                                          still a price position, not a measure of quality or positioning.

Prices (real transactions, days 1..REFERENCE_END_DAY only)
    shelf price per item = (sales_value - retail_disc - coupon_match_disc) / quantity
        (both discounts are stored as negatives, so subtracting adds them back)
    product price        = median shelf price per item in the reference period
    unit price           = product price / pack size in a standard unit

Pack sizes come from the free-text CURR_SIZE_OF_PRODUCT field (parse_size):
    mass and volume -> ounce-equivalents ("oz_eq"). Volumes use fluid ounces and masses use
                       avoirdupois ounces; treating them as one scale assumes a density close to
                       water, which is reasonable for most grocery items and is disclosed.
    counts (CT, PK, ...) -> "count", ranked only against other counted products.
Comparable group = (sub-commodity, size dimension). Pack price alone is never ranked.

Nothing unknown is silently non-premium. A product without a reference price, without a readable
size, or in a group smaller than `min_group` gets a status explaining why and a missing (NA) flag.

Leakage: the reference period ends on day 223, before the first Target A cutoff (day 224), so the
flags are fixed before any observation and are available unchanged at inference time.
"""
from __future__ import annotations

import re

import numpy as np
import pandas as pd

DEFINITION_VERSION = "2.0"
REFERENCE_END_DAY = 223      # last day before the first Target A cutoff (224)
TOP_SHARE = 1 / 3
MIN_GROUP = 5

_ML_PER_FLOZ = 29.5735
_G_PER_OZ = 28.3495
_UNITS = {   # unit -> (dimension, standard units per one source unit)
    "FL OZ": ("oz_eq", 1.0), "FLOZ": ("oz_eq", 1.0), "OZ": ("oz_eq", 1.0),
    "LBS": ("oz_eq", 16.0), "LB": ("oz_eq", 16.0),
    "GAL": ("oz_eq", 128.0), "GA": ("oz_eq", 128.0), "QT": ("oz_eq", 32.0), "PT": ("oz_eq", 16.0),
    "ML": ("oz_eq", 1 / _ML_PER_FLOZ), "LTR": ("oz_eq", 1000 / _ML_PER_FLOZ), "LITER": ("oz_eq", 1000 / _ML_PER_FLOZ),
    "LITRE": ("oz_eq", 1000 / _ML_PER_FLOZ), "L": ("oz_eq", 1000 / _ML_PER_FLOZ),
    "KG": ("oz_eq", 1000 / _G_PER_OZ), "GM": ("oz_eq", 1 / _G_PER_OZ), "GR": ("oz_eq", 1 / _G_PER_OZ),
    "G": ("oz_eq", 1 / _G_PER_OZ),
    "COUNT": ("count", 1.0), "CT": ("count", 1.0), "PACK": ("count", 1.0), "PK": ("count", 1.0), "EA": ("count", 1.0),
}
_UNIT_RE = "|".join(re.escape(u).replace(r"\ ", r"\s*") for u in sorted(_UNITS, key=len, reverse=True))
_SIZE_RE = re.compile(r"^\s*(\d+\s+\d+/\d+|\d+/\d+|\d*\.\d+|\d+)\s*(" + _UNIT_RE + r")\b")


def _number(text: str) -> float:
    text = text.strip()
    if " " in text:                                   # "1 1/2"
        whole, frac = text.split()
        n, d = frac.split("/")
        return float(whole) + float(n) / float(d)
    if "/" in text:
        n, d = text.split("/")
        return float(n) / float(d)
    return float(text)


def parse_size(text) -> tuple:
    """(amount in standard units, dimension) or (None, None) when the size cannot be read."""
    if text is None or (isinstance(text, float) and np.isnan(text)):
        return None, None
    m = _SIZE_RE.match(str(text).upper())
    if not m:
        return None, None
    unit = re.sub(r"\s+", " ", m.group(2))
    dim, factor = _UNITS[unit if unit in _UNITS else unit.replace(" ", "")]
    amount = _number(m.group(1)) * factor
    return (amount, dim) if amount > 0 else (None, None)


def _reference_prices(tx: pd.DataFrame, end_day: int) -> pd.Series:
    t = tx[(tx["day"] <= end_day) & (tx["quantity"] > 0)]
    unit = (t["sales_value"] - t["retail_disc"] - t["coupon_match_disc"]) / t["quantity"]
    return unit.groupby(t["product_id"]).median().rename("shelf_unit_price")


def _tier(frame: pd.DataFrame, eligible: pd.Series, top_share: float, min_group: int):
    """Top-share flag and status within (sub-commodity, dimension) among `eligible` rows."""
    key = ["sub_commodity_desc", "size_dimension"]
    ranked = frame[eligible & frame["unit_price"].notna()]
    n = ranked.groupby(key)["product_id"].transform("size")
    pct = ranked.groupby(key)["unit_price"].rank(pct=True, method="average")
    ok = n >= min_group
    flag = pd.Series(pd.NA, index=frame.index, dtype="Int8")
    flag.loc[ranked.index[ok]] = (pct[ok] > 1 - top_share).astype("int8").to_numpy()
    status = pd.Series("CLASSIFIED", index=frame.index, dtype="object")
    status[frame["shelf_unit_price"].isna()] = "UNKNOWN_PRICE"
    status[frame["shelf_unit_price"].notna() & frame["size_dimension"].isna()] = "UNKNOWN_SIZE"
    status.loc[ranked.index[~ok]] = "GROUP_TOO_SMALL"
    return flag, status


def classify_products(tx: pd.DataFrame, dim_product: pd.DataFrame, end_day: int = REFERENCE_END_DAY,
                      top_share: float = TOP_SHARE, min_group: int = MIN_GROUP) -> pd.DataFrame:
    """One row per product in `dim_product` with definitions A, B and C and why any is unknown.

    tx columns: product_id, day, quantity, sales_value, retail_disc, coupon_match_disc
    dim_product columns: product_id, sub_commodity_desc, brand, curr_size
    """
    out = dim_product[["product_id", "sub_commodity_desc", "brand", "curr_size"]].copy().reset_index(drop=True)
    out = out.merge(_reference_prices(tx, end_day).reset_index(), on="product_id", how="left")
    parsed = out["curr_size"].map(parse_size)
    out["size_amount"] = [p[0] for p in parsed]
    out["size_dimension"] = [p[1] for p in parsed]
    out["unit_price"] = out["shelf_unit_price"] / out["size_amount"]
    out["is_private_label"] = (out["brand"] == "Private").astype("int8")

    everyone = pd.Series(True, index=out.index)
    out["is_premium_price_tier_all_brands"], out["status_all_brands"] = _tier(out, everyone, top_share, min_group)

    private = out["is_private_label"] == 1
    flag_c, status_c = _tier(out, private, top_share, min_group)
    flag_c[~private] = 0
    status_c[~private] = "NOT_PRIVATE_LABEL"
    out["is_premium_private_label"], out["status_private_label"] = flag_c, status_c

    out["price_comparability_method"] = np.where(out["unit_price"].notna(),
                                                 "unit_price_" + out["size_dimension"].fillna(""), "none")
    out["premium_definition_version"] = DEFINITION_VERSION
    out["price_reference_period_end"] = end_day
    out["top_share"] = top_share
    return out.drop(columns=["sub_commodity_desc", "brand", "curr_size"])

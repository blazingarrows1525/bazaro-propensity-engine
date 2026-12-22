"""One decile table per offered category: the campaign planner's "choose the top N for each offer".

The same held-out offers and the same calibrated scores as the published decile table of the whole test fold.
Only the ranking happens inside one category, as it does when somebody plans one offer. This is reporting:
nothing is selected, tuned or refitted on it.
"""
from __future__ import annotations

import numpy as np
import pandas as pd

from bazaro.evaluation.curves import decile_table

MIN_PURCHASES = 100         # ten steps need enough purchases to mean something
MIN_HOUSEHOLDS = 10         # no step may describe fewer households (the same rule as on the EDA page)
NOT_AN_OFFER = {"COUPON/MISC ITEMS": "fuel and gift cards"}


def offers_by_category(category, customer, y_true, scores) -> dict:
    d = pd.DataFrame({"category": np.asarray(category, dtype=str), "customer": np.asarray(customer),
                      "y": np.asarray(y_true, dtype=float), "p": np.asarray(scores, dtype=float)})
    kept, left = [], {"categories": 0, "offers": 0, "purchases": 0}
    for key, g in d.groupby("category", sort=True):
        purchases = int(g["y"].sum())
        ranked = g["customer"].to_numpy()[np.argsort(-g["p"].to_numpy(), kind="stable")]
        fewest = min(len(set(step)) for step in np.array_split(ranked, 10))
        if key in NOT_AN_OFFER or purchases < MIN_PURCHASES or fewest < MIN_HOUSEHOLDS:
            left = {"categories": left["categories"] + 1, "offers": left["offers"] + len(g), "purchases": left["purchases"] + purchases}
            continue
        t = decile_table(g["y"], g["p"])
        kept.append({"key": key, "offers": len(g), "households": int(g["customer"].nunique()), "purchases": purchases,
                     "base_rate": round(purchases / len(g), 5), "top_decile_lift": round(float(t["lift"].iloc[0]), 4),
                     "deciles": t[["decile", "n", "positives"]].to_dict(orient="records")})
    return {"categories": sorted(kept, key=lambda c: -c["purchases"]), "left_out": left}

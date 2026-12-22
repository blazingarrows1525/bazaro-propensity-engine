"""The aggregate cube behind the website's interactive EDA (/app/data-exploration).

Everything the page shows is computed here from the real dunnhumby transactions, as totals over many
households. A cell that rests on fewer than MIN_HOUSEHOLDS households is withheld (None), so no figure can
describe a single shopper. scripts/build_eda_cube.py writes the result to reports/eda/eda_dashboard.json;
src/bazaro/webexport.py passes it to the web app through the same privacy validator as every other document.

The source has relative day numbers only. Weekdays and dates are INFERRED: sales almost vanish on days 278 and
643, 365 days apart (Christmas), and dip on days 247 and 611, 31 and 32 days earlier (24 and 23 November), which
fits Thanksgiving, always a Thursday. The year is not known, so none is exported.
"""
from __future__ import annotations

from datetime import date, timedelta

import numpy as np
import pandas as pd
from scipy import stats

MIN_HOUSEHOLDS = 10
MIN_CELL_ROWS = 30          # offers behind a category x history rate
STEADY_WEEKS = (18, 101)    # after households finished joining the data; full weeks only
FIRST_CAMPAIGN_DAY = 224
TRAIN_BEFORE_DAY = 477      # the model's training rows: campaigns whose 30-day outcome closed before validation

WEEK = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
HOLIDAYS = {247: "Thanksgiving", 278: "Christmas", 611: "Thanksgiving", 643: "Christmas"}
# Day 1 is 23 March. 2001 is a stand-in year with the same shape (no leap day in either February that follows).
_DAY_ZERO = date(2001, 3, 22)
CALENDAR_OFFSET = 2         # day 1 is a Wednesday: two empty cells before it in a Monday-first week

DEPARTMENTS = {
    "GROCERY": "Grocery", "DRUG GM": "Household & health", "PRODUCE": "Fruit & vegetables", "MEAT": "Fresh meat",
    "KIOSK-GAS": "Fuel", "MEAT-PCKGD": "Packaged meat", "DELI": "Deli", "PASTRY": "Bakery", "MISC SALES TRAN": "Unclassified",
    "NUTRITION": "Health foods", "SEAFOOD-PCKGD": "Packaged seafood", "FLORAL": "Flowers", "COSMETICS": "Cosmetics",
    "SALAD BAR": "Salad bar", "SEAFOOD": "Fresh seafood",
}
FILTERS = ["GROCERY", "DRUG GM", "PRODUCE", "MEAT", "KIOSK-GAS", "MEAT-PCKGD", "DELI", "PASTRY", "NUTRITION", "SEAFOOD-PCKGD"]

CATEGORIES = {
    "FLUID MILK PRODUCTS": "Milk", "CHEESE": "Cheese", "BAKED BREAD/BUNS/ROLLS": "Bread", "EGGS": "Eggs",
    "MILK BY-PRODUCTS": "Cream & cottage cheese", "REFRGRATD JUICES/DRNKS": "Chilled juice", "POTATOES": "Potatoes",
    "ICE CREAM/MILK/SHERBTS": "Ice cream", "SOFT DRINKS": "Soft drinks", "FRZN VEGETABLE/VEG DSH": "Frozen vegetables",
    "FD WRAPS/BAGS/TRSH BG": "Food wrap & bin bags", "COLD CEREAL": "Cereal", "CARROTS": "Carrots",
    "FRUIT - SHELF STABLE": "Tinned fruit", "PAPER TOWELS": "Paper towels", "CONDIMENTS/SAUCES": "Condiments & sauces",
    "DRY NOODLES/PASTA": "Pasta & noodles", "FRZN NOVELTIES/WTR ICE": "Ice lollies", "TOMATOES": "Tomatoes",
    "LUNCHMEAT": "Sliced meat", "MEAT - MISC": "Other meat", "COOKIES/CONES": "Biscuits & cones", "BAG SNACKS": "Crisps & snacks",
    "SOUP": "Soup", "CHICKEN/POULTRY": "Chicken & poultry", "CANNED JUICES": "Tinned juice", "BEEF": "Beef", "YOGURT": "Yogurt",
    "WATER - CARBONATED/FLVRD DRINK": "Sparkling & flavoured water", "FRZN POTATOES": "Frozen potatoes",
    "PICKLE/RELISH/PKLD VEG": "Pickles & relish", "REFRGRATD DOUGH PRODUCTS": "Chilled dough", "COFFEE": "Coffee",
    "SEAFOOD - FROZEN": "Frozen seafood (packaged)", "CONVENIENT BRKFST/WHLSM SNACKS": "Breakfast bars & snacks",
    "DINNER MXS:DRY": "Dry dinner mixes", "FACIAL TISS/DNR NAPKIN": "Tissues & napkins", "SEAFOOD - SHELF STABLE": "Tinned seafood",
    "FROZEN PIZZA": "Frozen pizza", "ONIONS": "Onions", "HOT CEREAL": "Porridge & hot cereal", "MEAT - SHELF STABLE": "Tinned meat",
    "BATH TISSUES": "Toilet paper", "VEGETABLES - ALL OTHERS": "Other vegetables", "BACON": "Bacon",
    "FROZEN PIE/DESSERTS": "Frozen desserts", "HOUSEHOLD CLEANG NEEDS": "Household cleaning", "SNACK NUTS": "Snack nuts",
    "BREAKFAST SAUSAGE/SANDWICHES": "Breakfast sausage & sandwiches", "LAUNDRY ADDITIVES": "Laundry additives",
    "FRZN BREAKFAST FOODS": "Frozen breakfast", "FROZEN MEAT": "Frozen meat", "BLEACH": "Bleach", "DOG FOODS": "Dog food",
    "CAT FOOD": "Cat food", "FROZEN BREAD/DOUGH": "Frozen bread & dough", "DINNER SAUSAGE": "Dinner sausage",
    "FRZN JCE CONC/DRNKS": "Frozen juice", "FRZN FRUITS": "Frozen fruit", "TEAS": "Tea", "FRZN MEAT/MEAT DINNERS": "Frozen ready meals",
    "APPLES": "Apples", "COCOA MIXES": "Hot chocolate", "HEAT/SERVE": "Heat-and-serve meals", "PREPARED FOOD": "Prepared food",
    "NUTS": "Nuts", "SALAD MIX": "Salad mix", "DRIED FRUIT": "Dried fruit", "HOT DOGS": "Hot dogs",
    "ORGANICS FRUIT & VEGETABLES": "Organic fruit & vegetables", "PROCESSED": "Processed produce", "FLORAL-FRESH CUT": "Cut flowers",
    "VEGETABLES SALAD": "Salad vegetables", "VALUE ADDED VEGETABLES": "Prepared vegetables", "PORK": "Pork",
    "SWEET GOODS & SNACKS": "Cakes & sweet snacks", "PARTY TRAYS": "Party trays", "FROZEN CHICKEN": "Frozen chicken",
    "MISCELLANEOUS": "Miscellaneous", "PACKAGED NATURAL SNACKS": "Natural snacks (packaged)", "WAREHOUSE SNACKS": "Bulk snacks",
    "SMOKED MEATS": "Smoked meat", "FROZEN": "Frozen health foods", "ROSES": "Roses", "FROZEN - BOXED(GROCERY)": "Frozen boxed food",
    "FRZN SEAFOOD": "Frozen seafood", "FRZN ICE": "Ice", "GARDEN CENTER": "Garden", "SEASONAL": "Seasonal", "CITRUS": "Citrus fruit",
    "FLORAL BALLOONS": "Balloons", "FLORAL- HARD GOODS": "Vases & florist goods",
    # offered in the test campaigns only (the planner)
    "SUGARS/SWEETNERS": "Sugar & sweeteners", "BAKING NEEDS": "Baking supplies", "PAPER HOUSEWARES": "Paper plates & cups",
    "CRACKERS/MISC BKD FD": "Crackers", "SHORTENING/OIL": "Cooking oil", "PNT BTR/JELLY/JAMS": "Peanut butter & jam", "BUTTER": "Butter",
}

HISTORY = [
    ("never_category", "Never bought the category"), ("never_own_brand", "Never bought its own brand"),
    ("181_plus", "More than 180 days ago"), ("91_180", "91 to 180 days ago"), ("61_90", "61 to 90 days ago"),
    ("31_60", "31 to 60 days ago"), ("15_30", "15 to 30 days ago"), ("8_14", "8 to 14 days ago"), ("1_7", "In the last 7 days"),
]


# ---------------------------------------------------------------- the inferred calendar
def weekday(day: int) -> str:
    return WEEK[(int(day) - 1 + CALENDAR_OFFSET) % 7]


def month_and_day(day: int) -> tuple[int, int]:
    d = _DAY_ZERO + timedelta(days=int(day))
    return d.month, d.day


def _num(v, nd):
    return None if v is None or v != v else (int(round(v)) if nd == 0 else round(float(v), nd))


# ---------------------------------------------------------------- blocks
def _slices(tx: pd.DataFrame, departments: list[str]):
    yield "ALL", tx
    for d in departments:
        yield d, tx[tx["department"] == d]


def weekly(tx: pd.DataFrame, departments: list[str]) -> dict:
    weeks = sorted(tx["week"].unique())
    out = {}
    for name, part in _slices(tx, departments):
        g = part.groupby("week").agg(sales=("sales", "sum"), baskets=("basket", "nunique"), households=("household", "nunique"))
        g["own"] = part[part["own_brand"]].groupby("week")["sales"].sum()
        g = g.reindex(weeks).fillna(0)
        g = g.where(g["households"] >= MIN_HOUSEHOLDS)
        out[name] = {
            "sales": [_num(v, 0) for v in g["sales"]], "baskets": [_num(v, 0) for v in g["baskets"]],
            "households": [_num(v, 0) for v in g["households"]],
            "own_brand_share": [_num(o / s if s else None, 4) if s == s else None for o, s in zip(g["own"], g["sales"])],
        }
    starts = tx.groupby("week")["day"].min().reindex(weeks)
    return {"weeks": [int(w) for w in weeks], "starts": [int(d) for d in starts], "by_department": out}


def clock(tx: pd.DataFrame, departments: list[str]) -> dict:
    """Average sales and baskets per hour, by weekday, over the steady weeks."""
    tx = tx[tx["week"].between(*STEADY_WEEKS)]
    row = tx["day"].map({d: WEEK.index(weekday(d)) for d in tx["day"].unique()})
    days = tx.assign(row=row).drop_duplicates("day").groupby("row").size().reindex(range(7), fill_value=0)
    out = {}
    for name, part in _slices(tx.assign(row=row), departments):
        g = part.groupby(["row", "hour"]).agg(sales=("sales", "sum"), baskets=("basket", "nunique"), households=("household", "nunique"))
        g = g[g["households"] >= MIN_HOUSEHOLDS]
        grid = {m: [[None] * 24 for _ in range(7)] for m in ("sales", "baskets")}
        for (r, h), v in g.iterrows():
            for m in grid:
                x = v[m] / days[r]
                grid[m][int(r)][int(h)] = _num(x, 0 if x >= 100 else 1 if m == "sales" else 2)
        out[name] = grid
    return {"weekdays": WEEK, "weeks": list(STEADY_WEEKS), "by_department": out}


def calendar(tx: pd.DataFrame, last_day: int) -> dict:
    """Sales of every day as Monday-first weeks. Days with too few households are withheld and listed."""
    g = tx.groupby("day").agg(sales=("sales", "sum"), households=("household", "nunique"))
    withheld = [int(d) for d in g.index[g["households"] < MIN_HOUSEHOLDS]]
    cells = [None] * CALENDAR_OFFSET + [None if d not in g.index or d in withheld else _num(g.at[d, "sales"], 0) for d in range(1, last_day + 1)]
    cells += [None] * (-len(cells) % 7)
    return {"first_day": {"month": month_and_day(1)[0], "day": month_and_day(1)[1]}, "offset": CALENDAR_OFFSET, "days": int(last_day),
            "sales": [cells[i:i + 7] for i in range(0, len(cells), 7)], "withheld_days": withheld,
            "holidays": [{"day": d, "name": n} for d, n in HOLIDAYS.items() if d <= last_day]}


def month_days(daily: pd.Series) -> dict:
    """Sales by day of the month as an index: 100 is the average for that weekday, so weekends do not distort it."""
    df = pd.DataFrame({"sales": daily.to_numpy(float), "weekday": [weekday(d) for d in daily.index],
                       "dom": [month_and_day(d)[1] for d in daily.index]})
    df["index"] = df["sales"] / df.groupby("weekday")["sales"].transform("mean") * 100
    g = df.groupby("dom")["index"].agg(["mean", "sem", "size"]).reindex(range(1, 32))
    first, rest = df[df["dom"] <= 5]["index"], df[df["dom"] > 5]["index"]
    p = stats.ttest_ind(first, rest, equal_var=False).pvalue if rest.std() > 0 else None
    return {"index": [_num(v, 1) for v in g["mean"]], "low": [_num(m - 1.96 * s, 1) for m, s in zip(g["mean"], g["sem"])],
            "high": [_num(m + 1.96 * s, 1) for m, s in zip(g["mean"], g["sem"])], "days": [_num(v, 0) for v in g["size"]],
            "first_five": _num(first.mean(), 1), "rest": _num(rest.mean(), 1),
            "middle": _num(df[df["dom"].between(6, 24)]["index"].mean(), 1), "last_week": _num(df[df["dom"] >= 25]["index"].mean(), 1),
            "p_value": None if p is None or p != p else float(f"{p:.2g}")}


def histogram(values: pd.Series, width: float, top: float, who: pd.Series | None = None) -> dict:
    """Counts per bin of `width`; everything from `top` up shares the last bin. Bins with too few households are None."""
    edges = np.arange(0, top + width, width)
    where = np.clip(np.floor(values.to_numpy(float) / width).astype(int), 0, len(edges) - 1)
    counts = np.bincount(where, minlength=len(edges))
    people = counts if who is None else pd.Series(who.to_numpy()).groupby(where).nunique().reindex(range(len(edges)), fill_value=0).to_numpy()
    return {"edges": [_num(e, 0) for e in edges],
            "counts": [0 if c == 0 else (int(c) if n >= MIN_HOUSEHOLDS else None) for c, n in zip(counts, people)],
            "median": _num(values.median(), 2), "mean": _num(values.mean(), 2)}


def concentration(spend: pd.Series) -> list[float]:
    """Share of all sales made by the top 0, 1, 2, ... 100 percent of households, biggest spenders first."""
    total = np.r_[0, spend.sort_values(ascending=False).cumsum().to_numpy()] / spend.sum()
    return [_num(total[int(len(spend) * pct / 100)], 4) for pct in range(101)]


def _quantiles(s: pd.Series) -> dict:
    q = s.quantile([0.1, 0.25, 0.5, 0.75, 0.9])
    return dict(zip(("p10", "p25", "median", "p75", "p90"), (_num(v, 2) for v in q)))


def history_band(train: pd.DataFrame) -> pd.Series:
    """What the household had done in the category before the offer: one of HISTORY's keys."""
    keys = [k for k, _ in HISTORY]
    since = train["cc_premium_recency_days"]
    band = pd.cut(since, [0, 7, 14, 30, 60, 90, 180, np.inf], labels=keys[:1:-1]).astype(object)
    return band.where(since.notna(), np.where(train["cc_recency_days"].isna(), keys[0], keys[1]))


def signals(train: pd.DataFrame) -> dict:
    """What separates buyers from non-buyers (Target A labels, training campaigns only)."""
    keys = [k for k, _ in HISTORY]
    train = train.assign(band=history_band(train), had=train["cc_premium_recency_days"].notna())
    overall = train.groupby("band")["label"].agg(["mean", "size"]).loc[keys]
    cats = train.groupby("target_commodity").agg(n=("label", "size"), rate=("label", "mean"), habit=("had", "mean")).query("n >= 500")
    cells = train.groupby(["target_commodity", "band"]).agg(rate=("label", "mean"), n=("label", "size"), who=("customer_id", "nunique"))
    cells = cells[(cells["n"] >= MIN_CELL_ROWS) & (cells["who"] >= MIN_HOUSEHOLDS)]
    categories = []
    for key, c in cats.sort_values("rate", ascending=False, kind="stable").iterrows():
        mine = cells.loc[key] if key in cells.index.get_level_values(0) else cells.iloc[0:0]
        categories.append({
            "key": key, "name": CATEGORIES[key], "n": int(c["n"]), "rate": _num(c["rate"], 4), "habit": _num(c["habit"], 4),
            "by_history": [_num(mine.at[k, "rate"], 4) if k in mine.index else None for k in keys],
            "n_by_history": [int(mine.at[k, "n"]) if k in mine.index else 0 for k in keys]})
    habit = pd.cut(train["cc_premium_recency_days"], [0, 30, 90, np.inf], labels=["1-30", "31-90", "91+"]).astype(object)
    habit = habit.where(train["cc_premium_recency_days"].notna(), "never")
    strength = pd.cut(train["comm_premium_spend_share_365"], [-0.01, 0.1, 0.25, 0.5, 1.01], labels=["0-10", "10-25", "25-50", "50+"])
    cross = train.groupby([habit, strength], observed=False)["label"].agg(["mean", "size"])
    rows = ["never", "91+", "31-90", "1-30"]
    grid, count = cross["mean"].unstack().loc[rows], cross["size"].unstack().loc[rows]
    return {
        "training": {"rows": int(len(train)), "base_rate": _num(train["label"].mean(), 5)},
        "history": [{"key": k, "name": n, "rate": _num(overall.at[k, "mean"], 5), "n": int(overall.at[k, "size"])} for k, n in HISTORY],
        "categories": categories,
        "habit_grid": {"rows": rows, "columns": [str(c) for c in grid.columns],
                       "rate": [[_num(v, 4) for v in r] for r in grid.to_numpy()], "n": [[int(v) for v in r] for r in count.to_numpy()]},
    }


def build(tx: pd.DataFrame, campaigns: pd.DataFrame, exposed: set, redemptions: pd.DataFrame, train: pd.DataFrame) -> dict:
    """tx: household, basket, day, week, hour, department, sales, own_brand (one row per receipt line)."""
    last_day = int(tx["day"].max())
    spend = tx.groupby("household")["sales"].sum()
    basket = tx.groupby("basket").agg(value=("sales", "sum"), lines=("sales", "size"), household=("household", "first"))
    trips = tx.groupby("household")["basket"].nunique()
    total = float(tx["sales"].sum())
    by_weekday = tx.groupby(tx["day"].map({d: weekday(d) for d in tx["day"].unique()}))["sales"].sum()

    departments = []
    for key, name in DEPARTMENTS.items():
        part = tx[tx["department"] == key]
        departments.append({"key": key, "name": name, "sales": _num(part["sales"].sum(), 0), "baskets": int(part["basket"].nunique()),
                            "households": int(part["household"].nunique()),
                            "own_brand_share": _num(part.loc[part["own_brand"], "sales"].sum() / part["sales"].sum(), 4)})

    before = tx[tx["day"] < FIRST_CAMPAIGN_DAY].groupby("household")["sales"].sum().reindex(spend.index, fill_value=0)
    mine = tx["household"].isin(exposed)
    exposure = {}
    for key, members, lines in (("never", ~before.index.isin(exposed), ~mine), ("exposed", before.index.isin(exposed), mine)):
        part = tx[lines]
        exposure[key] = {"households": int(members.sum()), "spend": _quantiles(before[members]),
                         "own_brand_share": _num(part.loc[part["own_brand"], "sales"].sum() / part["sales"].sum(), 4)}

    cal = calendar(tx, last_day)
    steady = tx[tx["week"].between(*STEADY_WEEKS)]
    daily = steady.groupby("day")["sales"].sum().drop(cal["withheld_days"], errors="ignore")
    lag = redemptions["day"] - redemptions["start"]
    return {
        "privacy": {"min_households": MIN_HOUSEHOLDS, "min_offers": MIN_CELL_ROWS,
                    "note": f"Totals over many households. A cell that rests on fewer than {MIN_HOUSEHOLDS} households is left empty."},
        "calendar_note": "Dates and weekdays are inferred from the two Christmas and two Thanksgiving dips; the year is not known.",
        "totals": {"lines": int(len(tx)), "baskets": int(len(basket)), "households": int(len(spend)), "sales": _num(total, 0), "days": last_day,
                   "departments": int(tx["department"].nunique()), "own_brand_share": _num(tx.loc[tx["own_brand"], "sales"].sum() / total, 5),
                   "weekend_share": _num(by_weekday[["Sat", "Sun"]].sum() / total, 5)},
        "departments": sorted(departments, key=lambda d: -d["sales"]),
        "filters": FILTERS,
        "weekly": weekly(tx, FILTERS),
        "clock": clock(tx, FILTERS),
        "calendar": cal,
        "month_days": month_days(daily),
        "campaigns": [{"type": r.type, "start": int(r.start), "end": int(r.end), "households": int(r.households)}
                      for r in campaigns.sort_values(["start", "end"]).itertuples()],
        "distributions": {
            "household_spend": histogram(spend, 500, 10_000), "household_baskets": histogram(trips, 20, 400),
            "basket_value": histogram(basket["value"], 5, 150, basket["household"]),
            "basket_lines": histogram(basket["lines"], 2, 50, basket["household"])},
        "concentration": concentration(spend),
        "exposure": exposure,
        "redemption": {**histogram(lag.clip(lower=0), 4, 56, redemptions["household"]), "median_days": _num(lag.median(), 0)},
        **signals(train),
    }

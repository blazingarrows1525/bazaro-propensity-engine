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
from scipy import sparse, stats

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

# more names, for what sells most and what is bought together: "department|category" where one word means two things
MORE_CATEGORIES = {
    "BEERS/ALES": "Beer", "CIGARETTES": "Cigarettes", "CANDY - PACKAGED": "Packaged sweets", "CANDY - CHECKLANE": "Sweets at the checkout",
    "DIAPERS & DISPOSABLES": "Nappies", "INFANT FORMULA": "Infant formula", "BABY FOODS": "Baby food", "HAIR CARE PRODUCTS": "Hair care",
    "ORAL HYGIENE PRODUCTS": "Toothpaste & mouthwash", "GREETING CARDS/WRAP/PARTY SPLY": "Cards & gift wrap", "MAGAZINE": "Magazines",
    "COLD AND FLU": "Cold & flu remedies", "ANALGESICS": "Pain relief", "SOAP - LIQUID & BAR": "Soap", "LAUNDRY DETERGENTS": "Laundry detergent",
    "DISHWASH DETERGENTS": "Washing-up liquid", "DEODORANTS": "Deodorants", "TROPICAL FRUIT": "Bananas & tropical fruit", "BERRIES": "Berries",
    "GRAPES": "Grapes", "VALUE ADDED FRUIT": "Prepared fruit", "PEPPERS-ALL": "Peppers", "MUSHROOMS": "Mushrooms", "BROCCOLI/CAULIFLOWER": "Broccoli & cauliflower",
    "SPICES & EXTRACTS": "Spices", "BAKING MIXES": "Baking mixes", "MOLASSES/SYRUP/PANCAKE MIXS": "Syrup & pancake mix", "FLOUR & MEALS": "Flour",
    "SALAD DRESSINGS/DIPS": "Salad dressing", "VEGETABLES - SHELF STABLE": "Tinned vegetables", "BEANS - CANNED GLASS & MW": "Tinned beans",
    "PASTA SAUCE": "Pasta sauce", "DRY BN/VEG/POTATO/RICE": "Rice, beans & dry potato", "MARGARINES": "Margarine", "DRY SAUCES/GRAVY": "Dry sauces & gravy",
    "TURKEY": "Turkey", "CHICKEN": "Chicken", "FROZEN PACKAGE MEAT": "Frozen packaged meat", "DELI MEATS": "Deli meats", "CHEESES": "Deli cheese",
    "SALADS/DIPS": "Deli salads & dips", "CAKES": "Cakes", "BREAKFAST SWEETS": "Doughnuts & pastries", "PASTRY|BREAD": "Fresh bread", "PASTRY|COOKIES": "Fresh biscuits",
    "PIES": "Pies", "ROLLS": "Fresh rolls", "REFRIGERATED": "Chilled health foods", "FITNESS&DIET": "Fitness & diet", "CEREAL/BREAKFAST": "Health-food cereal",
    "CHIPS&SNACKS": "Health-food snacks", "NUTRITION|WATER": "Health-food water", "RICE CAKES": "Rice cakes", "SEAFOOD-FRESH": "Packaged fresh fish",
    "SEAFOOD - MISC": "Other packaged fish", "KIOSK-GAS|COUPON/MISC ITEMS": "Fuel", "KIOSK-GAS|FUEL": "Fuel", "PNT BTR/JELLY/JAMS": "Peanut butter & jam",
}
MIN_BASKETS_TOGETHER = 500   # baskets that hold both of two categories before their lift is shown
MIN_OFFERS_BY_DEPARTMENT = 200
FULL_WEEKS = (2, 101)        # the first and the last week of the data are cut off
LAST_DAY = 711
STEADY_DAYS = (118, 705)     # the days of STEADY_WEEKS
YEAR_ON_YEAR = (482, 711)    # days whose same weekday a year before (364 days) is after households stopped joining
ACTIVE_DAYS = 30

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


def _weeks(days: list) -> list[list]:
    """One value a day, laid out as Monday-first weeks."""
    cells = [None] * CALENDAR_OFFSET + days
    cells += [None] * (-len(cells) % 7)
    return [cells[i:i + 7] for i in range(0, len(cells), 7)]


def calendar(tx: pd.DataFrame, last_day: int) -> dict:
    """Sales of every day as Monday-first weeks. Days with too few households are withheld and listed."""
    g = tx.groupby("day").agg(sales=("sales", "sum"), households=("household", "nunique"))
    withheld = [int(d) for d in g.index[g["households"] < MIN_HOUSEHOLDS]]
    days = [None if d not in g.index or d in withheld else _num(g.at[d, "sales"], 0) for d in range(1, last_day + 1)]
    return {"first_day": {"month": month_and_day(1)[0], "day": month_and_day(1)[1]}, "offset": CALENDAR_OFFSET, "days": int(last_day),
            "sales": _weeks(days), "withheld_days": withheld,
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


def _step(top: float) -> float:
    """A round width that cuts 0..top into about twenty bins."""
    raw = max(top / 20, 1)
    size = 10 ** np.floor(np.log10(raw))
    return float(next(m * size for m in (1, 2, 2.5, 5, 10) if m * size >= raw - 1e-9 and (m * size) % 1 == 0))


def distributions(part: pd.DataFrame, fixed: bool = False) -> dict:
    """How households and baskets differ. `fixed` keeps the published bins of the whole store."""
    spend, trips = part.groupby("household")["sales"].sum(), part.groupby("household")["basket"].nunique()
    basket = part.groupby("basket").agg(value=("sales", "sum"), lines=("sales", "size"), household=("household", "first"))
    out = {}
    for name, values, who, bins in (("household_spend", spend, None, (500, 10_000)), ("household_baskets", trips, None, (20, 400)),
                                    ("basket_value", basket["value"], basket["household"], (5, 150)), ("basket_lines", basket["lines"], basket["household"], (2, 50))):
        if not fixed:
            width = _step(values.quantile(0.97))
            bins = (width, width * max(4, np.ceil(values.quantile(0.97) / width)))
        out[name] = histogram(values, *bins, who)
    return out


# ---------------------------------------------------------------- customer groups
SEGMENTS = [("often_big", True, True), ("often_small", True, False), ("rare_big", False, True), ("rare_small", False, False)]


def groups(part: pd.DataFrame, exposed: set, redeemed: set) -> dict:
    """Households by how often they come (rows) and how much one trip is worth (columns), five equal groups each way."""
    h = part.groupby("household").agg(sales=("sales", "sum"), trips=("basket", "nunique"))
    h["own"] = part[part["own_brand"]].groupby("household")["sales"].sum()
    h["basket"] = h["sales"] / h["trips"]
    fifth = {k: np.ceil(h[k].rank(method="first") / len(h) * 5).astype(int).clip(1, 5) - 1 for k in ("trips", "basket")}
    h["own"] = h["own"].fillna(0)
    h["exposed"], h["redeemed"] = h.index.isin(exposed), h.index.isin(redeemed)
    cell = h.groupby([fifth["trips"], fifth["basket"]]).agg(size=("sales", "size"), sales=("sales", "sum"), own=("own", "sum"), exposed=("exposed", "mean"), redeemed=("redeemed", "mean")).unstack()
    size, sales, own, got, used = (cell[k].reindex(index=range(5), columns=range(5)).fillna(0) for k in ("size", "sales", "own", "exposed", "redeemed"))
    shown = size >= MIN_HOUSEHOLDS
    grid = lambda values: [[_num(v, 4) if s else None for v, s in zip(r, ok)] for r, ok in zip(values.to_numpy(), shown.to_numpy())]
    often, big = h["trips"].rank(method="first") > len(h) / 2, h["basket"].rank(method="first") > len(h) / 2
    segments = []
    for key, o, b in SEGMENTS:
        s = h[(often == o) & (big == b)]
        if len(s) < MIN_HOUSEHOLDS:
            continue
        segments.append({"key": key, "households": int(len(s)), "sales_share": _num(s["sales"].sum() / h["sales"].sum(), 4),
                         "own_brand_share": _num(s["own"].sum() / s["sales"].sum(), 4), "exposed_share": _num(s["exposed"].mean(), 4),
                         "redeemed_share": _num(s["redeemed"].mean(), 4)})
    return {"trips": [_num(h["trips"][fifth["trips"] == k].median(), 0) for k in range(5)],
            "basket": [_num(h["basket"][fifth["basket"] == k].median(), 2) for k in range(5)],
            "households": [[int(v) if s else None for v, s in zip(r, ok)] for r, ok in zip(size.to_numpy(), shown.to_numpy())],
            "sales_share": grid(sales / h["sales"].sum()), "own_brand_share": grid(own / sales.where(sales > 0, 1)),
            "exposed_share": grid(got), "redeemed_share": grid(used),
            "by_trips": [_num(v, 4) for v in sales.sum(axis=1) / h["sales"].sum()], "by_basket": [_num(v, 4) for v in sales.sum(axis=0) / h["sales"].sum()],
            "segments": segments}


# ---------------------------------------------------------------- what shares a basket
def category_name(department: str, category: str) -> str | None:
    """None for a category too small, or too oddly named, to be worth a line on the page."""
    names = {**CATEGORIES, **MORE_CATEGORIES}
    return names.get(f"{department}|{category}") or names.get(category)


def _contains(tx: pd.DataFrame, what: pd.Series):
    """A baskets x things matrix of zeros and ones, and the things in the order of its columns."""
    code, things = pd.factorize(what, sort=True)
    row, baskets = pd.factorize(tx["basket"])
    keep = code >= 0
    m = sparse.coo_matrix((np.ones(keep.sum(), dtype=np.int32), (row[keep], code[keep])), shape=(len(baskets), len(things))).tocsr()
    m.data[:] = 1
    return m, list(things)


def together(tx: pd.DataFrame, departments: list[str]) -> dict:
    """For every two departments: of the trips with one, how many also have the other, and how that compares with all trips."""
    m, names = _contains(tx, tx["department"].where(tx["department"].isin(departments)))
    both = (m.T @ m).toarray()[np.ix_(*[[names.index(d) for d in departments]] * 2)]
    alone, trips = np.diag(both), tx["basket"].nunique()
    share = both / alone[:, None]
    ok = (both >= MIN_BASKETS_TOGETHER) & ~np.eye(len(departments), dtype=bool)
    return {"departments": departments, "share": [[_num(v, 4) if k else None for v, k in zip(r, o)] for r, o in zip(share, ok)],
            "lift": [[_num(v, 2) if k else None for v, k in zip(r, o)] for r, o in zip(share / (alone / trips), ok)]}


def pairs(tx: pd.DataFrame, departments: list[str], most: int = 8) -> dict:
    """The categories that share a basket most often compared with chance, for the store and for each department."""
    named = tx.groupby(["department", "category"], sort=False).ngroup()
    keys = tx.drop_duplicates(["department", "category"])[["department", "category"]].assign(id=named).set_index("id")
    keys["name"] = [category_name(d, c) for d, c in zip(keys["department"], keys["category"])]
    m, ids = _contains(tx, named.where(named.map(keys["name"]).notna()))
    both, trips = np.triu((m.T @ m).toarray()).astype(float), tx["basket"].nunique()
    alone = np.diag(both)
    people = tx.drop_duplicates("basket")["household"].to_numpy()
    rows = []
    for i, j in zip(*np.nonzero(np.triu(both >= MIN_BASKETS_TOGETHER, 1))):
        a, b = keys.loc[ids[i]], keys.loc[ids[j]]
        if a["name"] != b["name"]:
            rows.append((both[i, j] * trips / (alone[i] * alone[j]), i, j, a, b))
    rows.sort(key=lambda r: -r[0])
    out = {}
    for d in ["ALL", *departments]:
        out[d] = []
        for lift, i, j, a, b in rows:
            if d != "ALL" and d not in (a["department"], b["department"]):
                continue
            if d == b["department"] != a["department"]:
                a, b, i, j = b, a, j, i      # the chosen department's own category first
            if len(out[d]) < most and len(np.unique(people[m[:, i].multiply(m[:, j]).nonzero()[0]])) >= MIN_HOUSEHOLDS:
                out[d].append({"a": a["name"], "b": b["name"], "baskets": int(both[min(i, j), max(i, j)]),
                               "share": _num(both[min(i, j), max(i, j)] / alone[i], 4), "usual": _num(alone[j] / trips, 4), "lift": _num(lift, 2)})
    return out


def shelf(part: pd.DataFrame, department: str, most: int = 10) -> list[dict]:
    """What sells most in one department."""
    part = part.assign(name=part["category"].map({c: category_name(department, c) for c in part["category"].unique()}))
    g = part.groupby("name").agg(sales=("sales", "sum"), baskets=("basket", "nunique"), households=("household", "nunique"))
    g["own"] = part[part["own_brand"]].groupby("name")["sales"].sum()
    g = g[g["households"] >= MIN_HOUSEHOLDS].sort_values("sales", ascending=False).head(most)
    return [{"name": n, "sales": _num(r.sales, 0), "baskets": int(r.baskets), "households": int(r.households),
             "own_brand_share": _num((0 if r.own != r.own else r.own) / r.sales, 4)} for n, r in zip(g.index, g.itertuples())]


def _quantiles(s: pd.Series) -> dict:
    q = s.quantile([0.1, 0.25, 0.5, 0.75, 0.9])
    return dict(zip(("p10", "p25", "median", "p75", "p90"), (_num(v, 2) for v in q)))


def history_band(train: pd.DataFrame) -> pd.Series:
    """What the household had done in the category before the offer: one of HISTORY's keys."""
    keys = [k for k, _ in HISTORY]
    since = train["cc_premium_recency_days"]
    band = pd.cut(since, [0, 7, 14, 30, 60, 90, 180, np.inf], labels=keys[:1:-1]).astype(object)
    return band.where(since.notna(), np.where(train["cc_recency_days"].isna(), keys[0], keys[1]))


HABIT_ROWS = ["never", "91+", "31-90", "1-30"]
HABIT_COLUMNS = ["0-10", "10-25", "25-50", "50+"]


def habit_grid(train: pd.DataFrame) -> dict:
    """The rate by when the household last bought the own brand, and by how strong the own brand is in the category."""
    habit = pd.cut(train["cc_premium_recency_days"], [0, 30, 90, np.inf], labels=["1-30", "31-90", "91+"]).astype(object)
    habit = habit.where(train["cc_premium_recency_days"].notna(), "never")
    strength = pd.cut(train["comm_premium_spend_share_365"], [-0.01, 0.1, 0.25, 0.5, 1.01], labels=HABIT_COLUMNS).astype(object)
    g = train.groupby([habit.rename("h"), strength.rename("s")]).agg(rate=("label", "mean"), n=("label", "size"), who=("customer_id", "nunique"))
    ok = (g["n"] >= MIN_CELL_ROWS) & (g["who"] >= MIN_HOUSEHOLDS)
    at = lambda r, c, k: g.at[(r, c), k] if (r, c) in g.index else 0
    return {"rows": HABIT_ROWS, "columns": HABIT_COLUMNS,
            "rate": [[_num(at(r, c, "rate"), 4) if (r, c) in g.index and ok[(r, c)] else None for c in HABIT_COLUMNS] for r in HABIT_ROWS],
            "n": [[int(at(r, c, "n")) for c in HABIT_COLUMNS] for r in HABIT_ROWS]}


def signals_by_department(train: pd.DataFrame, home: dict, departments: list[str]) -> dict:
    """The same two patterns within one department's offers. None where a department had too few."""
    train = train.assign(band=history_band(train), home=train["target_commodity"].map(home))
    out = {}
    for d in departments:
        part = train[train["home"] == d]
        if len(part) < MIN_OFFERS_BY_DEPARTMENT:
            out[d] = None
            continue
        g = part.groupby("band").agg(rate=("label", "mean"), n=("label", "size"), who=("customer_id", "nunique"))
        ok = (g["n"] >= MIN_CELL_ROWS) & (g["who"] >= MIN_HOUSEHOLDS)
        out[d] = {"training": {"rows": int(len(part)), "base_rate": _num(part["label"].mean(), 5), "categories": int(part["target_commodity"].nunique())},
                  "history": [{"rate": _num(g.at[k, "rate"], 5) if k in g.index and ok[k] else None, "n": int(g.at[k, "n"]) if k in g.index else 0} for k, _ in HISTORY],
                  "habit": {k: v for k, v in habit_grid(part).items() if k in ("rate", "n")}}
    return out


def signals(train: pd.DataFrame, home: dict) -> dict:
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
            "key": key, "department": home.get(key), "name": CATEGORIES[key], "n": int(c["n"]), "rate": _num(c["rate"], 4), "habit": _num(c["habit"], 4),
            "by_history": [_num(mine.at[k, "rate"], 4) if k in mine.index else None for k in keys],
            "n_by_history": [int(mine.at[k, "n"]) if k in mine.index else 0 for k in keys]})
    return {
        "training": {"rows": int(len(train)), "base_rate": _num(train["label"].mean(), 5)},
        "history": [{"key": k, "name": n, "rate": _num(overall.at[k, "mean"], 5), "n": int(overall.at[k, "size"])} for k, n in HISTORY],
        "categories": categories,
        "habit_grid": habit_grid(train),
    }


# ---------------------------------------------------------------- the scorecard
def scorecard(part: pd.DataFrame) -> dict:
    """The KPIs of the Power BI report and the KPI document, for the store or one department. Discounts are negative in the source."""
    store_cut, coupon, match = (-float(part[k].sum()) for k in ("store_discount", "coupon_discount", "match_discount"))
    given = store_cut + coupon + match
    shelf_value = float(part["sales"].sum()) + store_cut + match      # the source's sales still include what a coupon paid
    between = lambda first, last: part[part["day"].between(first, last)]
    now, before = (between(YEAR_ON_YEAR[0] - back, YEAR_ON_YEAR[1] - back)["sales"].sum() for back in (0, 364))
    steady, weeks = between(*STEADY_DAYS), (STEADY_DAYS[1] - STEADY_DAYS[0] + 1) / 7
    visits = part[["household", "day"]].drop_duplicates().sort_values(["household", "day"])
    last = part.groupby("household")["day"].max()
    return {"sales_per_week": _num(steady["sales"].sum() / weeks, 0), "sales_year": _num(between(LAST_DAY - 364, LAST_DAY)["sales"].sum(), 0),
            "growth": _num(now / before - 1 if before else None, 4), "shelf_value": _num(shelf_value, 0), "discount": _num(given, 0),
            "discount_rate": _num(given / shelf_value, 4), "net": _num(shelf_value - given, 0),
            "trips_per_week": _num(steady["basket"].nunique() / max(steady["household"].nunique(), 1) / weeks, 2),
            "days_between": _num(visits.groupby("household")["day"].diff().median(), 0),
            "households": int(len(last)), "active": int((last > LAST_DAY - ACTIVE_DAYS).sum()),
            "own_brand_households": int(part.loc[part["own_brand"] & (part["sales"] > 0), "household"].nunique())}


def store(tx: pd.DataFrame) -> dict:
    """What only makes sense for the whole store."""
    rest = tx[tx["department"] != "KIOSK-GAS"]
    days = tx.groupby("household")["day"].agg(["min", "max"])
    return {"own_brand_share_without_fuel": _num(rest.loc[rest["own_brand"], "sales"].sum() / rest["sales"].sum(), 5),
            "tenure_months": _num(((days["max"] - days["min"]) / (365.25 / 12)).mean(), 1)}


def coupons(mailed: pd.DataFrame, used: pd.DataFrame, before: pd.Series) -> dict:
    """How many mailings had a coupon used. A mailing is one household in one campaign. The halves are the households
    that had spent less and more than the middle one before the first campaign (`before`: that spend by household)."""
    m = mailed.merge(used[["household", "campaign"]].drop_duplicates().assign(used=1), how="left", on=["household", "campaign"]).fillna({"used": 0})
    m["bigger"] = m["household"].map(before.rank(method="first") > len(before) / 2)
    few = lambda g: g.loc[g["used"] == 1, "household"].nunique() < MIN_HOUSEHOLDS
    count = lambda g, hide: {"mailings": int(len(g)), "used": None if hide else int(g["used"].sum())}
    types = []
    for name, g in m.groupby("type"):
        halves = {"smaller": g[~g["bigger"]], "bigger": g[g["bigger"]]}
        hide = any(few(h) for h in halves.values())       # one half alone would give the other away by subtraction
        types.append({"type": str(name), "campaigns": int(g["campaign"].nunique()), **count(g, few(g)), **{k: count(h, hide) for k, h in halves.items()}})
    return {"mailings": int(len(m)), "used": int(m["used"].sum()), "reached": int(m["household"].nunique()),
            "users": int(m.loc[m["used"] == 1, "household"].nunique()), "types": types}


# ---------------------------------------------------------------- campaigns
def exposure(part: pd.DataFrame, exposed: set, everyone: pd.Index) -> dict:
    """What households had spent before any campaign: those that later got one, and those that never did."""
    before = part[part["day"] < FIRST_CAMPAIGN_DAY].groupby("household")["sales"].sum().reindex(everyone, fill_value=0)
    mine = part["household"].isin(exposed)
    width = _step(before.quantile(0.9) * 2)          # about ten bands, the last one open
    edges = np.arange(0, 11) * width
    out = {}
    for key, members, lines in (("never", ~before.index.isin(exposed), ~mine), ("exposed", before.index.isin(exposed), mine)):
        own = part[lines]
        out[key] = {"households": int(members.sum()), "bought": _num((before[members] > 0).mean(), 4), "spend": _quantiles(before[members]),
                    "own_brand_share": _num(own.loc[own["own_brand"], "sales"].sum() / own["sales"].sum(), 4)}
        # a band of its own for nothing at all, then equal bands: how the group's households are spread over them
        n = np.histogram(before[members & (before > 0)], bins=[*edges[:-1], np.inf])[0]
        out[key]["bands"] = [None if v < MIN_HOUSEHOLDS else _num(v / members.sum(), 4) for v in [int((before[members] <= 0).sum()), *n]]
    return {**out, "band_edges": [_num(e, 0) for e in edges[:-1]]}


def redemption(used: pd.DataFrame) -> dict | None:
    """How long after a campaign starts its coupons are used. None where too few were."""
    if len(used) < 50 or used["household"].nunique() < MIN_HOUSEHOLDS:
        return None
    lag = used["day"] - used["start"]
    return {**histogram(lag.clip(lower=0), 4, 56, used["household"]), "median_days": _num(lag.median(), 0), "households": int(used["household"].nunique())}


def redeemers(used: pd.DataFrame, departments: list[str]) -> dict:
    """Households that used a coupon of this campaign, in all and by the department the coupon is for."""
    n = {"ALL": used["household"].nunique(), **{d: used.loc[used["department"] == d, "household"].nunique() for d in departments}}
    return {k: int(v) if v >= MIN_HOUSEHOLDS else 0 if v == 0 else None for k, v in n.items()}


def one_department(part: pd.DataFrame, key: str, exposed: set, everyone: pd.Index, redemptions: pd.DataFrame, open_days: pd.Index, last_day: int, signals: dict | None) -> dict:
    """Every chart of the page once more, for one department. Its weeks and hours are in `weekly` and `clock`."""
    g = part.groupby("day").agg(sales=("sales", "sum"), households=("household", "nunique")).reindex(range(1, last_day + 1))
    shown = g["sales"].where(g["households"] >= MIN_HOUSEHOLDS)
    # the month's shape averages about twenty days a point, so it may use the thin ones that are not shown by themselves
    return {"calendar": _weeks([_num(v, 0) for v in shown]), "month": month_days(g["sales"].fillna(0).loc[open_days]), "distributions": distributions(part),
            "concentration": concentration(part.groupby("household")["sales"].sum()),
            "groups": groups(part, exposed, set(redemptions["household"])), "shelf": shelf(part, key),
            "exposure": exposure(part, exposed, everyone), "redemption": redemption(redemptions[redemptions["department"] == key]), "signals": signals, "kpis": scorecard(part)}


def build(tx: pd.DataFrame, campaigns: pd.DataFrame, mailed: pd.DataFrame, redemptions: pd.DataFrame, train: pd.DataFrame) -> dict:
    """tx: household, basket, day, week, hour, department, category, sales, own_brand and three discounts (one row per receipt line).
    mailed: household, campaign, type (one row per household in a campaign)."""
    exposed = set(mailed["household"])
    last_day = int(tx["day"].max())
    spend = tx.groupby("household")["sales"].sum()
    total = float(tx["sales"].sum())
    by_weekday = tx.groupby(tx["day"].map({d: weekday(d) for d in tx["day"].unique()}))["sales"].sum()

    departments = []
    for key, name in DEPARTMENTS.items():
        part = tx[tx["department"] == key]
        departments.append({"key": key, "name": name, "sales": _num(part["sales"].sum(), 0), "baskets": int(part["basket"].nunique()), "discount_rate": scorecard(part)["discount_rate"],
                            "households": int(part["household"].nunique()),
                            "own_brand_share": _num(part.loc[part["own_brand"], "sales"].sum() / part["sales"].sum(), 4)})

    # a category belongs to the department that sells most of it
    home = tx.groupby(["category", "department"])["sales"].sum().reset_index().sort_values("sales").drop_duplicates("category", keep="last").set_index("category")["department"].to_dict()
    patterns = signals_by_department(train, home, FILTERS)
    cal = calendar(tx, last_day)
    steady = tx[tx["week"].between(*STEADY_WEEKS)]
    daily = steady.groupby("day")["sales"].sum().drop(cal["withheld_days"], errors="ignore")
    return {
        "privacy": {"min_households": MIN_HOUSEHOLDS, "min_offers": MIN_CELL_ROWS,
                    "note": f"Totals over many households. A cell that rests on fewer than {MIN_HOUSEHOLDS} households is left empty."},
        "calendar_note": "Dates and weekdays are inferred from the two Christmas and two Thanksgiving dips; the year is not known.",
        "totals": {"lines": int(len(tx)), "baskets": int(tx["basket"].nunique()), "households": int(len(spend)), "sales": _num(total, 0), "days": last_day,
                   "departments": int(tx["department"].nunique()), "own_brand_share": _num(tx.loc[tx["own_brand"], "sales"].sum() / total, 5),
                   "weekend_share": _num(by_weekday[["Sat", "Sun"]].sum() / total, 5)},
        "kpis": scorecard(tx),
        "store": store(tx),
        "coupons": coupons(mailed, redemptions, tx[tx["day"] < FIRST_CAMPAIGN_DAY].groupby("household")["sales"].sum().reindex(spend.index, fill_value=0)),
        "departments": sorted(departments, key=lambda d: -d["sales"]),
        "filters": FILTERS,
        "weekly": weekly(tx, FILTERS),
        "clock": clock(tx, FILTERS),
        "calendar": cal,
        "month_days": month_days(daily),
        "campaigns": [{"type": r.type, "start": int(r.start), "end": int(r.end), "households": int(r.households),
                       "redeemed": redeemers(redemptions[redemptions["campaign"] == r.Index], FILTERS)}
                      for r in campaigns.sort_values(["start", "end"]).itertuples()],
        "distributions": distributions(tx, fixed=True),
        "concentration": concentration(spend),
        "exposure": exposure(tx, exposed, spend.index),
        "redemption": redemption(redemptions),
        **signals(train, home),
        "groups": groups(tx, exposed, set(redemptions["household"])),
        "together": together(tx, FILTERS),
        "pairs": pairs(tx, FILTERS),
        "full_weeks": list(FULL_WEEKS),
        "by_department": {d: one_department(tx[tx["department"] == d], d, exposed, spend.index, redemptions, daily.index, last_day, patterns[d]) for d in FILTERS},
    }

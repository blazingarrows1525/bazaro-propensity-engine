"""The small tables behind the Power BI report (reports/powerbi/), made from the committed aggregates.

Reads only JSON that is already public in this repository, never a household row:
    reports/eda/eda_dashboard.json
    apps/web/src/data/generated/target_a.json, planner.json and target_b.json (SYNTHETIC)

Writes the same rows to two places:
    reports/powerbi/data/*.csv                                      to read and to check
    reports/powerbi/Bazaro.SemanticModel/definition/tables/*.tmdl   what the report loads
The rows sit inside the model because Power BI has no relative file paths: a report that read the CSV files would
open only on the computer it was made on. Everything else in the .tmdl files (types, formats, measures) is left alone.

Run:  python -I scripts/build_powerbi_tables.py      then press Refresh in Power BI Desktop and save
"""
from __future__ import annotations

import csv
import io
import json
import re
import sys
from bisect import bisect_right
from pathlib import Path

import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src"))
from bazaro.dashboard.data import budget_plan  # noqa: E402

SOURCES = {
    "eda": "reports/eda/eda_dashboard.json",
    "target_a": "apps/web/src/data/generated/target_a.json",
    "planner": "apps/web/src/data/generated/planner.json",
    "target_b": "apps/web/src/data/generated/target_b.json",
}
REPORT = ROOT / "reports/powerbi"
MODEL = REPORT / "Bazaro.SemanticModel/definition/tables"
M_TYPES = {"text": "text", "int": "Int64.Type", "number": "number"}

# Single numbers that belong to no other table: key, what it is, file, path inside the file.
HEADLINES = [
    ("days", "Days of sales data", "eda", "totals.days"),
    ("weekend_share", "Share of sales on Saturdays and Sundays", "eda", "totals.weekend_share"),
    ("steady_from", "First week after households finished joining the data", "eda", "clock.weeks.0"),
    ("steady_to", "Last full week", "eda", "clock.weeks.1"),
    ("first_five", "Sales index, days 1 to 5 of a month (average day = 100)", "eda", "month_days.first_five"),
    ("last_week", "Sales index, days 25 to 31 of a month (average day = 100)", "eda", "month_days.last_week"),
    ("redemption_days", "Median days from campaign start to coupon use", "eda", "redemption.median_days"),
    ("train_rate", "Own-brand purchase rate, training offers", "eda", "training.base_rate"),
    ("train_offers", "Training offers", "eda", "training.rows"),
    ("brief_lift", "Brief: lowest accepted lift of the best tenth", "target_a", "brief_targets.top_decile_lift"),
    ("brief_pr_auc", "Brief: lowest accepted PR-AUC, times the base rate", "target_a", "brief_targets.pr_auc_over_base_rate"),
    ("brief_ece", "Brief: highest accepted calibration error", "target_a", "brief_targets.ece"),
    ("left_out_categories", "Categories with too few purchases to rank alone", "planner", "offers.left_out.categories"),
    ("left_out_offers", "Offers in those categories", "planner", "offers.left_out.offers"),
    ("left_out_purchases", "Purchases in those categories", "planner", "offers.left_out.purchases"),
    ("min_purchases", "Purchases a category needs to be ranked alone", "planner", "offers.min_purchases"),
    ("b_joined_share", "SYNTHETIC: share of households that ever joined", "target_b", "membership.joined_share"),
    ("b_rows", "SYNTHETIC: label rows", "target_b", "labels.rows"),
    ("b_signups", "SYNTHETIC: label rows with a sign-up within 90 days", "target_b", "labels.positives"),
]

# The model's strongest signals in plain words (definitions: docs/features/FEATURE_DICTIONARY.md).
SIGNALS = {
    "cc_premium_lines_ever": "Own-brand items ever bought in the category",
    "cc_premium_recency_days": "Days since the last own-brand purchase in the category",
    "comm_premium_spend_share_365": "Own-brand share of the category's sales, all households",
    "comm_n_buyers_365": "Households that buy the category",
    "cc_premium_line_share_ever": "Own-brand share of items ever bought in the category",
    "cc_recency_days": "Days since the last purchase in the category",
    "cc_premium_spend_share_365": "Own-brand share of spend in the category, last year",
    "cust_premium_lines_90": "Own-brand items bought in any category, last 90 days",
    "cc_spend_365": "Spend in the category, last year",
    "cc_premium_spend_365": "Own-brand spend in the category, last year",
}


def at(doc: dict, path: str):
    """The value at a dotted path, e.g. "clock.weeks.0"."""
    for step in path.split("."):
        doc = doc[int(step)] if isinstance(doc, list) else doc[step]
    return doc


def read_sources() -> dict[str, dict]:
    return {k: json.loads((ROOT / p).read_text(encoding="utf-8")) for k, p in SOURCES.items()}


def tables(docs: dict[str, dict]) -> dict[str, tuple[dict[str, str], list[tuple]]]:
    """Table name -> ({column: type}, rows). A None is a cell the source withholds (fewer than 10 households)."""
    eda, a, planner, b = (docs[k] for k in ("eda", "target_a", "planner", "target_b"))
    out: dict[str, tuple[dict[str, str], list[tuple]]] = {}

    def add(name: str, columns: dict[str, str], rows) -> None:
        out[name] = (columns, [tuple(r) for r in rows])

    add("Headline", {"Key": "text", "What it is": "text", "Value": "number", "Source": "text"},
        [(k, what, at(docs[doc], path), f"{SOURCES[doc]}: {path}") for k, what, doc, path in HEADLINES])

    # ---- 1. sales and shopping patterns
    t = eda["totals"]
    listed = [d for d in eda["departments"] if d["key"] in eda["filters"]]
    add("Department", {"Department key": "text", "Department": "text", "Position": "int", "Sales": "int", "Baskets": "int",
                       "Households": "int", "Own-brand share": "number"},
        [("ALL", "All departments", 0, t["sales"], t["baskets"], t["households"], t["own_brand_share"])]
        + [(d["key"], d["name"], i, d["sales"], d["baskets"], d["households"], d["own_brand_share"]) for i, d in enumerate(listed, 1)])
    w = eda["weekly"]
    add("Weekly sales", {"Department key": "text", "Week": "int", "First day": "int", "Sales": "int", "Baskets": "int",
                         "Households": "int", "Own-brand share": "number"},
        [(key, week, start, *(v[m][i] for m in ("sales", "baskets", "households", "own_brand_share")))
         for key, v in w["by_department"].items() for i, (week, start) in enumerate(zip(w["weeks"], w["starts"]))])
    c = eda["clock"]
    add("Shopping hour", {"Department key": "text", "Weekday": "text", "Weekday position": "int", "Hour": "int", "Sales": "number", "Baskets": "number"},
        [(key, day, r + 1, h, v["sales"][r][h], v["baskets"][r][h])
         for key, v in c["by_department"].items() for r, day in enumerate(c["weekdays"]) for h in range(24)])
    m = eda["month_days"]
    add("Day of month", {"Day": "int", "Index": "number", "Low": "number", "High": "number", "Days averaged": "int"},
        [(i + 1, *(m[k][i] for k in ("index", "low", "high", "days"))) for i in range(31)])
    add("Holiday", {"Day": "int", "Week": "int", "Holiday": "text"},
        [(h["day"], w["weeks"][bisect_right(w["starts"], h["day"]) - 1], h["name"]) for h in eda["calendar"]["holidays"]])

    # ---- 2. campaigns and own-brand uptake
    add("Campaign", {"Campaign": "int", "Type": "text", "Start day": "int", "End day": "int", "Days": "int", "Households": "int"},
        [(i, x["type"].replace("Type", "Type "), x["start"], x["end"], x["end"] - x["start"] + 1, x["households"])
         for i, x in enumerate(eda["campaigns"], 1)])
    add("Campaign group", {"Group": "text", "Households": "int", "Median earlier spend": "number", "Middle half from": "number",
                           "Middle half to": "number", "Own-brand share": "number"},
        [(name, g["households"], g["spend"]["median"], g["spend"]["p25"], g["spend"]["p75"], g["own_brand_share"])
         for name, g in (("Got a campaign", eda["exposure"]["exposed"]), ("Never got one", eda["exposure"]["never"]))])
    edges, last = eda["redemption"]["edges"], len(eda["redemption"]["edges"]) - 1
    add("Coupon use", {"From day": "int", "Days since the start": "text", "Coupons used": "int"},
        [(e, f"{e} to {edges[i + 1] - 1}" if i < last else f"{e} or more", n) for i, (e, n) in enumerate(zip(edges, eda["redemption"]["counts"]))])
    add("Last purchase", {"Position": "int", "Last own-brand purchase": "text", "Purchase rate": "number", "Offers": "int"},
        [(i, h["name"], h["rate"], h["n"]) for i, h in enumerate(eda["history"], 1)])
    add("Category", {"Category": "text", "Purchase rate": "number", "Bought it before": "number", "Offers": "int"},
        [(x["name"], x["rate"], x["habit"], x["n"]) for x in eda["categories"]])

    # ---- 3. Target A: how good is the list?
    metrics = ("n", "positives", "base_rate", "pr_auc", "pr_auc_over_base_rate", "roc_auc", "top_decile_lift", "ece")
    scores = {"PR-AUC": "number", "PR-AUC multiple": "number", "ROC-AUC": "number", "Lift": "number", "Calibration error": "number"}
    add("Target A model", {"Position": "int", "Model": "text", "Offers": "int", "Purchases": "int", "Purchase rate": "number", **scores},
        [(i, x["display"], *(x[k] for k in metrics)) for i, x in enumerate(a["models_test"], 1)])
    add("Target A tenth", {"Tenth": "int", "Offers": "int", "Purchases": "int", "Purchase rate": "number", "Lift": "number", "Reached so far": "number"},
        [tuple(x[k] for k in ("decile", "n", "positives", "positive_rate", "lift", "cum_capture")) for x in a["deciles"]])
    add("Target A calibration", {"Score from": "number", "Score to": "number", "Offers": "int", "Predicted": "number", "Observed": "number"},
        [tuple(x[k] for k in ("lo", "hi", "n", "mean_predicted", "observed_rate")) for x in a["reliability"]])
    add("Target A over time", {"Day": "int", "Model": "text", "Offers": "int", "Purchase rate": "number", "PR-AUC multiple": "number",
                               "Lift": "number", "Calibration error": "number"},
        [(x["origin"], {"logistic": "Logistic regression"}.get(x["model"], x["model"]),
          *(x[k] for k in ("eval_rows", "base_rate", "pr_auc_over_base_rate", "top_decile_lift", "ece"))) for x in a["rolling"]])
    add("Target A signal", {"Position": "int", "Signal": "text", "Feature": "text", "Share of influence": "number"},
        [(i, SIGNALS[x["feature"]], x["feature"], x["share"]) for i, x in enumerate(a["shap_top"], 1)])

    # ---- 4. the campaign planner
    everything, cats = planner["totals"], planner["offers"]["categories"]
    add("Offer", {"Offer key": "text", "Offer": "text", "Position": "int", "Offers": "int", "Purchases": "int", "Purchase rate": "number",
                  "Lift of the best tenth": "number"},
        [("ALL", "All offers", 0, everything["offers"], everything["purchases"], everything["base_rate"], planner["curve"][9]["lift_vs_random"])]
        + [(x["key"], x["display"], i, x["offers"], x["purchases"], x["base_rate"], x["top_decile_lift"]) for i, x in enumerate(cats, 1)])
    curve = [("ALL", p["share_pct"], p["offers"], p["expected_purchases"]) for p in planner["curve"]]
    for x in cats:
        tenths = pd.DataFrame([(i, n, k) for i, (n, k) in enumerate(x["tenths"], 1)], columns=["decile", "n", "positives"])
        for pct in range(1, 101):
            p = budget_plan(tenths, pct / 100)
            curve.append((x["key"], pct, p["households"], round(p["expected_conversions"], 4)))
    add("Offer curve", {"Offer key": "text", "List length": "int", "Offers contacted": "int", "Purchases reached": "number"}, curve)

    # ---- 5. Target B: every name says SYNTHETIC
    add("Target B SYNTHETIC model", {"Position": "int", "Model": "text", "Rows": "int", "Sign-ups": "int", "Sign-up rate": "number", **scores,
                                     "Lift from": "number", "Lift to": "number"},
        [(i, x["display"][0].upper() + x["display"][1:], *(x["test"][k] for k in metrics), *(x["top_decile_lift_95ci"] or (None, None))) for i, x in enumerate(b["results"], 1)])
    add("Target B SYNTHETIC sign-ups", {"Position": "int", "Days": "text", "Sign-ups": "int"},
        [(i, x["period"].removeprefix("days ").replace("-", " to "), x["signups"]) for i, x in enumerate(b["membership"]["signups_by_period"], 1)])
    add("Target B SYNTHETIC scoring day", {"Scoring day": "int", "Eligible non-members": "int", "Sign-ups within 90 days": "int", "Sign-up rate": "number"},
        [tuple(x[k] for k in ("scoring_day", "eligible_non_members", "positives", "rate")) for x in b["labels"]["by_scoring_day"]])
    quarters = ("Lowest", "Second", "Third", "Highest")
    add("Target B SYNTHETIC group", {"Households ranked by": "text", "Position": "int", "Quarter": "text", "Joined share": "number"},
        [(by, i + 1, quarters[i], v) for by, key in (("Spend", "spend"), ("Baskets", "basket"))
         for i, v in enumerate(b["behaviour_check"][f"join_rate_by_programme_{key}_quartile"].values())])
    parts = {"transactions": "Transactions", "household_ids": "Households", "campaign_exposures": "Campaign exposures", "features": "Features",
             "membership_offers": "Membership offers", "membership_events": "Sign-ups and cancellations", "target_b_labels": "Target B labels"}
    add("Target B SYNTHETIC source", {"Position": "int", "Part": "text", "Real or simulated": "text"},
        [(i, name, "SYNTHETIC" if b["provenance"][key].startswith("SYNTHETIC") else "Real") for i, (key, name) in enumerate(parts.items(), 1)])
    return out


# ---------------------------------------------------------------- the two copies
def csv_name(table: str) -> str:
    return "_".join(w if w.isupper() and len(w) > 1 else w.lower() for w in re.split(r"[ -]", table)) + ".csv"


def as_csv(columns: dict[str, str], rows: list[tuple]) -> str:
    buf = io.StringIO()
    csv.writer(buf, lineterminator="\n").writerows([columns, *rows])
    return buf.getvalue()


def as_m(columns: dict[str, str], rows: list[tuple]) -> str:
    """The Power Query expression that holds the rows, indented the way Power BI Desktop stores it."""
    def cell(v) -> str:
        return "null" if v is None else '"' + v.replace('"', '""') + '"' if isinstance(v, str) else json.dumps(v)

    types = ", ".join(f'#"{c}" = {M_TYPES[t]}' for c, t in columns.items())
    lines = ["let", "    Source = #table(", f"        type table [{types}],", "        {",
             *(f"            {{{', '.join(map(cell, r))}}}{',' if i < len(rows) else ''}" for i, r in enumerate(rows, 1)),
             "        }", "    )", "in", "    Source"]
    return "\n".join("\t\t\t\t" + ln for ln in lines)


EXPRESSION = re.compile(r"\t\t\t\tlet\n.*?\n\t\t\t\tin\n\t\t\t\t    Source", re.S)


def outputs(docs: dict[str, dict]) -> dict[Path, str]:
    """Every file this script writes, with its full new content."""
    files = {}
    for name, (columns, rows) in tables(docs).items():
        files[REPORT / "data" / csv_name(name)] = as_csv(columns, rows)
        path = MODEL / f"{name}.tmdl"
        text, n = EXPRESSION.subn(lambda _: as_m(columns, rows), path.read_text(encoding="utf-8"))
        if n != 1:
            raise ValueError(f"{path.name}: expected one table expression, found {n}")
        files[path] = text
    return files


def main() -> int:
    files = outputs(read_sources())
    (REPORT / "data").mkdir(parents=True, exist_ok=True)
    changed = 0
    for path, text in files.items():
        if not path.exists() or path.read_text(encoding="utf-8") != text:
            path.write_text(text, encoding="utf-8", newline="\n")
            changed += 1
    print(f"{len(files) // 2} tables, {changed} of {len(files)} files changed")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

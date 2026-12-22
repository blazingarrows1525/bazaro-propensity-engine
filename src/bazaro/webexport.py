"""Allowlisted aggregate export for the Next.js frontend (apps/web).

The frontend never reads reports/ directly. This module copies an explicit allowlist of
aggregate fields from the committed reports into versioned JSON documents under
apps/web/src/data/generated/, and `validate_export` refuses anything that looks like row-level or
private data. Calculations are reused from the Python code (`budget_plan`, `rolling_frame`,
`segment_frame`, the API's ScoringModel); nothing is re-implemented in TypeScript.

Run:  docker compose --profile tools run --rm pipeline python -I scripts/export_web_data.py
"""
from __future__ import annotations

import json
import re
import shutil
from datetime import datetime, timezone
from pathlib import Path

import pandas as pd

from bazaro.dashboard.data import BRIEF_TARGETS, budget_plan, rolling_frame, segment_frame
from bazaro.eda_cube import CATEGORIES
from bazaro.models import manifest as mf

ROOT = Path(__file__).resolve().parents[2]
SCHEMA_VERSION = 1
OUT_DIR = ROOT / "apps/web/src/data/generated"
FIG_DIR = OUT_DIR / "figures"   # imported by the page; withheld builds alias it to a stub
FIGURES = {"04_shap_beeswarm.png": "shap_beeswarm_target_a.png"}   # aggregate plots only

DEMO_VECTOR_LABEL = "Demo feature vector — aggregate medians, not a real household"
SYNTHETIC_BANNER = ("SYNTHETIC. Target B membership events and labels are simulated on real dunnhumby households. "
                    "These results show that the pipeline learns the simulated process; they are not evidence "
                    "about real membership signups.")

# ------------------------------------------------------------------ privacy validator
FORBIDDEN_KEYS = {
    "customer_id", "household_key", "household_id", "observation_id", "campaign_id", "basket_id",
    "txn_line_id", "product_id", "coupon_upc", "signup_day", "cancel_day", "first_eligible_day",
    "signup_check_day", "label", "email", "phone", "first_name", "last_name", "full_name", "address",
    "token", "access_token", "api_key", "password", "secret", "db_path", "parquet_dir",
}
PATH_PATTERNS = [
    re.compile(r"^[A-Za-z]:[\\/]"),                                     # C:\ or C:/
    re.compile(r"(^|[\s\"'(])/(home|Users|app|mnt|tmp|var|etc|root|opt)/"),
    re.compile(r"\\\\"),                                                 # UNC or escaped backslashes
    re.compile(r"\.(joblib|pkl|pickle|parquet|db|sqlite|csv)\b", re.I),
    re.compile(r"artifacts/models|data/(raw|processed|interim|synthetic)"),
    re.compile(r"[\w.+-]+@[\w-]+\.[\w.]+"),                              # e-mail addresses
]
MAX_LIST = 150
FEATURE_ROW_MIN_KEYS = 8
ALLOWED_FEATURE_ROW_PATHS = (re.compile(r"^features\.json:demo_vectors\.(target_a|target_b)\.values$"),)


class ExportPrivacyError(ValueError):
    pass


def _feature_names() -> set:
    f = ROOT / "reports/features/feature_report.json"
    names = {x["feature"] for x in json.loads(f.read_text(encoding="utf-8"))["features"]} if f.exists() else set()
    b = ROOT / "reports/synthetic/target_b_build_report.json"
    if b.exists():
        names |= set(json.loads(b.read_text(encoding="utf-8"))["features"]["columns"])
    return names


def validate_export(docs: dict[str, dict], feature_names: set | None = None) -> None:
    """Raise ExportPrivacyError on any forbidden key, path-like string, oversized list or feature row."""
    feats = feature_names if feature_names is not None else _feature_names()

    def walk(x, where):
        if isinstance(x, dict):
            hits = [k for k in x if isinstance(k, str) and k in feats and not isinstance(x[k], (dict, list))]
            if len(hits) >= FEATURE_ROW_MIN_KEYS and not any(p.match(where) for p in ALLOWED_FEATURE_ROW_PATHS):
                raise ExportPrivacyError(f"{where}: looks like a feature row ({len(hits)} feature keys)")
            for k, v in x.items():
                if str(k).lower() in FORBIDDEN_KEYS:
                    raise ExportPrivacyError(f"{where}: forbidden key {k!r}")
                walk(v, f"{where}{k}" if where.endswith(":") else f"{where}.{k}")
        elif isinstance(x, list):
            if len(x) > MAX_LIST:
                raise ExportPrivacyError(f"{where}: list of {len(x)} items exceeds {MAX_LIST} (row-level data?)")
            for i, v in enumerate(x):
                walk(v, f"{where}[{i}]")
        elif isinstance(x, str):
            for p in PATH_PATTERNS:
                if p.search(x):
                    raise ExportPrivacyError(f"{where}: string looks like a path or private value: {x[:60]!r}")
        elif isinstance(x, float) and (x != x or x in (float("inf"), float("-inf"))):
            raise ExportPrivacyError(f"{where}: NaN/Infinity is not a valid exported value")

    for name, doc in docs.items():
        walk(doc, f"{name}:")


# ------------------------------------------------------------------ helpers
def _j(rel: str):
    p = ROOT / rel
    return json.loads(p.read_text(encoding="utf-8")) if p.exists() else None


def _r(v, nd=5):
    if v is None:
        return None
    if isinstance(v, float):
        if v != v:
            return None
        return round(v, nd)
    return v


def _metrics(m: dict | None, keys=("n", "positives", "base_rate", "pr_auc", "pr_auc_over_base_rate",
                                   "roc_auc", "top_decile_lift", "ece")) -> dict | None:
    if not m:
        return None
    return {k: _r(m.get(k)) for k in keys if k in m}


def _manifest_version(target: str) -> tuple[str | None, str]:
    m = mf.read_manifest(ROOT / "artifacts/models")
    e = (m or {}).get("models", {}).get(target)
    return (e["model_version"], "manifest") if e else (None, "not_supplied")


def _meta(sources, provenance, data_source, evaluation_period, target=None, definition_version=None, now=None):
    version, status = _manifest_version(target) if target else (None, "not_applicable")
    return {"schema_version": SCHEMA_VERSION, "generated_at": now, "source_reports": sources,
            "data_source": data_source, "provenance": provenance, "model_version": version,
            "model_version_status": status, "evaluation_period": evaluation_period,
            "definition_version": definition_version}


SEGMENT_NAMES = {"prior_premium_buyers": "Prior private-label buyers in the category",
                 "new_to_premium_in_commodity": "New to private label in the category",
                 "earliest_in_group_only": "Earliest exposure per household and category",
                 "campaign_TypeA": "TypeA campaigns", "campaign_TypeB": "TypeB campaigns"}
MODEL_NAMES = {"dummy_prior": "Dummy (prior rate)", "logistic_regression_calibrated": "Logistic regression (calibrated)",
               "lightgbm": "LightGBM (uncalibrated)", "lightgbm_calibrated": "LightGBM (calibrated)"}


# ------------------------------------------------------------------ documents
def target_a_doc(now):
    g, e, r = _j("reports/evaluation/gbm_report.json"), _j("reports/evaluation/model_evaluation.json"), \
        _j("reports/evaluation/rolling_origin_target_a.json")
    ls, p = _j("reports/evaluation/target_a_label_stats.json"), _j("reports/evaluation/premium_tier_sensitivity.json")
    split = {k: {kk: g["split"][k].get(kk) for kk in ("n", "positives", "base_rate", "min_cutoff", "max_cutoff",
                                                      "outcome_days", "n_campaigns")}
             for k in ("train", "valid", "test")}
    for k in split:
        split[k]["base_rate"] = _r(split[k]["base_rate"])
    purge = {k: {kk: g["purge"][k][kk] for kk in ("original_rows", "purged_rows", "retained_rows", "purged_positives")}
             for k in ("train", "valid")}
    models = [{"key": k, "display": MODEL_NAMES[k], **_metrics(v)} for k, v in g["comparison_test"].items()]
    segs = []
    for seg, disp in SEGMENT_NAMES.items():
        row = {"key": seg, "display": disp}
        for mk, short in (("logistic_regression_calibrated", "logistic"), ("lightgbm_calibrated", "lightgbm")):
            m = g["comparison_test_segments"][mk].get(seg)
            row[short] = _metrics(m, ("n", "base_rate", "pr_auc", "top_decile_lift", "ece"))
        segs.append(row)
    rf = rolling_frame(r)
    rolling = [{k: _r(v) for k, v in row.items()} for row in rf.to_dict(orient="records")]
    sf = segment_frame(r)
    rolling_segments = [{k: _r(v) for k, v in row.items()} for row in sf.to_dict(orient="records")]
    test_origin = max(r["origins"], key=lambda o: o["origin"])
    premium = []
    for key, v in p["results"].items():
        val = (v.get("validation") or {}).get("overall")
        premium.append({
            "key": key, "definition": v["definition"], "top_share": _r(v["top_share"], 4),
            "products_in_scope": v["products"]["products_in_scope"], "products_flagged": v["products"]["flagged_premium"],
            "unknown_product_share": _r(v["products"]["unknown_share"], 4),
            "unknown_purchase_line_share": _r(v["products"]["purchase_lines_in_scope_unknown_share"], 4),
            "rows": v["labels"]["rows"], "positives": v["labels"]["positives"], "base_rate": _r(v["labels"]["base_rate"], 4),
            "target_commodities": v["labels"]["target_commodities"], "campaigns": v["labels"]["campaigns"],
            "validation": _metrics(val, ("n", "positives", "base_rate", "pr_auc_over_base_rate", "top_decile_lift"))})
    return {
        "meta": _meta(["reports/evaluation/gbm_report.json", "reports/evaluation/model_evaluation.json",
                       "reports/evaluation/rolling_origin_target_a.json", "reports/evaluation/target_a_label_stats.json",
                       "reports/evaluation/premium_tier_sensitivity.json"],
                      "REAL", "dunnhumby The Complete Journey (US grocer, relative days 1-711, USD)",
                      f"test fold: exposure days {split['test']['min_cutoff']}-{split['test']['max_cutoff']}, "
                      f"outcomes through day {split['test']['outcome_days'][1]} (relative days)",
                      target="target_a", definition_version="label definition v2; premium definition A (private label)",
                      now=now),
        "definition": {
            "question": "Will the household buy a private-label product in the promoted category within 30 days of coupon exposure?",
            "window": "[C, C+30)", "window_note": "half-open: the exposure day C through day C+29",
            "grain": "household x campaign x promoted category",
            "outcome_proxy": "private-label outcome proxy (definition A: BRAND = Private)",
            "premium_status": "Private label is not the same as premium. Definition A is the official label until the owner and mentor choose a premium definition (decision D-23); price-based definitions B and C are sensitivity analyses on the validation fold.",
            "exposure_note": "Exposure is campaign-level: a household in a TypeA campaign may not have received every coupon counted.",
        },
        "label_stats": {"observations": ls["observations"], "positives": ls["positives"],
                        "base_rate": _r(ls["positive_base_rate"], 4), "unique_campaigns": ls["unique_campaigns"],
                        "unique_commodities": ls["unique_commodities"], "censored_excluded": ls["censored_excluded"],
                        "max_day": ls["max_day"],
                        "by_campaign_type": {k: {kk: _r(vv, 4) for kk, vv in v.items()} for k, v in ls["by_campaign_type"].items()}},
        "split": split, "purge": purge, "horizon_days": g["split"].get("horizon_days"),
        "lightgbm_trees": g["models"]["lightgbm"].get("best_iteration"),
        "brief_targets": BRIEF_TARGETS,
        "models_test": models,
        "deciles": [{k: _r(d[k]) for k in ("decile", "n", "positives", "positive_rate", "lift", "cum_capture", "mean_score")}
                    for d in e["decile_table"]],
        "reliability": [{k: _r(d[k]) for k in ("bin", "lo", "hi", "n", "mean_predicted", "observed_rate")}
                        for d in e["reliability_table"]],
        "pr_curve": e.get("pr_curve"),
        "segments": segs,
        "rolling_protocol": r["protocol"], "rolling": rolling, "rolling_segments": rolling_segments,
        "test_campaign_type_share": {k: _r(v, 4) for k, v in test_origin.get("eval_type_share", {}).items()},
        "premium": {"definition_version": p["definition_version"], "price_reference_days": p["price_reference_period"],
                    "protocol": p["protocol"], "rows": premium},
        "shap_top": e["shap"]["global_mean_abs_share"][:10],
        "shap_sample_rows": e["shap"]["sample_rows"],
    }


def planner_doc(now):
    e, r = _j("reports/evaluation/model_evaluation.json"), _j("reports/evaluation/rolling_origin_target_a.json")
    g = _j("reports/evaluation/gbm_report.json")
    o = _j("reports/evaluation/offers_by_category.json")
    dec = pd.DataFrame(e["decile_table"])
    curve = []
    for s in range(1, 101):
        b = budget_plan(dec, s / 100)
        curve.append({"share_pct": s, "offers": b["households"], "expected_purchases": round(b["expected_conversions"], 1),
                      "share_of_purchases": _r(b["share_of_conversions"], 5), "hit_rate": _r(b["hit_rate"], 5),
                      "random_purchases": round(b["random_conversions"], 1), "lift_vs_random": _r(b["lift_vs_random"], 4)})
    sf = segment_frame(r)
    waves = sf[(sf["model"] == "LightGBM") & sf["segment"].str.startswith("wave day")]
    seg = g["comparison_test_segments"]["lightgbm_calibrated"]
    return {
        "meta": _meta(["reports/evaluation/model_evaluation.json", "reports/evaluation/rolling_origin_target_a.json",
                       "reports/evaluation/gbm_report.json", "reports/evaluation/offers_by_category.json"], "REAL",
                      "dunnhumby The Complete Journey (US grocer, relative days, USD)",
                      "Target A test fold (exposure days 587-659); deciles of the calibrated LightGBM score",
                      target="target_a", now=now),
        "method": ("Offers are ranked by the calibrated LightGBM score on the test fold. Targeting the top share takes whole "
                   "deciles; inside a partly taken decile, offers are assumed to convert at that decile's observed rate. "
                   "Random targeting of the same number of offers converts at the overall base rate."),
        "caveat": ("Historical propensity scenario — not a causal estimate of coupon impact. Some customers would have "
                   "purchased without a coupon."),
        "totals": {"offers": int(dec["n"].sum()), "purchases": int(dec["positives"].sum()),
                   "base_rate": _r(float(dec["positives"].sum() / dec["n"].sum()), 5)},
        "curve": curve,
        "waves": [{"origin": int(w["origin"]), "wave": w["segment"].replace("wave day ", "day "), "n": int(w["n"]),
                   "base_rate": _r(w["base_rate"], 4), "top_decile_lift": _r(w["top_decile_lift"], 3)}
                  for _, w in waves.iterrows()],
        "buyer_segments": [{"key": k, "display": SEGMENT_NAMES[k], **_metrics(seg[k], ("n", "base_rate", "top_decile_lift"))}
                           for k in ("prior_premium_buyers", "new_to_premium_in_commodity")],
        # one table per offered category; the web app turns ten steps into a curve by the same rule as budget_plan
        "offers": {"min_purchases": o["rules"]["min_purchases"], "left_out": o["left_out"], "categories": [
            {"key": c["key"], "display": CATEGORIES[c["key"]], **{k: c[k] for k in ("offers", "households", "purchases", "base_rate", "top_decile_lift")},
             "tenths": [[d["n"], d["positives"]] for d in c["deciles"]]} for c in o["categories"]]},
    }


def target_b_doc(now):
    b, bb = _j("reports/evaluation/target_b_report.json"), _j("reports/synthetic/target_b_build_report.json")
    results = []
    for name, v in b["results"].items():
        boot = v.get("bootstrap") or {}
        results.append({"display": name, "test": _metrics(v["test"]),
                        "one_row_per_household_lift": _r((v.get("one_row_per_household") or {}).get("top_decile_lift"), 4),
                        "pr_auc_95ci": boot.get("pr_auc_95ci"), "top_decile_lift_95ci": boot.get("top_decile_lift_95ci"),
                        "bootstrap_replicates": boot.get("replicates")})
    folds = {k: {kk: bb["split"][k][kk] for kk in ("rows", "positives", "base_rate", "unique_households",
                                                   "unique_positive_households", "scoring_days")}
             for k in ("train", "valid", "test")}
    coef = bb["generator"]["coefficients"]
    return {
        "meta": _meta(["reports/evaluation/target_b_report.json", "reports/synthetic/target_b_build_report.json"],
                      "SYNTHETIC", "SYNTHETIC membership events and labels on real dunnhumby households",
                      f"test fold: scoring days {', '.join(str(d) for d in folds['test']['scoring_days'])} (relative days)",
                      target="target_b", definition_version=f"generator v{bb['generator']['version']}", now=now),
        "banner": SYNTHETIC_BANNER,
        "provenance": bb["provenance"],
        "generator": {"version": bb["generator"]["version"], "seed": bb["generator"]["seed"],
                      "program": bb["generator"]["program"], "eligibility": bb["generator"]["eligibility"],
                      "offers": bb["generator"]["offers"],
                      "drivers": [{"driver": k, "coefficient": coef[k]} for k in
                                  ("log_spend_60", "baskets_60", "coupon_line_share_180", "premium_line_share_180",
                                   "recent_membership_offer")],
                      "hidden_taste_sd": coef["household_sd"], "intercept": coef["intercept"],
                      "launch_boost": coef["launch_boost"], "drive_window_days": [coef["drive_start_day"], coef["drive_end_day"]],
                      "drive_boost": coef["drive_boost"], "offer_window_days": coef["offer_window_days"]},
        "offers": {"offers_sent": bb["offers"]["offers_sent"], "households_offered": bb["offers"]["households_offered"],
                   "first_offer_day": bb["offers"]["offer_days"][0], "last_offer_day": bb["offers"]["offer_days"][-1],
                   "offer_rounds": len(bb["offers"]["offer_days"])},
        "membership": {"households": bb["membership"]["households"], "status_at_end": bb["membership"]["status_at_end"],
                       "joined_share": _r(bb["membership"]["joined_share"], 4),
                       "signups_by_period": [{"period": k.replace("days ", "days "), "signups": v}
                                             for k, v in bb["membership"]["signups_by_quarter_of_programme"].items()]},
        "behaviour_check": {k: v for k, v in bb["behaviour_check"].items()},
        "labels": {"horizon_days": bb["labels"]["horizon_days"], "rows": bb["labels"]["rows"],
                   "positives": bb["labels"]["positives"],
                   "by_scoring_day": [{"scoring_day": d["scoring_day"], "eligible_non_members": d["eligible_non_members"],
                                       "positives": d["positives"], "rate": d["rate"]} for d in bb["labels"]["by_scoring_day"]]},
        "folds": folds, "split_boundaries": bb["split"]["boundaries"],
        "results": results,
        "gain_share_top10": [{"feature": k, "share": _r(v, 4)} for k, v in list(b["lightgbm_gain_share_top15"].items())[:10]],
        "integrity_checks": [{"check": k, "passed": v["passed"], "violations": v["violations"], "detail": v.get("detail", "")}
                             for k, v in bb["integrity_checks"].items()],
        "leakage_audit": [{"cutoff": int(k), "rows": v["rows"], "invariant": v["invariant"]} for k, v in bb["leakage_audit"].items()],
        "n_features": bb["features"]["n_features"],
    }


def _demo_vectors(fr, b_columns):
    stats = {x["feature"]: x for x in fr["features"]}
    def vec(cols):
        out = {}
        for c in cols:
            s = stats.get(c)
            out[c] = None if (s is None or s["dtype"] == "string" or s.get("p50") is None) else _r(float(s["p50"]), 5)
        return out
    a_cols = [x["feature"] for x in fr["features"]]
    return {"label_text": DEMO_VECTOR_LABEL,
            "method": ("Each numeric feature is set to its median over the Target A observation population "
                       "(reports/features/feature_report.json). Categorical features and features without an aggregate "
                       "median are left unset, so the API scores them as missing or unknown and says so."),
            "provenance": "aggregate_medians",
            "target_a": {"values": vec(a_cols)}, "target_b": {"values": vec(b_columns)}}


def _dictionary():
    """Feature -> definition from docs/features/FEATURE_DICTIONARY.md (expands {90,365} patterns)."""
    p = ROOT / "docs/features/FEATURE_DICTIONARY.md"
    out = {}
    if not p.exists():
        return out
    for line in p.read_text(encoding="utf-8").splitlines():
        m = re.match(r"^\|\s*(`[^|]+)\|\s*(.+?)\s*\|\s*$", line)
        if not m:
            continue
        names, definition = re.findall(r"`([^`]+)`", m.group(1)), m.group(2)
        definition = re.sub(r"`([^`]+)`", r"\1", definition)
        definition = re.sub(r"\bNaN\b", "missing", definition)   # the dictionary's NaN means "missing"
        for n in names:
            for x in (re.sub(r"\{([^}]+)\}", lambda mm: v, n) for v in
                      (re.search(r"\{([^}]+)\}", n).group(1).split(",") if "{" in n else [None])):
                out[x if x else n] = definition
    # documented in prose rather than in a table (FEATURE_DICTIONARY.md section demo_, Target B assumptions doc)
    for i in range(1, 6):
        out.setdefault(f"demo_classification_{i}", f"anonymised household classification {i} (dataset's own groups, not age or income); missing for households without demographics")
    out.setdefault("demo_homeowner", "anonymised homeowner group; missing for households without demographics")
    out.setdefault("demo_kid_category", "anonymised children group; missing for households without demographics")
    out.setdefault("demo_has_demographics", "1 if the household has a demographics record (801 of 2,500 do)")
    out.setdefault("hist_exposed_last_30", "number of real campaigns that started in the 30 days before the scoring day (Target B feature)")
    return out


def features_doc(now):
    fr, bb = _j("reports/features/feature_report.json"), _j("reports/synthetic/target_b_build_report.json")
    defs = _dictionary()
    b_cols = bb["features"]["columns"]
    def row(f, s):
        return {"feature": f, "family": f.split("_")[0] if "_" in f else "other", "dtype": s["dtype"] if s else None,
                "definition": defs.get(f), "null_rate": _r(s.get("null_rate"), 4) if s else None,
                "min": _r(s.get("min")) if s else None, "p50": _r(s.get("p50")) if s else None,
                "max": _r(s.get("max")) if s else None}
    stats = {x["feature"]: x for x in fr["features"]}
    return {
        "meta": _meta(["reports/features/feature_report.json", "reports/synthetic/target_b_build_report.json",
                       "docs/features/FEATURE_DICTIONARY.md"], "REAL",
                      "aggregate feature statistics over the Target A observation population",
                      "feature build (all Target A observations)", now=now),
        "stats_population": "Target A observations (408,404 rows); used for both targets' demo vectors",
        "target_a": [row(x["feature"], x) for x in fr["features"]],
        "target_b": [row(c, stats.get(c)) for c in b_cols],
        "demo_vectors": _demo_vectors(fr, b_cols),
    }


def explainability_doc(now, demo_vectors):
    e, b = _j("reports/evaluation/model_evaluation.json"), _j("reports/evaluation/target_b_report.json")
    return {
        "meta": _meta(["reports/evaluation/model_evaluation.json", "reports/evaluation/target_b_report.json"], "REAL",
                      "dunnhumby The Complete Journey (US grocer)",
                      f"Target A test fold, {e['shap']['sample_rows']:,}-row random sample (seed {e['shap']['seed']})",
                      target="target_a", now=now),
        "semantics": ("TreeSHAP contributions are in the raw (uncalibrated) model's log-odds. A positive value raises the raw "
                      "score and a negative value lowers it. They are not percentage-point changes to the calibrated "
                      "probability, and they explain the model, not customer behaviour."),
        "global_target_a": e["shap"]["global_mean_abs_share"],
        "beeswarm_figure": "figures/shap_beeswarm_target_a.png",
        "target_b_gain_share": {"provenance": "SYNTHETIC",
                                "rows": [{"feature": k, "share": _r(v, 4)} for k, v in b["lightgbm_gain_share_top15"].items()]},
        "illustrative_example": _illustrative(demo_vectors),
    }


def _illustrative(demo_vectors):
    """Score the aggregate-median demo vector with the same code the API uses, if the bundle exists locally."""
    try:
        from bazaro.api.scoring import load_model
        model_dir = ROOT / "artifacts/models"
        m = load_model("target_a", model_dir, None, mf.read_manifest(model_dir))
    except Exception as exc:  # no bundle in a clean clone: say so instead of inventing an example
        return {"available": False, "reason": f"model bundle not available when the export ran ({type(exc).__name__})"}
    rec = {k: v for k, v in demo_vectors["target_a"]["values"].items()}
    res = m.score([rec], top_k=8)[0]
    return {"available": True, "input": DEMO_VECTOR_LABEL, "model_version": m.version,
            "probability": _r(res["probability"], 5), "raw_log_odds": _r(res["raw_log_odds"], 4),
            "base_log_odds": _r(res["base_log_odds"], 4),
            "reasons": [{"feature": x["feature"], "input_value": x["value"] if isinstance(x["value"], str) else _r(x["value"], 4),
                         "contribution_log_odds": _r(x["contribution_log_odds"], 4), "direction": x["direction"]}
                        for x in res["reasons"]],
            "n_missing_features": len(res["missing_features"])}


def data_quality_doc(now):
    c, fr, la = _j("reports/data_quality/cleaning_report.json"), _j("reports/features/feature_report.json"), \
        _j("reports/features/leakage_audit.json")
    tables = []
    for name, t in c["tables"].items():
        nulls = t.get("null_counts") or {}
        pk = t.get("pk")
        tables.append({"table": name, "rows": t.get("rows"), "columns": len(t.get("columns") or []),
                       "primary_key": " + ".join(pk) if isinstance(pk, list) else pk, "duplicate_keys": t.get("duplicate_pk"),
                       "null_cells": int(sum(v for v in nulls.values() if isinstance(v, (int, float))))})
    fam = {}
    for x in fr["features"]:
        fam.setdefault(x["feature"].split("_")[0], []).append(x["null_rate"])
    clean = lambda s: s.replace("\ufffd", "—")
    return {
        "meta": _meta(["reports/data_quality/cleaning_report.json", "reports/features/feature_report.json",
                       "reports/features/leakage_audit.json"], "REAL", c["source"],
                      "full dataset: relative days 1-711", now=now),
        "dataset": {"name": "dunnhumby The Complete Journey", "geography": "United States (grocery retailer)",
                    "currency": "USD", "days": "relative day indices 1-711 (no calendar dates)",
                    "licence_note": "Academic and classroom use; raw data is not redistributed."},
        "summary": c["summary"],
        "tables": tables,
        "checks": [{"check": x["check"], "passed": x["passed"], "detail": x.get("detail", "")} for x in c["checks"]],
        "observations": [{"observation": clean(o["observation"]), "count": o["count"], "pct": o["pct"], "note": clean(o["note"])}
                         for o in c["observations"]],
        "feature_missingness": {"no_history_rate": _r(fr["no_history_rate"], 4),
                                "no_commodity_history_rate": _r(fr["no_commodity_history_rate"], 4),
                                "by_family": [{"family": k, "features": len(v), "mean_null_rate": _r(sum(v) / len(v), 4),
                                               "max_null_rate": _r(max(v), 4)} for k, v in fam.items()],
                                "highest": sorted(({"feature": x["feature"], "null_rate": _r(x["null_rate"], 4)} for x in fr["features"]),
                                                  key=lambda d: -d["null_rate"])[:10]},
        "leakage_audit": {"method": la["method"], "cutoffs": la["cutoffs_checked"], "all_invariant": la["all_invariant"]},
    }


def eda_doc(now):
    """The interactive EDA: totals over many households, computed by scripts/build_eda_cube.py."""
    cube = _j("reports/eda/eda_dashboard.json")
    return {"meta": _meta(["reports/eda/eda_dashboard.json"], "REAL", "dunnhumby The Complete Journey (US grocer, relative days, USD)",
                          "days 1-711 (102 weeks); purchase signals use the training campaigns only", now=now), **cube}


def uplift_doc(now):
    u = _j("reports/uplift/uplift_report.json")
    if u is None:
        return None
    return {
        "meta": _meta(["reports/uplift/uplift_report.json"], "EXTERNAL STUDY",
                      "X5 RetailHero randomised SMS campaign (a different retailer; never joined to dunnhumby)",
                      f"held-out test split of {u['split']['test']:,} clients", now=now),
        "statement": "A separate retailer and a separate randomised experiment. It is not Bazaro campaign evidence and is not joined to the dunnhumby data.",
        "average_treatment_effect": u["test_average_treatment_effect"], "rates": u["test_rates"],
        "split": {k: u["split"][k] for k in ("train", "valid", "test")},
        "best_model": u["best_uplift_model"],
        "methods": [{"method": k, "uplift_at_30": _r(v["uplift_at_30"], 4), "uplift_at_30_95ci": v.get("uplift_at_30_95ci"),
                     "qini_auc": _r(v["qini_auc"], 5), "qini_auc_95ci": v.get("qini_auc_95ci")} for k, v in u["results"].items()],
        "scenario_per_10000": u["scenario_incremental_buyers_per_10000_clients"],
    }


def build_documents(now: str | None = None) -> dict[str, dict]:
    now = now or datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    feats = features_doc(now)
    docs = {"target_a.json": target_a_doc(now), "planner.json": planner_doc(now), "target_b.json": target_b_doc(now),
            "features.json": feats, "explainability.json": explainability_doc(now, feats["demo_vectors"]),
            "data_quality.json": data_quality_doc(now), "eda.json": eda_doc(now)}
    up = uplift_doc(now)
    if up:
        docs["uplift.json"] = up
    docs["index.json"] = {"meta": _meta(sorted(docs), "MIXED", "index of the aggregate export",
                                        "see each document", now=now),
                          "documents": {k: v["meta"]["provenance"] for k, v in docs.items()},
                          "models": {t: dict(zip(("version", "status"), _manifest_version(t))) for t in mf.MODEL_VERSIONS}}
    return docs


def export(out_dir: Path = OUT_DIR, fig_dir: Path | None = FIG_DIR, now: str | None = None) -> dict[str, dict]:
    docs = build_documents(now)
    validate_export(docs)
    out_dir.mkdir(parents=True, exist_ok=True)
    for name, doc in docs.items():
        layout = {"separators": (",", ":")} if name == "eda.json" else {"indent": 2}   # a cube of numbers, not prose
        (out_dir / name).write_text(json.dumps(doc, ensure_ascii=False, **layout) + "\n", encoding="utf-8")
    if fig_dir is not None:
        fig_dir.mkdir(parents=True, exist_ok=True)
        for src, dst in FIGURES.items():
            s = ROOT / "reports/figures/model" / src
            if s.exists():
                shutil.copyfile(s, fig_dir / dst)
    return docs

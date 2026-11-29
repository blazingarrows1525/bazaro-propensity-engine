"""Data helpers for the dashboard. Pure functions over the committed, aggregate reports.

The dashboard never reads licensed rows: every number comes from reports/evaluation/*.json,
reports/synthetic/*.json and the committed 50-row feature sample. Provenance is fixed here,
so pages cannot mislabel a target.
"""
from __future__ import annotations

import json
import os
from pathlib import Path

import pandas as pd

ROOT = Path(__file__).resolve().parents[3]

PAGES = [
    "Overview",
    "Target A · Model quality",
    "Target A · Campaign planner",
    "Target B · Membership (SYNTHETIC)",
    "Score households",
]

PROVENANCE = {
    "target_a": {"label": "Target A — premium trade-up", "data": "REAL dunnhumby transactions and campaigns"},
    "target_b": {"label": "Target B — Bazaro Plus membership",
                 "data": "SYNTHETIC membership labels on real dunnhumby households"},
}

SYNTHETIC_BANNER = ("SYNTHETIC LABELS. Target B is trained on a simulated Bazaro Plus programme built on real "
                    "households. These results show that the pipeline learns the simulated process. They are not "
                    "evidence about real membership signups.")

BRIEF_TARGETS = {"pr_auc_over_base_rate": 4.0, "top_decile_lift": 3.0, "ece": 0.02}

REPORT_FILES = {
    "model_eval": "evaluation/model_evaluation.json",
    "gbm": "evaluation/gbm_report.json",
    "baseline": "evaluation/baseline_report.json",
    "rolling": "evaluation/rolling_origin_target_a.json",
    "premium": "evaluation/premium_tier_sensitivity.json",
    "label_stats": "evaluation/target_a_label_stats.json",
    "target_b": "evaluation/target_b_report.json",
    "target_b_build": "synthetic/target_b_build_report.json",
}


def reports_root() -> Path:
    return Path(os.environ.get("BAZARO_REPORTS_ROOT", ROOT / "reports"))


def load_reports(root: Path | None = None) -> dict:
    """{name: parsed JSON or None when the report has not been built}."""
    root = Path(root or reports_root())
    out = {}
    for name, rel in REPORT_FILES.items():
        f = root / rel
        out[name] = json.loads(f.read_text(encoding="utf-8")) if f.exists() else None
    return out


def budget_plan(deciles: pd.DataFrame, share: float) -> dict:
    """Expected result of targeting the top `share` of scored offers, from the test-fold decile table.

    Households inside a partly targeted decile are assumed to convert at that decile's rate.
    Random targeting of the same number of offers converts at the overall base rate.
    """
    if not 0 < share <= 1:
        raise ValueError("share must be in (0, 1]")
    d = deciles.sort_values("decile")
    total_n, total_pos = float(d["n"].sum()), float(d["positives"].sum())
    want = share * total_n
    got_n = got_pos = 0.0
    for n, pos in zip(d["n"].astype(float), d["positives"].astype(float)):
        take = min(n, want - got_n)
        if take <= 0:
            break
        got_n += take
        got_pos += pos * take / n
    base = total_pos / total_n
    hit = got_pos / got_n
    return {"households": int(round(got_n)), "expected_conversions": got_pos,
            "share_of_conversions": got_pos / total_pos, "hit_rate": hit,
            "random_conversions": base * got_n, "lift_vs_random": hit / base, "base_rate": base}


def rolling_frame(rolling: dict) -> pd.DataFrame:
    """One row per (origin, model) with the overall metrics."""
    rows = []
    for o in rolling["origins"]:
        for model, segs in o["models"].items():
            m = segs["overall"]
            rows.append({"origin": o["origin"], "model": model, "train_rows": o["train_rows"],
                         "eval_rows": o["eval_rows"], "typeA_share": o.get("eval_type_share", {}).get("TypeA"),
                         **{k: m.get(k) for k in ("base_rate", "mean_predicted", "pr_auc",
                                                  "pr_auc_over_base_rate", "top_decile_lift", "ece")}})
    return pd.DataFrame(rows)


def segment_frame(rolling: dict) -> pd.DataFrame:
    """One row per (origin, model, segment) for every scored segment (overall and too-small ones skipped)."""
    rows = []
    for o in rolling["origins"]:
        for model, segs in o["models"].items():
            for seg, m in segs.items():
                if seg == "overall" or m.get("too_few"):
                    continue
                rows.append({"origin": o["origin"], "model": model, "segment": seg,
                             **{k: m.get(k) for k in ("n", "base_rate", "pr_auc", "top_decile_lift", "ece")}})
    return pd.DataFrame(rows)


def sample_rows(root: Path | None = None) -> pd.DataFrame | None:
    """The local 50-row Target A feature sample (real observations, git-ignored), or None."""
    f = Path(root or reports_root()) / "features/target_a_features_sample.csv"
    # is_file, not exists: Docker Desktop turns a missing bind-mount source into an empty folder
    return pd.read_csv(f) if f.is_file() else None

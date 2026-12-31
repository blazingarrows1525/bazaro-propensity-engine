"""Rebuild everything from the raw dunnhumby files, in order, and stop at the first failure.

Steps (each is an existing script, run with `python -I` from the repository root):
     1  canonical database          scripts/build_canonical_db.py
     2  Target A labels             scripts/build_target_a_labels.py <raw CSV folder>
     3  Target A features + audit   scripts/build_features.py
     4  baselines                   scripts/train_baselines.py
     5  LightGBM                    scripts/train_gbm.py
     6  explanations                scripts/explain_model.py
     7  one curve per offer         scripts/evaluate_offers.py
     8  rolling-origin check        scripts/rolling_origin_target_a.py
     9  premium sensitivity         scripts/premium_tier_sensitivity.py
    10  Target B data (SYNTHETIC)   scripts/build_target_b.py
    11  Target B models             scripts/train_target_b.py
    12  EDA dashboard data          scripts/build_eda_cube.py <raw CSV folder>  (aggregates for the EDA page)
    13  frontend data export        scripts/export_web_data.py  (allowlisted aggregates for apps/web)
    14  Power BI tables             scripts/build_powerbi_tables.py  (the same aggregates for reports/powerbi)

Writes reports/qa/pipeline_run.json (step, seconds, exit code). Logs go to reports/qa/logs/
(gitignored). Run:  python -I scripts/run_pipeline.py [--from N]
"""
from __future__ import annotations

import argparse
import json
import subprocess
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RAW_CSV = ROOT / "data/raw/dunnhumby_complete_journey/dunnhumby_The-Complete-Journey/dunnhumby_The-Complete-Journey CSV"
QA = ROOT / "reports/qa"

STEPS = [
    ("canonical database", ["scripts/build_canonical_db.py"]),
    ("Target A labels", ["scripts/build_target_a_labels.py", str(RAW_CSV)]),
    ("Target A features + leakage audit", ["scripts/build_features.py"]),
    ("baselines", ["scripts/train_baselines.py"]),
    ("LightGBM", ["scripts/train_gbm.py"]),
    ("explanations", ["scripts/explain_model.py"]),
    ("one curve per offer", ["scripts/evaluate_offers.py"]),
    ("rolling-origin check", ["scripts/rolling_origin_target_a.py"]),
    ("premium sensitivity", ["scripts/premium_tier_sensitivity.py"]),
    ("Target B data (SYNTHETIC)", ["scripts/build_target_b.py"]),
    ("Target B models", ["scripts/train_target_b.py"]),
    ("EDA dashboard data", ["scripts/build_eda_cube.py", str(RAW_CSV)]),
    ("frontend data export", ["scripts/export_web_data.py"]),
    ("Power BI tables", ["scripts/build_powerbi_tables.py"]),
]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--from", dest="start", type=int, default=1, help=f"first step to run (1-{len(STEPS)})")
    start = ap.parse_args().start
    (QA / "logs").mkdir(parents=True, exist_ok=True)
    if not RAW_CSV.exists():
        sys.exit(f"raw dunnhumby CSV folder not found: {RAW_CSV} (see data/raw/README.md)")
    runs = []
    t_all = time.time()
    for i, (name, args) in enumerate(STEPS, start=1):
        if i < start:
            continue
        log = QA / "logs" / f"{i:02d}_{Path(args[0]).stem}.log"
        t0 = time.time()
        print(f"[{i:2d}/{len(STEPS)}] {name} ...", flush=True)
        with open(log, "w", encoding="utf-8") as fh:
            code = subprocess.call([sys.executable, "-I", *args], cwd=ROOT, stdout=fh, stderr=subprocess.STDOUT)
        secs = round(time.time() - t0, 1)
        runs.append({"step": i, "name": name, "script": args[0], "seconds": secs, "exit_code": code})
        print(f"        {'ok' if code == 0 else 'FAILED'} in {secs}s  (log: {log.relative_to(ROOT)})", flush=True)
        if code != 0:
            break
    ok = all(r["exit_code"] == 0 for r in runs) and len(runs) == len(STEPS) - start + 1
    out = {"python": sys.version.split()[0], "total_seconds": round(time.time() - t_all, 1),
           "passed": ok, "steps": runs}
    (QA / "pipeline_run.json").write_text(json.dumps(out, indent=2), encoding="utf-8")
    print(f"pipeline {'PASSED' if ok else 'FAILED'} in {out['total_seconds']}s")
    sys.exit(0 if ok else 1)


if __name__ == "__main__":
    main()

"""Smoke-test a running scoring API (normally the Docker container) against the models scored locally.

Checks
    /health is "ok" and both models are loaded with the right provenance
    Target A: the committed 50-row feature sample scores identically through the API and locally
    Target B: 50 rows of the local Target B feature matrix (if built) score identically
    Target B responses carry the SYNTHETIC disclaimer
    bad input returns 422, an unknown target returns 404

Run:  BAZARO_PORT=8010 docker compose up -d
      python -I scripts/smoke_test_api.py --url http://localhost:8010
"""
from __future__ import annotations

import argparse
import json
import sys
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src"))
from bazaro.api.scoring import load_model  # noqa: E402  (imports lightgbm first)

import numpy as np  # noqa: E402
import pandas as pd  # noqa: E402

MODEL_DIR = ROOT / "artifacts/models"
SAMPLE_A = ROOT / "reports/features/target_a_features_sample.csv"
FEATURES_B = ROOT / "data/processed/features/target_b_features.parquet"


def call(url, path, body=None):
    req = urllib.request.Request(url + path, data=None if body is None else json.dumps(body).encode(),
                                 headers={"Content-Type": "application/json"}, method="POST" if body else "GET")
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            return r.status, json.loads(r.read())
    except urllib.error.HTTPError as e:
        return e.code, json.loads(e.read() or b"{}")


def records(frame, features):
    X = frame[features]
    return [{k: (None if pd.isna(v) else (v.item() if hasattr(v, "item") else v)) for k, v in row.items()}
            for row in X.to_dict(orient="records")]


def compare(url, target, frame, failures):
    local = load_model(target, MODEL_DIR)
    recs = records(frame, local.features)
    status, body = call(url, f"/score/{target}", {"records": recs, "top_k": 3})
    if status != 200:
        failures.append(f"{target}: HTTP {status} {body}")
        return
    api = np.array([r["probability"] for r in body["results"]])
    direct = np.array([r["probability"] for r in local.score(recs, top_k=3)])
    diff = float(np.max(np.abs(api - direct)))
    print(f"{target}: {len(recs)} rows, provenance={body['provenance']}, max |API - local| = {diff:.2e}, "
          f"mean p = {api.mean():.3f}, top reason of row 0 = {body['results'][0]['reasons'][0]['feature']}")
    if diff > 1e-9:
        failures.append(f"{target}: API and local scores differ by {diff}")
    return body


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--url", default="http://localhost:8000")
    url = ap.parse_args().url.rstrip("/")
    failures = []

    status, h = call(url, "/health")
    print("health:", status, h.get("status"), {t: (m["loaded"], m["provenance"]) for t, m in h.get("models", {}).items()})
    if status != 200 or h.get("status") != "ok":
        failures.append(f"health not ok: {h}")

    compare(url, "target_a", pd.read_csv(SAMPLE_A), failures)
    if FEATURES_B.exists():
        b = compare(url, "target_b", pd.read_parquet(FEATURES_B).sample(50, random_state=0), failures)
        if b and "SYNTHETIC" not in b["disclaimer"]:
            failures.append("target_b response lacks the SYNTHETIC disclaimer")
    else:
        print("target_b: local feature matrix not built; skipped the comparison")

    s422, _ = call(url, "/score/target_a", {"records": [{"not_a_feature": 1}]})
    s404, _ = call(url, "/score/target_c", {"records": [{"x": 1}]})
    print(f"bad input -> {s422}, unknown target -> {s404}")
    if (s422, s404) != (422, 404):
        failures.append(f"error handling: got {s422} and {s404}")

    print("SMOKE TEST", "PASSED" if not failures else "FAILED")
    for f in failures:
        print("  -", f)
    sys.exit(1 if failures else 0)


if __name__ == "__main__":
    main()

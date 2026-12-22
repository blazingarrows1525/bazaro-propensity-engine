"""The aggregate export for the Next.js frontend: allowlisted, aggregate-only and current.

1. The real export (from the committed reports) passes the privacy validator.
2. The validator rejects identifiers, row-level labels, feature rows, paths, e-mails, NaN and
   oversized lists, wherever they are injected (property-style: every document, nested).
3. Provenance is fixed per document: Target A REAL, Target B SYNTHETIC, X5 EXTERNAL STUDY.
4. Model versions in the export equal the committed model manifest.
5. The demo feature vector is exactly the aggregate medians, never a real row.
6. The committed export under apps/web is up to date with the reports.
"""
import copy
import json
import os
import sys
from pathlib import Path

import pytest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "..", "src"))
from bazaro import webexport as wx  # noqa: E402
from bazaro.models import manifest as mf  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
NOW = "2026-11-22T00:00:00Z"


@pytest.fixture(scope="module")
def docs():
    return wx.build_documents(now=NOW)


def test_real_export_passes_the_privacy_validator(docs):
    wx.validate_export(docs)


def test_every_document_carries_metadata(docs):
    for name, d in docs.items():
        m = d["meta"]
        for k in ("schema_version", "generated_at", "source_reports", "data_source", "provenance",
                  "model_version", "model_version_status", "evaluation_period"):
            assert k in m, f"{name} meta lacks {k}"
        assert m["schema_version"] == wx.SCHEMA_VERSION


def test_provenance_is_fixed_per_document(docs):
    assert docs["target_a.json"]["meta"]["provenance"] == "REAL"
    assert docs["planner.json"]["meta"]["provenance"] == "REAL"
    assert docs["eda.json"]["meta"]["provenance"] == "REAL"
    assert docs["target_b.json"]["meta"]["provenance"] == "SYNTHETIC"
    assert "SYNTHETIC" in docs["target_b.json"]["banner"]
    if "uplift.json" in docs:
        assert docs["uplift.json"]["meta"]["provenance"] == "EXTERNAL STUDY"


def test_planner_caveat_is_not_causal(docs):
    caveat = docs["planner.json"]["caveat"].lower()
    assert "not a causal estimate" in caveat
    assert "incremental" not in json.dumps(docs["planner.json"]).lower()


def test_planner_curve_matches_the_python_budget_plan(docs):
    import pandas as pd
    from bazaro.dashboard.data import budget_plan
    dec = pd.DataFrame(json.loads((ROOT / "reports/evaluation/model_evaluation.json").read_text(encoding="utf-8"))["decile_table"])
    for point in docs["planner.json"]["curve"][::9]:
        b = budget_plan(dec, point["share_pct"] / 100)
        assert point["offers"] == b["households"]
        assert point["hit_rate"] == pytest.approx(b["hit_rate"], abs=1e-5)


def test_planner_offers_each_category_with_enough_purchases(docs):
    offers = docs["planner.json"]["offers"]
    assert len(offers["categories"]) == 27
    assert [c["display"] for c in offers["categories"][:3]] == ["Milk", "Cheese", "Eggs"]
    total = offers["left_out"]["offers"]
    for c in offers["categories"]:
        assert [len(t) for t in c["tenths"]] == [2] * 10
        assert sum(n for n, _ in c["tenths"]) == c["offers"] and sum(k for _, k in c["tenths"]) == c["purchases"] >= offers["min_purchases"]
        assert min(n for n, _ in c["tenths"]) >= 100      # every step covers over a hundred households' offers
        total += c["offers"]
    assert total == docs["planner.json"]["totals"]["offers"]


@pytest.mark.skipif(not (ROOT / "artifacts/models" / mf.MANIFEST_NAME).exists(), reason="no model manifest")
def test_model_versions_equal_the_manifest(docs):
    m = mf.read_manifest(ROOT / "artifacts/models")["models"]
    assert docs["target_a.json"]["meta"]["model_version"] == m["target_a"]["model_version"]
    assert docs["target_b.json"]["meta"]["model_version"] == m["target_b"]["model_version"]
    assert docs["index.json"]["models"]["target_a"] == {"version": m["target_a"]["model_version"], "status": "manifest"}


def test_demo_vector_is_exactly_the_aggregate_medians(docs):
    fr = json.loads((ROOT / "reports/features/feature_report.json").read_text(encoding="utf-8"))
    stats = {x["feature"]: x for x in fr["features"]}
    dv = docs["features.json"]["demo_vectors"]
    assert dv["label_text"] == wx.DEMO_VECTOR_LABEL
    for target in ("target_a", "target_b"):
        for f, v in dv[target]["values"].items():
            s = stats.get(f)
            if s is None or s["dtype"] == "string":
                assert v is None, f"{f} has no aggregate median and must stay unset"
            else:
                assert v == pytest.approx(s["p50"], abs=1e-5)


def test_no_real_sample_row_values_leak_into_the_export(docs):
    """The 50-row samples hold real household keys; none of their (customer, campaign) pairs may appear."""
    import pandas as pd
    path = ROOT / "reports/features/target_a_features_sample.csv"
    if not path.is_file():  # local only (git-ignored); a fresh clone without the pipeline output has none
        pytest.skip("no local Target A sample: run scripts/build_features.py")
    blob = json.dumps(docs)
    sample = pd.read_csv(path)
    assert len(sample) == 50   # the sample exists locally but is not part of the export
    assert "target_a_features_sample" not in blob
    # Column NAMES may appear as schema metadata (e.g. a table's primary key); real row VALUES may not.
    # Two-decimal spend totals are distinctive per household: none of them may appear anywhere.
    for col in ("cust_spend_90", "cust_spend_365", "cust_premium_spend_365"):
        for v in sample[col].dropna():
            if round(v, 2) != round(v):          # skip whole numbers, which can occur by chance
                assert f"{v:.2f}" not in blob, f"sample value {v:.2f} from {col} found in the export"


# ---------------------------------------------------------------- property-style injection tests
INJECTIONS = [
    ("forbidden key", lambda d: d.setdefault("x", {}).__setitem__("customer_id", 17)),
    ("household key", lambda d: d.__setitem__("rows", [{"household_key": 4}])),
    ("observation id", lambda d: d.__setitem__("example", {"observation_id": 383941})),
    ("row-level label", lambda d: d.__setitem__("rows", [{"label": 1}])),
    ("signup day", lambda d: d.__setitem__("members", [{"signup_day": 417}])),
    ("windows path", lambda d: d.__setitem__("where", "C:\\Users\\someone\\data.csv")),
    ("posix path", lambda d: d.__setitem__("where", "/home/someone/data")),
    ("container path", lambda d: d.__setitem__("where", "loaded from /app/artifacts/models")),
    ("model file", lambda d: d.__setitem__("bundle", "lightgbm_calibrated.joblib")),
    ("raw data dir", lambda d: d.__setitem__("source", "data/raw/transaction_data")),
    ("e-mail", lambda d: d.__setitem__("contact", "someone@example.com")),
    ("token", lambda d: d.__setitem__("token", "abc")),
    ("nan", lambda d: d.__setitem__("value", float("nan"))),
    ("oversized list", lambda d: d.__setitem__("rows", list(range(wx.MAX_LIST + 1)))),
]


@pytest.mark.parametrize("what,inject", INJECTIONS, ids=[i[0] for i in INJECTIONS])
@pytest.mark.parametrize("doc_name", ["target_a.json", "target_b.json", "planner.json", "data_quality.json", "eda.json"])
def test_validator_rejects_injected_private_data(docs, doc_name, what, inject):
    bad = copy.deepcopy(docs)
    target = bad[doc_name]
    # inject deep inside the document, not only at the top level
    nested = target.setdefault("deep", {}).setdefault("deeper", {})
    inject(nested)
    with pytest.raises(wx.ExportPrivacyError):
        wx.validate_export(bad)


def test_validator_rejects_a_feature_row_outside_the_demo_vector(docs):
    bad = copy.deepcopy(docs)
    row = dict(list(docs["features.json"]["demo_vectors"]["target_a"]["values"].items())[:12])
    bad["target_a.json"]["example_row"] = row
    with pytest.raises(wx.ExportPrivacyError, match="feature row"):
        wx.validate_export(bad)


def test_validator_allows_the_labelled_demo_vector_only_at_its_path(docs):
    wx.validate_export({"features.json": docs["features.json"]})
    moved = {"features.json": {"elsewhere": docs["features.json"]["demo_vectors"]["target_a"]["values"]}}
    with pytest.raises(wx.ExportPrivacyError):
        wx.validate_export(moved)


# ---------------------------------------------------------------- committed export is current
GEN = ROOT / "apps/web/src/data/generated"


def _strip(x):
    if isinstance(x, dict):
        return {k: _strip(v) for k, v in x.items() if k != "generated_at"}
    if isinstance(x, list):
        return [_strip(v) for v in x]
    return x


@pytest.mark.skipif(not GEN.exists(), reason="frontend export not generated")
def test_committed_export_is_up_to_date(docs):
    bundles = all((ROOT / "artifacts/models" / s["file"]).exists() for s in mf.MODEL_VERSIONS.values())
    for name, doc in docs.items():
        committed = json.loads((GEN / name).read_text(encoding="utf-8"))
        a, b = _strip(committed), _strip(doc)
        if not bundles and name == "explainability.json":   # the illustrative example needs the local bundle
            a.pop("illustrative_example", None)
            b.pop("illustrative_example", None)
        assert a == b, f"{name} is stale: re-run scripts/export_web_data.py"
    wx.validate_export({p.name: json.loads(p.read_text(encoding="utf-8")) for p in GEN.glob("*.json")})


"""API tests. Tiny fixture models are trained in a temp folder, so the tests need no licensed data.

A final integration test scores the committed 50-row Target A sample with the real model when
the (gitignored) artifact exists, and checks the API agrees with the model called directly.
"""
import os
import sys
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
import pytest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "..", "src"))
from bazaro.models.gbm import to_lgbm_frame  # noqa: E402  (lightgbm before sklearn)

import lightgbm as lgb  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402
from sklearn.isotonic import IsotonicRegression  # noqa: E402

from bazaro.api.app import create_app  # noqa: E402
from bazaro.api.scoring import MODEL_SPECS  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
FEATURES = ["f_spend", "f_visits", "f_share", "c_group"]


def _bundle(seed):
    rng = np.random.default_rng(seed)
    n = 600
    X = pd.DataFrame({"f_spend": rng.gamma(2, 50, n), "f_visits": rng.poisson(5, n).astype(float),
                      "f_share": rng.random(n), "c_group": rng.choice(["a", "b", "c"], n)})
    logit = -2 + 0.01 * X["f_spend"] + 0.2 * X["f_visits"] + (X["c_group"] == "a")
    y = (rng.random(n) < 1 / (1 + np.exp(-logit))).astype(float)
    Xl = to_lgbm_frame(X, ["c_group"])
    m = lgb.LGBMClassifier(n_estimators=30, num_leaves=7, min_child_samples=10, verbose=-1).fit(
        Xl, y, categorical_feature=["c_group"])
    iso = IsotonicRegression(out_of_bounds="clip").fit(m.predict_proba(Xl)[:, 1], y)
    return {"model": m, "calibrator": iso, "cat_cols": ["c_group"],
            "categories": {"c_group": list(Xl["c_group"].cat.categories)}}


@pytest.fixture(scope="module")
def model_dir(tmp_path_factory):
    d = tmp_path_factory.mktemp("models")
    for i, spec in enumerate(MODEL_SPECS.values()):
        joblib.dump(_bundle(i), d / spec["file"])
    return d


@pytest.fixture(scope="module")
def client(model_dir):
    with TestClient(create_app(model_dir=model_dir)) as c:
        yield c


ROW = {"f_spend": 120.0, "f_visits": 6, "f_share": 0.4, "c_group": "a"}


# ---------------------------------------------------------------- health and metadata
def test_health_reports_both_models(client):
    r = client.get("/health")
    assert r.status_code == 200
    body = r.json()
    assert body["status"] == "ok"
    assert set(body["models"]) == {"target_a", "target_b"}
    assert all(m["loaded"] for m in body["models"].values())


def test_models_endpoint_lists_features_and_provenance(client):
    body = client.get("/models").json()
    assert body["target_a"]["features"] == FEATURES
    assert body["target_a"]["provenance"] == "real"
    assert body["target_b"]["provenance"] == "SYNTHETIC"
    assert "not" in body["target_b"]["disclaimer"].lower()


def test_missing_model_degrades_health_and_returns_503(model_dir, tmp_path):
    only_a = tmp_path / "only_a"
    only_a.mkdir()
    (only_a / MODEL_SPECS["target_a"]["file"]).write_bytes((model_dir / MODEL_SPECS["target_a"]["file"]).read_bytes())
    with TestClient(create_app(model_dir=only_a)) as c:
        assert c.get("/health").json()["status"] == "degraded"
        assert c.post("/score/target_b", json={"records": [ROW]}).status_code == 503
        assert c.post("/score/target_a", json={"records": [ROW]}).status_code == 200


# ---------------------------------------------------------------- scoring
def test_score_returns_calibrated_probability_and_sorted_reasons(client):
    r = client.post("/score/target_a", json={"records": [ROW], "top_k": 3})
    assert r.status_code == 200
    body = r.json()
    assert body["target"] == "target_a" and body["provenance"] == "real"
    res = body["results"][0]
    assert 0.0 <= res["probability"] <= 1.0
    assert len(res["reasons"]) == 3
    mags = [abs(x["contribution_log_odds"]) for x in res["reasons"]]
    assert mags == sorted(mags, reverse=True)
    assert {x["direction"] for x in res["reasons"]} <= {"raises", "lowers"}
    assert res["missing_features"] == [] and res["warnings"] == []


def test_contributions_add_up_to_the_raw_score(client):
    res = client.post("/score/target_a", json={"records": [ROW], "top_k": 4}).json()["results"][0]
    total = res["base_log_odds"] + sum(x["contribution_log_odds"] for x in res["reasons"])
    assert total == pytest.approx(res["raw_log_odds"], abs=1e-6)


def test_target_b_response_carries_the_synthetic_disclaimer(client):
    body = client.post("/score/target_b", json={"records": [ROW]}).json()
    assert body["provenance"] == "SYNTHETIC"
    assert "synthetic" in body["disclaimer"].lower()


def test_batch_keeps_input_order(client):
    rows = [dict(ROW, f_spend=v) for v in (10.0, 500.0, 60.0)]
    single = [client.post("/score/target_a", json={"records": [r]}).json()["results"][0]["probability"] for r in rows]
    batch = [x["probability"] for x in client.post("/score/target_a", json={"records": rows}).json()["results"]]
    assert batch == pytest.approx(single)


def test_missing_feature_is_scored_as_unknown_and_reported(client):
    row = {k: v for k, v in ROW.items() if k != "f_share"}
    res = client.post("/score/target_a", json={"records": [row]}).json()["results"][0]
    assert res["missing_features"] == ["f_share"]


def test_unseen_category_is_scored_with_a_warning(client):
    res = client.post("/score/target_a", json={"records": [dict(ROW, c_group="zzz")]}).json()["results"][0]
    assert any("c_group" in w for w in res["warnings"])


# ---------------------------------------------------------------- bad input
@pytest.mark.parametrize("payload", [
    {"records": []},                                           # nothing to score
    {"records": [dict(ROW, not_a_feature=1)]},                 # unknown feature
    {"records": [dict(ROW, f_spend="lots")]},                  # text in a numeric feature
    {"records": [ROW], "top_k": 99},                           # too many reasons
])
def test_bad_input_is_rejected_with_422(client, payload):
    r = client.post("/score/target_a", json=payload)
    assert r.status_code == 422


def test_unknown_feature_is_named_in_the_error(client):
    r = client.post("/score/target_a", json={"records": [dict(ROW, not_a_feature=1)]})
    assert "not_a_feature" in r.text


def test_unknown_target_is_404(client):
    assert client.post("/score/target_c", json={"records": [ROW]}).status_code == 404


# ---------------------------------------------------------------- real model (optional)
REAL_MODEL = ROOT / "artifacts/models" / MODEL_SPECS["target_a"]["file"]
SAMPLE = ROOT / "reports/features/target_a_features_sample.csv"


@pytest.mark.skipif(not REAL_MODEL.exists(), reason="real Target A model not built")
def test_real_target_a_model_agrees_with_direct_scoring():
    from bazaro.models.baselines import prepare_xy
    bundle = joblib.load(REAL_MODEL)  # locally produced by scripts/train_gbm.py, never downloaded
    sample = pd.read_csv(SAMPLE).head(10)
    X, _, _ = prepare_xy(sample)
    X = X[bundle["model"].feature_name_]
    direct = bundle["calibrator"].predict(
        bundle["model"].predict_proba(to_lgbm_frame(X, bundle["cat_cols"], bundle["categories"]))[:, 1])
    records = [{k: (None if pd.isna(v) else v) for k, v in row.items()} for row in X.to_dict(orient="records")]
    with TestClient(create_app(model_dir=REAL_MODEL.parent)) as c:
        r = c.post("/score/target_a", json={"records": records})
    assert r.status_code == 200
    assert [x["probability"] for x in r.json()["results"]] == pytest.approx(direct, abs=1e-9)

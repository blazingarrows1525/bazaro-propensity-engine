"""Model manifest: versions come from the artifact manifest, never from a hard-coded label.

The manifest is written next to the bundles when they are trained (scripts/train_gbm.py,
scripts/train_target_b.py) or by scripts/write_model_manifest.py. The API reports a version only
when the bundle's SHA256 matches the manifest, and refuses to load a bundle that does not match.
"""
import json
import os
import shutil
import sys
from pathlib import Path

import pytest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "..", "src"))
from fastapi.testclient import TestClient  # noqa: E402

from bazaro.api.app import create_app  # noqa: E402
from bazaro.api.scoring import MODEL_SPECS  # noqa: E402
from bazaro.models import manifest as mf  # noqa: E402

from test_app import ROW, _bundle  # noqa: E402  (reuse the tiny fixture models; same folder)

import joblib  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]


@pytest.fixture()
def models_with_manifest(tmp_path):
    d = tmp_path / "models"
    d.mkdir()
    for i, spec in enumerate(MODEL_SPECS.values()):
        joblib.dump(_bundle(i), d / spec["file"])
    mf.write_manifest(d, trained_at="2026-11-22T00:00:00Z")
    return d


def test_manifest_records_version_checksum_and_libraries(models_with_manifest):
    m = mf.read_manifest(models_with_manifest)
    assert set(m["models"]) == set(MODEL_SPECS)
    for target, e in m["models"].items():
        assert e["file"] == MODEL_SPECS[target]["file"]
        assert e["model_version"] == mf.MODEL_VERSIONS[target]["model_version"]
        assert e["sha256"] == mf.sha256_of(models_with_manifest / e["file"])
        assert set(e["libraries"]) == {"lightgbm", "scikit-learn"}


def test_api_reports_manifest_versions_as_verified(models_with_manifest):
    with TestClient(create_app(model_dir=models_with_manifest)) as c:
        health = c.get("/health").json()
        models = c.get("/models").json()
        score = c.post("/score/target_a", json={"records": [ROW]}).json()
    for target in MODEL_SPECS:
        want = mf.MODEL_VERSIONS[target]["model_version"]
        assert health["models"][target]["version"] == want
        assert health["models"][target]["version_status"] == "verified"
        assert models[target]["version"] == want
        assert models[target]["version_status"] == "verified"
    assert score["model_version"] == mf.MODEL_VERSIONS["target_a"]["model_version"]


def test_without_manifest_the_version_is_unverified_not_guessed(tmp_path):
    d = tmp_path / "models"
    d.mkdir()
    for i, spec in enumerate(MODEL_SPECS.values()):
        joblib.dump(_bundle(i), d / spec["file"])
    with TestClient(create_app(model_dir=d)) as c:
        h = c.get("/health").json()
        s = c.post("/score/target_a", json={"records": [ROW]}).json()
    assert h["status"] == "ok"
    for target in MODEL_SPECS:
        assert h["models"][target]["version"] is None
        assert h["models"][target]["version_status"] == "unverified"
    assert s["model_version"] is None


def test_checksum_mismatch_refuses_to_load(models_with_manifest):
    # replace the Target B bundle after the manifest was written
    joblib.dump(_bundle(7), models_with_manifest / MODEL_SPECS["target_b"]["file"])
    with TestClient(create_app(model_dir=models_with_manifest)) as c:
        h = c.get("/health").json()
        assert h["status"] == "degraded"
        assert h["models"]["target_b"]["loaded"] is False
        assert "checksum" in h["models"]["target_b"]["error"]
        assert c.post("/score/target_b", json={"records": [ROW]}).status_code == 503
        assert c.post("/score/target_a", json={"records": [ROW]}).status_code == 200


def test_library_version_mismatch_refuses_to_load(models_with_manifest):
    p = models_with_manifest / mf.MANIFEST_NAME
    m = json.loads(p.read_text(encoding="utf-8"))
    m["models"]["target_a"]["libraries"]["scikit-learn"] = "0.0.1"
    p.write_text(json.dumps(m), encoding="utf-8")
    with TestClient(create_app(model_dir=models_with_manifest)) as c:
        h = c.get("/health").json()
    assert h["models"]["target_a"]["loaded"] is False
    assert "library" in h["models"]["target_a"]["error"]


def test_health_errors_never_expose_paths(tmp_path):
    empty = tmp_path / "secret_location" / "models"
    empty.mkdir(parents=True)
    with TestClient(create_app(model_dir=empty)) as c:
        text = c.get("/health").text
    assert "secret_location" not in text
    assert str(empty) not in text
    assert "/" not in json.loads(text)["models"]["target_a"]["error"]


def test_openapi_documents_typed_responses(models_with_manifest):
    with TestClient(create_app(model_dir=models_with_manifest)) as c:
        schemas = c.get("/openapi.json").json()["components"]["schemas"]
    for name in ("HealthResponse", "ModelHealth", "ModelMetadata", "ScoreResponse", "ScoreResult", "Reason"):
        assert name in schemas


# ---------------------------------------------------------------- the real, committed manifest
REAL_DIR = ROOT / "artifacts/models"


@pytest.mark.skipif(not (REAL_DIR / mf.MANIFEST_NAME).exists(), reason="no committed model manifest")
def test_committed_manifest_uses_the_declared_model_versions():
    m = mf.read_manifest(REAL_DIR)
    for target, e in m["models"].items():
        assert e["model_version"] == mf.MODEL_VERSIONS[target]["model_version"]


@pytest.mark.skipif(not all((REAL_DIR / s["file"]).exists() for s in MODEL_SPECS.values())
                    or not (REAL_DIR / mf.MANIFEST_NAME).exists(), reason="real model bundles not built")
def test_real_bundles_match_the_manifest_and_the_api_agrees():
    m = mf.read_manifest(REAL_DIR)
    for target, e in m["models"].items():
        assert mf.sha256_of(REAL_DIR / e["file"]) == e["sha256"], f"{target} bundle changed after the manifest"
    with TestClient(create_app(model_dir=REAL_DIR)) as c:
        models = c.get("/models").json()
    for target in MODEL_SPECS:
        assert models[target]["version"] == m["models"][target]["model_version"]
        assert models[target]["version_status"] == "verified"


def test_manifest_contains_no_paths(models_with_manifest):
    text = (models_with_manifest / mf.MANIFEST_NAME).read_text(encoding="utf-8")
    assert str(models_with_manifest) not in text
    assert "\\" not in text
    shutil.rmtree(models_with_manifest)

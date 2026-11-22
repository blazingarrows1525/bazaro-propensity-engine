"""Bazaro scoring API (FastAPI).

Endpoints
    GET  /health            service and model status ("ok", or "degraded" when a model is missing)
    GET  /models            per loaded target: version, question, provenance, disclaimer, features, test metrics
    POST /score/{target}    target_a | target_b; body {"records": [{feature: value}], "top_k": 5}

Every scoring response carries the target's provenance. Target B responses also carry the
SYNTHETIC disclaimer, so a Target B score can never be read as a real-signup prediction.

Model versions come from the artifact manifest (artifacts/models/MANIFEST.json) and are reported
only when the bundle's checksum matches it ("verified"); otherwise the version is null.

Configuration (environment)
    BAZARO_MODEL_DIR   folder holding the model bundles   (default: <repo>/artifacts/models)
    BAZARO_REPORT_DIR  folder holding the evaluation JSON (default: <repo>/reports/evaluation)

Run locally inside Docker (see docs/api/API.md):  docker compose up --build
"""
from __future__ import annotations

import logging
import os
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Annotated, Literal, Optional, Union

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field

from bazaro.api.scoring import MODEL_SPECS, ScoringError, load_model
from bazaro.models import manifest as mf

ROOT = Path(__file__).resolve().parents[3]
MAX_RECORDS = 1000
Value = Optional[Union[bool, int, float, str]]
log = logging.getLogger("bazaro.api")


class ScoreRequest(BaseModel):
    records: Annotated[list[dict[str, Value]], Field(min_length=1, max_length=MAX_RECORDS)]
    top_k: Annotated[int, Field(ge=0, le=20)] = 5


class ModelHealth(BaseModel):
    loaded: bool
    version: Optional[str] = Field(description="Model version from the verified artifact manifest; null if unverified")
    version_status: Literal["verified", "unverified", "unavailable"]
    provenance: str
    error: Optional[str] = Field(None, description="Public-safe reason the model is not loaded")


class HealthResponse(BaseModel):
    status: Literal["ok", "degraded"]
    models: dict[str, ModelHealth]


class ModelTestMetrics(BaseModel):
    n: Optional[int] = None
    base_rate: Optional[float] = None
    pr_auc: Optional[float] = None
    pr_auc_over_base_rate: Optional[float] = None
    roc_auc: Optional[float] = None
    top_decile_lift: Optional[float] = None
    ece: Optional[float] = None


class ModelMetadata(BaseModel):
    version: Optional[str]
    version_status: Literal["verified", "unverified"]
    artifact_sha256_prefix: Optional[str]
    question: str
    provenance: str
    disclaimer: str
    model_card: str
    features: list[str]
    categorical_features: dict[str, list[str]]
    test_metrics: ModelTestMetrics


class Reason(BaseModel):
    feature: str
    value: Optional[Union[float, str]]
    contribution_log_odds: float = Field(description="TreeSHAP contribution in raw (uncalibrated) log-odds")
    direction: Literal["raises", "lowers"]


class ScoreResult(BaseModel):
    probability: float = Field(description="Isotonic-calibrated probability")
    raw_log_odds: float
    base_log_odds: float
    reasons: list[Reason]
    missing_features: list[str]
    warnings: list[str]


class ScoreResponse(BaseModel):
    target: str
    model_version: Optional[str]
    provenance: str
    disclaimer: str
    n: int
    results: list[ScoreResult]


def create_app(model_dir: Path | None = None, report_dir: Path | None = None) -> FastAPI:
    model_dir = Path(model_dir or os.environ.get("BAZARO_MODEL_DIR", ROOT / "artifacts/models"))
    report_dir = Path(report_dir or os.environ.get("BAZARO_REPORT_DIR", ROOT / "reports/evaluation"))
    models: dict = {}
    errors: dict = {}

    @asynccontextmanager
    async def lifespan(_app):
        manifest = mf.read_manifest(model_dir)
        for target in MODEL_SPECS:
            try:
                models[target] = load_model(target, model_dir, report_dir, manifest)
            except FileNotFoundError:
                errors[target] = "model file not found"
                log.warning("model %s not found in the model folder", target)
            except mf.ManifestMismatch as e:
                errors[target] = str(e)
                log.warning("model %s refused: %s", target, e)
        yield
        models.clear()

    app = FastAPI(title="Bazaro Propensity Engine", version="2.0",
                  description="Target A (real data) and Target B (SYNTHETIC labels) propensity scores "
                              "with per-record explanations.", lifespan=lifespan)

    @app.get("/health", response_model=HealthResponse)
    def health():
        status = "ok" if len(models) == len(MODEL_SPECS) else "degraded"
        out = {}
        for t, spec in MODEL_SPECS.items():
            m = models.get(t)
            out[t] = {"loaded": m is not None, "version": m.version if m else None,
                      "version_status": m.version_status if m else "unavailable",
                      "provenance": spec["provenance"], "error": errors.get(t)}
        return {"status": status, "models": out}

    @app.get("/models", response_model=dict[str, ModelMetadata])
    def list_models():
        return {t: m.metadata() for t, m in models.items()}

    @app.post("/score/{target}", response_model=ScoreResponse)
    def score(target: str, req: ScoreRequest):
        if target not in MODEL_SPECS:
            raise HTTPException(404, f"unknown target '{target}'; use one of {sorted(MODEL_SPECS)}")
        if target not in models:
            raise HTTPException(503, errors.get(target, f"model for {target} is not loaded"))
        m = models[target]
        try:
            results = m.score(req.records, top_k=req.top_k)
        except ScoringError as e:
            raise HTTPException(422, str(e)) from e
        return {"target": target, "model_version": m.version, "provenance": m.spec["provenance"],
                "disclaimer": m.spec["disclaimer"], "n": len(results), "results": results}

    return app


app = create_app()

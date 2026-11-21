"""Bazaro scoring API (FastAPI).

Endpoints
    GET  /health            service and model status ("ok", or "degraded" when a model is missing)
    GET  /models            per target: version, question, provenance, disclaimer, features, test metrics
    POST /score/{target}    target_a | target_b; body {"records": [{feature: value}], "top_k": 5}

Every scoring response carries the target's provenance. Target B responses also carry the
SYNTHETIC disclaimer, so a Target B score can never be read as a real-signup prediction.

Configuration (environment)
    BAZARO_MODEL_DIR   folder holding the model bundles   (default: <repo>/artifacts/models)
    BAZARO_REPORT_DIR  folder holding the evaluation JSON (default: <repo>/reports/evaluation)

Run locally inside Docker (see docs/api/API.md):  docker compose up --build
"""
from __future__ import annotations

import os
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Annotated, Optional, Union

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field

from bazaro.api.scoring import MODEL_SPECS, ScoringError, load_model

ROOT = Path(__file__).resolve().parents[3]
MAX_RECORDS = 1000
Value = Optional[Union[bool, int, float, str]]


class ScoreRequest(BaseModel):
    records: Annotated[list[dict[str, Value]], Field(min_length=1, max_length=MAX_RECORDS)]
    top_k: Annotated[int, Field(ge=0, le=20)] = 5


def create_app(model_dir: Path | None = None, report_dir: Path | None = None) -> FastAPI:
    model_dir = Path(model_dir or os.environ.get("BAZARO_MODEL_DIR", ROOT / "artifacts/models"))
    report_dir = Path(report_dir or os.environ.get("BAZARO_REPORT_DIR", ROOT / "reports/evaluation"))
    models: dict = {}
    errors: dict = {}

    @asynccontextmanager
    async def lifespan(_app):
        for target in MODEL_SPECS:
            try:
                models[target] = load_model(target, model_dir, report_dir)
            except FileNotFoundError:
                errors[target] = f"model file {MODEL_SPECS[target]['file']} not found in {model_dir}"
        yield
        models.clear()

    app = FastAPI(title="Bazaro Propensity Engine", version="1.0",
                  description="Target A (real data) and Target B (SYNTHETIC labels) propensity scores "
                              "with per-record explanations.", lifespan=lifespan)

    @app.get("/health")
    def health():
        status = "ok" if len(models) == len(MODEL_SPECS) else "degraded"
        return {"status": status,
                "models": {t: {"loaded": t in models, "version": MODEL_SPECS[t]["version"],
                               "provenance": MODEL_SPECS[t]["provenance"],
                               **({"error": errors[t]} if t in errors else {})} for t in MODEL_SPECS}}

    @app.get("/models")
    def list_models():
        return {t: m.metadata() for t, m in models.items()}

    @app.post("/score/{target}")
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
        return {"target": target, "model_version": m.spec["version"], "provenance": m.spec["provenance"],
                "disclaimer": m.spec["disclaimer"], "n": len(results), "results": results}

    return app


app = create_app()

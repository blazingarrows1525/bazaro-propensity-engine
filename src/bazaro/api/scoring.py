"""Scoring core for the API: load a calibrated LightGBM bundle, score records, explain each score.

Reasons are TreeSHAP contributions computed by LightGBM itself (`pred_contrib=True`), in log-odds
of the uncalibrated model. For every row: base_log_odds + sum(all contributions) = raw_log_odds.
The calibrated probability is the isotonic map of that raw score.

Provenance is attached to every model and travels with every response:
    target_a  real dunnhumby data
    target_b  SYNTHETIC labels (see docs/synthetic/TARGET_B_SYNTHETIC_ASSUMPTIONS.md)

Model versions are not declared here: they come from the artifact manifest
(src/bazaro/models/manifest.py), checked against the bundle's SHA256 at load time.
"""
from __future__ import annotations

import json
from dataclasses import dataclass, field
from pathlib import Path

import joblib
import numpy as np
import pandas as pd

from bazaro.models import manifest as mf
from bazaro.models.gbm import to_lgbm_frame

MODEL_SPECS = {
    "target_a": {
        "file": mf.MODEL_VERSIONS["target_a"]["file"],
        "question": ("P(household buys a private-label product in the target category within the 30 days "
                     "[exposure day, exposure day + 30) after coupon exposure)"),
        "provenance": "real",
        "disclaimer": "Propensity, not uplift: a high score does not mean the coupon causes the purchase.",
        "model_card": "docs/model_card/MODEL_CARD_TARGET_A.md",
        "report": ("gbm_report.json", ("models", "lightgbm_calibrated", "test")),
    },
    "target_b": {
        "file": mf.MODEL_VERSIONS["target_b"]["file"],
        "question": "P(eligible non-member joins Bazaro Plus within 90 days of the scoring day)",
        "provenance": "SYNTHETIC",
        "disclaimer": ("Trained on SYNTHETIC membership labels built on real households. Scores show the "
                       "pipeline works; they are not predictions of real membership signups."),
        "model_card": "docs/model_card/MODEL_CARD_TARGET_B.md",
        "report": ("target_b_report.json", ("results", "LightGBM (calibrated)", "test")),
    },
}


class ScoringError(ValueError):
    """Input the model cannot score (unknown feature, wrong type). Mapped to HTTP 422."""


@dataclass
class ScoringModel:
    target: str
    model: object
    calibrator: object
    features: list
    cat_cols: list
    categories: dict
    spec: dict
    metrics: dict = field(default_factory=dict)
    version: str | None = None           # from the manifest, None when unverified
    sha256: str | None = None

    @property
    def version_status(self) -> str:
        return "verified" if self.version is not None else "unverified"

    @property
    def num_cols(self):
        return [f for f in self.features if f not in self.cat_cols]

    def metadata(self) -> dict:
        s = self.spec
        return {"version": self.version, "version_status": self.version_status,
                "artifact_sha256_prefix": self.sha256[:12] if self.sha256 else None,
                "question": s["question"], "provenance": s["provenance"],
                "disclaimer": s["disclaimer"], "model_card": s["model_card"], "features": self.features,
                "categorical_features": {c: self.categories.get(c, []) for c in self.cat_cols},
                "test_metrics": self.metrics}

    # ------------------------------------------------------------ input -> frame
    def frame(self, records: list) -> tuple[pd.DataFrame, list, list]:
        known = set(self.features)
        unknown = sorted({k for r in records for k in r} - known)
        if unknown:
            raise ScoringError(f"unknown feature(s): {', '.join(unknown)}")
        missing = [[f for f in self.features if f not in r or r[f] is None] for r in records]
        X = pd.DataFrame([{f: r.get(f) for f in self.features} for r in records], columns=self.features)
        warnings = [[] for _ in records]
        for c in self.num_cols:
            col = X[c]
            bad = col.map(lambda v: v is not None and not isinstance(v, (int, float, bool)))
            if bad.any():
                raise ScoringError(f"feature '{c}' must be numeric or null; got {col[bad].iloc[0]!r}")
            X[c] = pd.to_numeric(col, errors="coerce").astype("float64")
        for c in self.cat_cols:
            X[c] = X[c].map(lambda v: None if v is None else str(int(v)) if isinstance(v, float) and v.is_integer() else str(v))
            allowed = set(self.categories.get(c, []))
            for i, v in enumerate(X[c]):
                if v is not None and v not in allowed:
                    warnings[i].append(f"{c}: unseen category {v!r} scored as unknown")
        return X, missing, warnings

    # ------------------------------------------------------------ score + explain
    def score(self, records: list, top_k: int = 5) -> list:
        X, missing, warnings = self.frame(records)
        Xl = to_lgbm_frame(X, self.cat_cols, self.categories)
        raw = np.asarray(self.model.predict(Xl, raw_score=True), dtype=float)
        prob = self.calibrator.predict(1.0 / (1.0 + np.exp(-raw)))
        contrib = np.asarray(self.model.predict(Xl, pred_contrib=True), dtype=float)
        out = []
        for i in range(len(X)):
            c = contrib[i, :-1]
            order = np.argsort(-np.abs(c), kind="stable")[:top_k]
            reasons = []
            for j in order:
                f = self.features[j]
                v = X.iloc[i][f]
                reasons.append({"feature": f, "value": None if pd.isna(v) else (v if isinstance(v, str) else float(v)),
                                "contribution_log_odds": float(c[j]),
                                "direction": "raises" if c[j] > 0 else "lowers"})
            out.append({"probability": float(prob[i]), "raw_log_odds": float(raw[i]),
                        "base_log_odds": float(contrib[i, -1]), "reasons": reasons,
                        "missing_features": missing[i], "warnings": warnings[i]})
        return out


def _metrics(report_dir: Path | None, spec: dict) -> dict:
    if report_dir is None:
        return {}
    name, path = spec["report"]
    f = Path(report_dir) / name
    if not f.exists():
        return {}
    d = json.loads(f.read_text(encoding="utf-8"))
    for k in path:
        d = d.get(k, {}) if isinstance(d, dict) else {}
    keep = ("n", "base_rate", "pr_auc", "pr_auc_over_base_rate", "roc_auc", "top_decile_lift", "ece")
    return {k: d[k] for k in keep if k in d}


def load_model(target: str, model_dir: Path, report_dir: Path | None = None,
               manifest: dict | None = None) -> ScoringModel:
    """Load one bundle. Raises FileNotFoundError, or manifest.ManifestMismatch when the bundle on
    disk is not the one the manifest describes (the pickle is then never unpickled)."""
    spec = MODEL_SPECS[target]
    path = Path(model_dir) / spec["file"]
    if not path.exists():
        raise FileNotFoundError(spec["file"])
    entry = mf.verify(target, model_dir, manifest)   # before unpickling anything
    # joblib/pickle is only safe for trusted files. These bundles are produced locally by
    # scripts/train_gbm.py and scripts/train_target_b.py and mounted read-only; never load
    # a bundle from an untrusted source.
    b = joblib.load(path)
    model = b["model"]
    return ScoringModel(target=target, model=model, calibrator=b["calibrator"],
                        features=list(model.feature_name_), cat_cols=list(b["cat_cols"]),
                        categories={k: list(v) for k, v in b["categories"].items()}, spec=spec,
                        metrics=_metrics(report_dir, spec),
                        version=entry["model_version"] if entry else None,
                        sha256=entry["sha256"] if entry else None)

"""Make the committed test fixture for the website's scorer from small models trained on made-up data.

    python -I scripts/make_scorer_fixture.py     # in the tools image (LightGBM, scikit-learn installed)

Two tiny LightGBM models on random numbers (no dunnhumby data), between them using every missing-value rule
LightGBM writes ("None", "NaN", "Zero") and a categorical feature. The expected answers come from the API's
own ScoringModel.score, so the website's scorer is held to exactly what the Python API returns:
probability, raw and base log-odds, every TreeSHAP reason in order, missing features, warnings and the
error messages for bad input. Writes apps/web/src/lib/api/__fixtures__/scorer-fixture.json.
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

import numpy as np
import pandas as pd
from lightgbm import LGBMClassifier
from sklearn.isotonic import IsotonicRegression

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src"))
sys.path.insert(0, str(ROOT / "scripts"))
from bazaro.api.scoring import ScoringError, ScoringModel  # noqa: E402
from bazaro.models.gbm import to_lgbm_frame  # noqa: E402
from export_web_model import export_model  # noqa: E402

OUT = ROOT / "apps" / "web" / "src" / "lib" / "api" / "__fixtures__" / "scorer-fixture.json"
FEATURES = ["spend_90", "visits_90", "share_private", "days_since", "segment"]
CATS = {"segment": ["A", "B", "C", "D"]}


def train(zero_as_missing: bool, seed: int):
    rng = np.random.default_rng(seed)
    n = 4000
    X = pd.DataFrame({
        "spend_90": rng.gamma(2.0, 40.0, n),
        "visits_90": rng.poisson(6, n).astype(float),
        "share_private": np.where(rng.random(n) < 0.3, 0.0, rng.random(n)),
        "days_since": rng.integers(0, 365, n).astype(float),
        "segment": rng.choice(CATS["segment"], n),
    })
    X.loc[rng.random(n) < 0.15, "spend_90"] = np.nan  # NaN seen in training -> missing_type "NaN"
    logit = -2.2 + 0.012 * np.nan_to_num(X.spend_90, nan=30) + 0.15 * X.visits_90 + 2.0 * X.share_private \
        - 0.004 * X.days_since + X.segment.map({"A": 0.6, "B": 0.0, "C": -0.4, "D": 0.9})
    y = (rng.random(n) < 1 / (1 + np.exp(-logit))).astype(int)
    Xl = to_lgbm_frame(X, ["segment"], CATS)
    model = LGBMClassifier(n_estimators=40, num_leaves=15, learning_rate=0.1, min_child_samples=20,
                           zero_as_missing=zero_as_missing, verbose=-1, random_state=seed)
    model.fit(Xl, y)
    p = 1 / (1 + np.exp(-model.predict(Xl, raw_score=True)))
    cal = IsotonicRegression(out_of_bounds="clip", y_min=0.0, y_max=1.0).fit(p, y)
    return model, cal


def scorer(model, cal) -> ScoringModel:
    spec = {"question": "fixture", "provenance": "fixture", "disclaimer": "fixture", "model_card": "fixture"}
    return ScoringModel(target="fixture", model=model, calibrator=cal, features=FEATURES, cat_cols=["segment"],
                        categories=CATS, spec=spec, version="fixture", sha256="0" * 64)


CASES = [
    {"spend_90": 120.5, "visits_90": 8, "share_private": 0.4, "days_since": 12, "segment": "A"},
    {"spend_90": None, "visits_90": 3, "share_private": 0.0, "days_since": 200, "segment": "C"},
    {"spend_90": 0, "visits_90": 0, "share_private": 0, "days_since": 0, "segment": "D"},
    {"visits_90": 11, "segment": "B"},
    {"spend_90": 55.0, "visits_90": 4, "share_private": 0.9, "days_since": 30, "segment": "Z"},
    {"spend_90": 300, "visits_90": 20, "share_private": 1, "days_since": 364, "segment": None},
    {"spend_90": 80, "visits_90": True, "share_private": False, "days_since": 5.5, "segment": "A"},
    {},
]
ERRORS = [
    [{"spend_90": 1, "not_a_feature": 2}],
    [{"spend_90": "lots"}],
]


def main() -> None:
    rng = np.random.default_rng(7)
    models, cases = {}, []
    for name, zero in (("nan_rules", False), ("zero_rules", True)):
        model, cal = train(zero, seed=11 if zero else 5)
        s = scorer(model, cal)
        models[name] = export_model(model, cal, FEATURES, ["segment"], CATS, {"fixture": True})
        missing_types = {n["missing"] for t in models[name]["trees"] for n in t["nodes"]}
        print(name, "missing types:", sorted(missing_types))
        # the hand-written edge cases plus random rows, scored one by one and as a batch
        rows = list(CASES) + [
            {"spend_90": float(rng.gamma(2, 40)), "visits_90": int(rng.poisson(6)), "share_private": float(rng.random()),
             "days_since": int(rng.integers(0, 365)), "segment": str(rng.choice(CATS["segment"]))}
            for _ in range(40)
        ]
        cases.append({"model": name, "records": rows, "top_k": len(FEATURES), "expected": s.score(rows, top_k=len(FEATURES))})
        cases.append({"model": name, "records": rows[:3], "top_k": 2, "expected": s.score(rows[:3], top_k=2)})
        for bad in ERRORS:
            try:
                s.score(bad)
                raise AssertionError("expected a ScoringError")
            except ScoringError as e:
                cases.append({"model": name, "records": bad, "top_k": 5, "error": str(e)})
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps({"models": models, "cases": cases}, indent=1), encoding="utf-8")
    print(f"wrote {OUT.relative_to(ROOT)} ({OUT.stat().st_size // 1024} KB, {len(cases)} cases)")


if __name__ == "__main__":
    main()

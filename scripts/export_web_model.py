"""Export the scoring models for the website's own scorer (apps/web/src/lib/api/embedded.ts).

    python -I scripts/export_web_model.py artifacts/web/models.json     # in the tools image (LightGBM installed)

Writes, per target, what scoring needs and nothing else: the feature order and categories, every tree
(splits, missing-value rules, leaf values and the data counts TreeSHAP uses), the isotonic calibration
table, and the API's metadata (version verified against the artifact manifest, provenance, disclaimer,
test metrics). The output is plain JSON and is git-ignored; apps/web/scripts/encrypt-models.mjs turns it
into the encrypted file the website ships. The same `export_model` builds the committed test fixture
(scripts/make_scorer_fixture.py), so the website's scorer is tested against LightGBM's own answers.
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src"))


def _flatten(tree: dict) -> dict:
    """LightGBM's nested dump as flat arrays in LightGBM's own layout: node i >= 0 is internal,
    a child c < 0 is leaf ~c (bitwise not), as in LightGBM's tree.cpp."""
    nodes: list[dict] = []
    leaves: dict[int, dict] = {}

    def walk(n: dict) -> int:
        if "leaf_index" in n or "leaf_value" in n and "split_index" not in n:
            idx = n.get("leaf_index", 0)
            leaves[idx] = {"value": n["leaf_value"], "count": n.get("leaf_count", 0)}
            return ~idx
        i = len(nodes)
        nodes.append({})
        cat = n["decision_type"] == "=="
        node = {
            "feature": n["split_feature"],
            "categorical": cat,
            "threshold": [int(x) for x in str(n["threshold"]).split("||")] if cat else float(n["threshold"]),
            "default_left": bool(n["default_left"]),
            "missing": n["missing_type"],  # "None" | "Zero" | "NaN"
            "count": n["internal_count"],
        }
        node["left"] = walk(n["left_child"])
        node["right"] = walk(n["right_child"])
        nodes[i] = node
        return i

    root = tree["tree_structure"]
    if "split_index" not in root:  # a single-leaf tree
        return {"nodes": [], "leaves": [{"value": root["leaf_value"], "count": root.get("leaf_count", 0)}]}
    walk(root)
    return {"nodes": nodes, "leaves": [leaves[k] for k in sorted(leaves)]}


def export_model(model, calibrator, features: list, cat_cols: list, categories: dict, meta: dict) -> dict:
    dump = model.booster_.dump_model()
    assert dump["objective"].startswith("binary"), dump["objective"]
    assert dump["feature_names"] == list(features), "feature order differs from the booster's"
    return {
        "features": list(features),
        "cat_cols": list(cat_cols),
        "categories": {c: [str(v) for v in categories.get(c, [])] for c in cat_cols},
        "trees": [_flatten(t) for t in dump["tree_info"]],
        "calibrator": {
            "x": [float(v) for v in calibrator.X_thresholds_],
            "y": [float(v) for v in calibrator.y_thresholds_],
            "clip": calibrator.out_of_bounds == "clip",
        },
        "meta": meta,
    }


def main(out: Path) -> None:
    from bazaro.api.scoring import MODEL_SPECS, load_model
    from bazaro.models import manifest as mf

    model_dir, report_dir = ROOT / "artifacts" / "models", ROOT / "reports" / "evaluation"
    manifest = mf.read_manifest(model_dir)
    doc = {"schema": 1, "models": {}}
    for target in MODEL_SPECS:
        m = load_model(target, model_dir, report_dir, manifest)
        assert m.version is not None, f"{target}: bundle not verified against the manifest"
        doc["models"][target] = export_model(m.model, m.calibrator, m.features, m.cat_cols, m.categories, m.metadata())
        print(f"{target}: {len(doc['models'][target]['trees'])} trees, {len(m.features)} features, version {m.version}")
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(doc, separators=(",", ":")), encoding="utf-8")
    print(f"wrote {out} ({out.stat().st_size // 1024} KB)")


if __name__ == "__main__":
    main(Path(sys.argv[1] if len(sys.argv) > 1 else ROOT / "artifacts" / "web" / "models.json"))

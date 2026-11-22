"""Write artifacts/models/MANIFEST.json for the model bundles that already exist.

The training scripts write their own manifest entry when they save a bundle. Run this only for
bundles trained before the manifest existed, or to re-record them after a verified copy:

    docker compose --profile tools run --rm pipeline python -I scripts/write_model_manifest.py

It records each served bundle's declared model version (src/bazaro/models/manifest.py), SHA256,
size and the LightGBM / scikit-learn versions installed in the container that runs it. Run it in
the same image that serves the models, so the library versions match.
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src"))
from bazaro.models.manifest import MANIFEST_NAME, write_manifest  # noqa: E402

MODEL_DIR = ROOT / "artifacts/models"

if __name__ == "__main__":
    m = write_manifest(MODEL_DIR)
    if not m["models"]:
        sys.exit(f"no model bundles found in {MODEL_DIR.relative_to(ROOT)}")
    print(json.dumps({t: {k: e[k] for k in ("model_version", "sha256", "libraries")} for t, e in m["models"].items()},
                     indent=2))
    print(f"wrote {(MODEL_DIR / MANIFEST_NAME).relative_to(ROOT)}")

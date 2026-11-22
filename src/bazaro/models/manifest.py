"""Model artifact manifest: the single source of the served model versions.

`artifacts/models/MANIFEST.json` lists, for each served bundle, its model version, SHA256, size and
the LightGBM / scikit-learn versions it was pickled with. The training scripts write it when they
save a bundle; `scripts/write_model_manifest.py` writes it for bundles that already exist.

The API reads it at start-up:
    entry present and checksum + libraries match  -> loaded, version_status "verified"
    no manifest or no entry                        -> loaded, version None, "unverified"
    checksum or library mismatch                   -> NOT loaded (pickles are trusted code)

The manifest holds hashes and versions only, never paths or data, so it is safe to commit.
"""
from __future__ import annotations

import hashlib
import json
from datetime import datetime, timezone
from pathlib import Path

MANIFEST_NAME = "MANIFEST.json"
SCHEMA_VERSION = 1

# Model versions are declared here, next to what changed, and written into the manifest when the
# bundle is saved. Bump them whenever a bundle is retrained on changed labels, splits or features.
MODEL_VERSIONS = {
    "target_a": {
        "file": "lightgbm_calibrated.joblib",
        "model_version": "2.0",
        "basis": "label definition v2 (half-open 30-day window, D-20), purged split (D-22)",
    },
    "target_b": {
        "file": "target_b_lightgbm_calibrated.joblib",
        "model_version": "2.0",
        "basis": "synthetic membership generator v2.0.0 (D-21)",
    },
}


class ManifestMismatch(RuntimeError):
    """The bundle on disk is not the one the manifest describes."""


def sha256_of(path: Path) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def library_versions() -> dict:
    import lightgbm
    import sklearn
    return {"lightgbm": lightgbm.__version__, "scikit-learn": sklearn.__version__}


def read_manifest(model_dir: Path) -> dict | None:
    p = Path(model_dir) / MANIFEST_NAME
    if not p.exists():
        return None
    return json.loads(p.read_text(encoding="utf-8"))


def write_manifest(model_dir: Path, targets=None, trained_at: str | None = None) -> dict:
    """Add or refresh entries for `targets` (default: every declared target whose bundle exists)."""
    model_dir = Path(model_dir)
    current = read_manifest(model_dir) or {"schema_version": SCHEMA_VERSION, "models": {}}
    libs = library_versions()
    stamp = trained_at or datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    for target in targets or list(MODEL_VERSIONS):
        spec = MODEL_VERSIONS[target]
        f = model_dir / spec["file"]
        if not f.exists():
            continue
        current["models"][target] = {
            "file": spec["file"], "model_version": spec["model_version"], "basis": spec["basis"],
            "sha256": sha256_of(f), "bytes": f.stat().st_size, "libraries": libs, "written_at": stamp,
        }
    current["schema_version"] = SCHEMA_VERSION
    current["models"] = dict(sorted(current["models"].items()))
    (model_dir / MANIFEST_NAME).write_text(json.dumps(current, indent=2) + "\n", encoding="utf-8")
    return current


def verify(target: str, model_dir: Path, manifest: dict | None) -> dict | None:
    """Return the manifest entry if the bundle matches it, None if there is no entry.

    Raises ManifestMismatch when an entry exists but the checksum or library versions differ.
    """
    entry = (manifest or {}).get("models", {}).get(target)
    if entry is None:
        return None
    if sha256_of(Path(model_dir) / entry["file"]) != entry["sha256"]:
        raise ManifestMismatch("artifact checksum does not match the model manifest")
    want = entry.get("libraries", {})
    have = library_versions()
    bad = sorted(k for k, v in want.items() if have.get(k) != v)
    if bad:
        raise ManifestMismatch(f"library version mismatch with the model manifest ({', '.join(bad)})")
    return entry

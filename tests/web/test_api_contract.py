"""The committed API contract for the frontend matches the live FastAPI app."""
import importlib.util
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
spec = importlib.util.spec_from_file_location("export_api_contract", ROOT / "scripts/export_api_contract.py")
eac = importlib.util.module_from_spec(spec)
spec.loader.exec_module(eac)


def test_committed_openapi_snapshot_matches_the_app():
    committed = json.loads((eac.TYPES_DIR / "openapi.snapshot.json").read_text(encoding="utf-8"))
    assert committed == json.loads(json.dumps(eac.contract(), sort_keys=True)), \
        "API contract changed: run scripts/export_api_contract.py and update the frontend schemas"


def test_generated_typescript_is_current():
    assert (eac.TYPES_DIR / "api.gen.ts").read_text(encoding="utf-8") == eac.typescript(eac.contract())


def test_contract_has_only_the_three_endpoints():
    assert set(eac.contract()["paths"]) == {"/health", "/models", "/score/{target}"}

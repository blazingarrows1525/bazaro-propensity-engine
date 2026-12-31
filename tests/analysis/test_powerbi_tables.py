"""The Power BI report (reports/powerbi/) and the script that fills its tables.

scripts/build_powerbi_tables.py writes each table twice from the committed JSON: as a CSV file, and as the rows inside
the report's model. These tests hold JSON = CSV = model, keep household data out of the public files, and keep the
word SYNTHETIC on everything that shows Target B.
"""
import importlib.util
import json
import re
import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "src"))
from bazaro.webexport import FORBIDDEN_KEYS  # noqa: E402

REPORT = ROOT / "reports/powerbi"
TABLES = REPORT / "Bazaro.SemanticModel/definition/tables"
PAGES = REPORT / "Bazaro.Report/definition/pages"
NAME = r"(?:'((?:[^']|'')+)'|([^\s=]+))"   # TMDL quotes a name that holds a space


@pytest.fixture(scope="module")
def script():
    spec = importlib.util.spec_from_file_location("build_powerbi_tables", ROOT / "scripts/build_powerbi_tables.py")
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


@pytest.fixture(scope="module")
def docs(script):
    return script.read_sources()


@pytest.fixture(scope="module")
def tables(script, docs):
    return script.tables(docs)


def rows_of(tables, name):
    columns, rows = tables[name]
    return [dict(zip(columns, r)) for r in rows]


def visuals():
    for path in sorted(PAGES.glob("*/visuals/*/visual.json")):
        yield path.parts[-4], path.parts[-2], json.loads(path.read_text(encoding="utf-8"))["visual"]


def fields(node):
    """Every (table, column or measure) that a visual names."""
    if isinstance(node, dict):
        for kind in ("Measure", "Column"):
            entity = node.get(kind, {}).get("Expression", {}).get("SourceRef", {}).get("Entity") if isinstance(node.get(kind), dict) else None
            if entity:
                yield entity, node[kind]["Property"]
        for v in node.values():
            yield from fields(v)
    elif isinstance(node, list):
        for v in node:
            yield from fields(v)


def test_the_committed_tables_come_from_the_committed_json(script, docs):
    for path, text in script.outputs(docs).items():
        assert path.read_text(encoding="utf-8") == text, f"{path.name} is out of date: run python -I scripts/build_powerbi_tables.py"


def test_the_model_declares_the_columns_the_script_writes(tables):
    as_tmdl = {"text": "string", "int": "int64", "number": "double"}
    for name, (columns, rows) in tables.items():
        text = (TABLES / f"{name}.tmdl").read_text(encoding="utf-8")
        declared = {(a or b).replace("''", "'"): t for a, b, t in re.findall(rf"^\tcolumn {NAME}\n(?:\t\t.*\n)*?\t\tdataType: (\w+)", text, re.M)}
        assert declared == {c: as_tmdl[t] for c, t in columns.items()}, name
        assert rows and all(len(r) == len(columns) for r in rows), name


def test_published_numbers_are_unchanged(tables):
    total = rows_of(tables, "Department")[0]
    assert (total["Sales"], total["Baskets"], total["Households"], total["Own-brand share"]) == (8057463, 276484, 2500, 0.27766)
    a = {r["Model"]: r for r in rows_of(tables, "Target A model")}["LightGBM (calibrated)"]
    assert (a["Offers"], a["Purchases"], a["Lift"], a["PR-AUC multiple"], a["Calibration error"]) == (146326, 9604, 6.4336, 8.40255, 0.00306)
    b = {r["Model"]: r for r in rows_of(tables, "Target B SYNTHETIC model")}["LightGBM (calibrated)"]
    assert (b["Lift"], b["Lift from"], b["Lift to"], b["PR-AUC multiple"]) == (2.20968, 1.668, 3.0954, 1.77879)


def test_offer_curves_agree_with_the_planner(tables, docs):
    curves = {}
    for r in rows_of(tables, "Offer curve"):
        curves.setdefault(r["Offer key"], []).append(r)
    assert [(r["Offers contacted"], r["Purchases reached"]) for r in curves["ALL"]] == [(p["offers"], p["expected_purchases"]) for p in docs["planner"]["curve"]]
    offers = {r["Offer key"]: r for r in rows_of(tables, "Offer")}
    assert offers.keys() == curves.keys() and len(offers) == 28
    for key, curve in curves.items():
        assert [r["List length"] for r in curve] == list(range(1, 101))
        reached = [r["Purchases reached"] for r in curve]
        assert reached == sorted(reached)
        assert curve[-1]["Offers contacted"] == offers[key]["Offers"] and reached[-1] == pytest.approx(offers[key]["Purchases"])


def test_no_household_data_or_private_path_is_published(tables):
    for name, (columns, rows) in tables.items():
        assert not {c.lower().replace(" ", "_") for c in columns} & FORBIDDEN_KEYS, name
        if "Households" in columns:   # a cell on fewer than 10 households is withheld at the source
            i = list(columns).index("Households")
            assert min(r[i] for r in rows if r[i] is not None) >= 10, name
    private = re.compile(r"\b[A-Za-z]:\\|/(?:home|Users)/|[\w.+-]+@[\w-]+\.\w")
    files = [p for p in REPORT.rglob("*") if p.is_file() and ".pbi" not in p.parts and p.suffix != ".png"]
    assert len(files) > 100
    for p in files:
        assert p.suffix in {".csv", ".json", ".md", ".pbip", ".pbir", ".pbism", ".svg", ".tmdl"} or p.name == ".platform", p
        found = private.search(p.read_text(encoding="utf-8"))
        assert not found, f"{p.name}: {found}"
    ignored = (ROOT / ".gitignore").read_text(encoding="utf-8").splitlines()
    assert {"**/.pbi/localSettings.json", "**/.pbi/cache.abf"} <= set(ignored)


def test_every_visual_uses_fields_the_model_has():
    model = {}
    for path in TABLES.glob("*.tmdl"):
        model[path.stem] = {(a or b).replace("''", "'") for a, b in re.findall(rf"^\t(?:column|measure) {NAME}", path.read_text(encoding="utf-8"), re.M)}
    used = {(page, name, f) for page, name, v in visuals() for f in fields(v)}
    assert len({page for page, *_ in used}) == 5
    assert not [x for x in used if x[2][1] not in model.get(x[2][0], ())]


def test_target_b_always_says_synthetic():
    measures = (TABLES / "Key numbers.tmdl").read_text(encoding="utf-8")
    for page, name, v in visuals():
        used = list(fields(v.get("query", {})))
        is_b = any("SYNTHETIC" in t or "SYNTHETIC" in f for t, f in used)
        assert is_b == (page == "target-b" and bool(used)), f"{page}/{name}"
        if is_b:
            title = v["visualContainerObjects"]["title"][0]["properties"]["text"]["expr"]
            if "Measure" in title:
                body = re.search(rf"^\tmeasure '{re.escape(title['Measure']['Property'])}' =((?:.*\n)(?:\t\t\t.*\n)*)", measures, re.M)
                assert '"SYNTHETIC: ' in body[1], f"{page}/{name}"
            else:
                assert title["Literal"]["Value"].startswith("'SYNTHETIC: "), f"{page}/{name}"

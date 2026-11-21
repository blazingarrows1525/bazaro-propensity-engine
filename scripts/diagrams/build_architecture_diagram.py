"""Generate the system architecture diagram as an Excalidraw scene.

Output: docs/architecture/architecture.excalidraw. Open it at https://excalidraw.com
(menu > Open) to edit it or export an image for the deck. The PNG beside it,
docs/architecture/architecture.png, was exported from this scene with Excalidraw.

Colour code (also drawn as a legend):
    blue    real dunnhumby data and everything built from it
    purple  SYNTHETIC (Target B membership events and labels)
    green   services that run in Docker
    grey    artifacts and people

Run:  python -I scripts/diagrams/build_architecture_diagram.py
"""
from __future__ import annotations

import json
import random
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "docs/architecture/architecture.excalidraw"

COLORS = {
    "real": ("#1971c2", "#a5d8ff"),
    "synthetic": ("#6741d9", "#d0bfff"),
    "docker": ("#2f9e44", "#b2f2bb"),
    "neutral": ("#495057", "#e9ecef"),
}
W, H = 230, 110
FONT = 16
LINE = 1.25

rng = random.Random(7)          # fixed, so the file is reproducible
elements: list[dict] = []


def _base(kind, eid, x, y, w, h, stroke, bg="transparent", **extra):
    e = {"id": eid, "type": kind, "x": x, "y": y, "width": w, "height": h, "angle": 0,
         "strokeColor": stroke, "backgroundColor": bg, "fillStyle": "solid", "strokeWidth": 2,
         "strokeStyle": "solid", "roughness": 1, "opacity": 100, "groupIds": [], "frameId": None,
         "roundness": None, "seed": rng.randint(1, 2**31 - 1), "version": 1,
         "versionNonce": rng.randint(1, 2**31 - 1), "isDeleted": False, "boundElements": [],
         "updated": 1, "link": None, "locked": False}
    e.update(extra)
    return e


def text(eid, x, y, w, content, size=FONT, color="#1e1e1e", align="center", container=None):
    lines = content.split("\n")
    h = len(lines) * size * LINE
    t = _base("text", eid, x, y, w, h, color, text=content, originalText=content, fontSize=size,
              fontFamily=1, textAlign=align, verticalAlign="middle", containerId=container,
              lineHeight=LINE, baseline=round(size * 0.9))
    elements.append(t)
    return t


def box(eid, x, y, label, kind, w=W, h=H, dashed=False):
    stroke, bg = COLORS[kind]
    r = _base("rectangle", eid, x, y, w, h, stroke, bg, roundness={"type": 3},
              strokeStyle="dashed" if dashed else "solid")
    elements.append(r)
    lines = label.count("\n") + 1
    th = lines * FONT * LINE
    t = text(f"{eid}-t", x + 8, y + (h - th) / 2, w - 16, label, container=eid)
    r["boundElements"].append({"type": "text", "id": t["id"]})
    return r


def mid(b, side):
    x, y, w, h = b["x"], b["y"], b["width"], b["height"]
    return {"left": (x, y + h / 2), "right": (x + w, y + h / 2),
            "top": (x + w / 2, y), "bottom": (x + w / 2, y + h)}[side]


def arrow(eid, a, a_side, b, b_side, label=None, dashed=False, label_dx=0, label_dy=-22):
    (x1, y1), (x2, y2) = mid(a, a_side), mid(b, b_side)
    e = _base("arrow", eid, x1, y1, abs(x2 - x1), abs(y2 - y1), "#1e1e1e",
              strokeStyle="dashed" if dashed else "solid", roundness={"type": 2},
              points=[[0, 0], [x2 - x1, y2 - y1]], lastCommittedPoint=None,
              startBinding={"elementId": a["id"], "focus": 0, "gap": 4},
              endBinding={"elementId": b["id"], "focus": 0, "gap": 4},
              startArrowhead=None, endArrowhead="arrow")
    elements.append(e)
    a["boundElements"].append({"type": "arrow", "id": eid})
    b["boundElements"].append({"type": "arrow", "id": eid})
    if label:
        text(f"{eid}-l", (x1 + x2) / 2 - 80 + label_dx, (y1 + y2) / 2 + label_dy, 160, label, size=13,
             color="#495057")
    return e


def build():
    text("title", 40, 20, 900, "Bazaro Propensity Engine — system architecture", size=28, align="left")

    raw = box("raw", 40, 270, "dunnhumby raw CSVs\n2,500 households\n711 days · REAL", "real")
    canon = box("canon", 320, 270, "Canonical layer\nSQLite + parquet\n12 tables · 23 checks", "real")

    a1 = box("a1", 600, 120, "Target A labels\nprivate-label buy\nwithin 30 days", "real")
    a2 = box("a2", 880, 120, "Point-in-time features\n62 · days before cutoff", "real")
    a3 = box("a3", 1160, 120, "Logistic · LightGBM\n+ isotonic calibration\nrolling origin · SHAP", "real")

    b1 = box("b1", 600, 440, "Membership generator\nfixed seed\nSYNTHETIC events", "synthetic")
    b2 = box("b2", 880, 440, "Target B labels\njoin within 90 days\n+ 37 real features", "synthetic")
    b3 = box("b3", 1160, 440, "LightGBM + isotonic\nvs spend rule, logistic\nSYNTHETIC labels", "synthetic")

    art = box("art", 1440, 280, "Model bundles\n(gitignored)\n+ report JSON", "neutral")

    frame = _base("rectangle", "frame", 1700, 90, 300, 560, COLORS["docker"][0], strokeStyle="dashed",
                  roundness={"type": 3})
    elements.append(frame)
    text("frame-l", 1700, 100, 300, "docker compose\n(also on a laptop)", size=14, color=COLORS["docker"][0])

    api = box("api", 1735, 160, "Scoring API\nFastAPI · :8000\nprobability + reasons", "docker")
    dash = box("dash", 1735, 470, "Dashboard\nStreamlit · :8501\nA and B kept apart", "docker")
    user = box("user", 2070, 470, "Analyst /\nmarketer", "neutral", w=160)

    arrow("r1", raw, "right", canon, "left")
    arrow("r2", canon, "right", a1, "left", "transactions,\ncampaigns", label_dx=-115, label_dy=-45)
    arrow("r3", canon, "right", b1, "left", "real households\nand behaviour", label_dx=-115, label_dy=5)
    arrow("r4", a1, "right", a2, "left")
    arrow("r5", a2, "right", a3, "left")
    arrow("r6", b1, "right", b2, "left")
    arrow("r7", b2, "right", b3, "left")
    arrow("r8", a3, "right", art, "left")
    arrow("r9", b3, "right", art, "left")
    arrow("r10", art, "right", api, "left", "bundles,\nread-only", label_dx=-120, label_dy=-55)
    arrow("r11", art, "right", dash, "left", "reports", label_dx=-120, label_dy=15)
    arrow("r12", dash, "top", api, "bottom", "HTTP scoring", label_dx=90, label_dy=-10)
    arrow("r13", user, "left", dash, "right")

    y = 690
    text("legend", 40, y, 200, "Legend", size=18, align="left")
    for i, (kind, label) in enumerate([("real", "real dunnhumby data"), ("synthetic", "SYNTHETIC (Target B only)"),
                                       ("docker", "runs in Docker"), ("neutral", "artifacts and people")]):
        stroke, bg = COLORS[kind]
        x = 40 + i * 290
        elements.append(_base("rectangle", f"lg-{kind}", x, y + 36, 28, 22, stroke, bg, roundness={"type": 3}))
        text(f"lg-{kind}-t", x + 38, y + 37, 240, label, size=15, align="left")

    return {"type": "excalidraw", "version": 2, "source": "bazaro scripts/diagrams/build_architecture_diagram.py",
            "elements": elements, "appState": {"viewBackgroundColor": "#ffffff", "gridSize": None}, "files": {}}


if __name__ == "__main__":
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(build(), indent=1), encoding="utf-8")
    print(f"wrote {OUT} ({len(elements)} elements)")

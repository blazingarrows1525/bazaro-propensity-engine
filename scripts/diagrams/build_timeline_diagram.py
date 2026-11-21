"""Generate the leakage-safe evaluation timeline as an Excalidraw scene.

Output: docs/architecture/evaluation_timeline.excalidraw (+ a PNG exported from it with
Excalidraw). Reuses the drawing helpers of build_architecture_diagram.py.

What it shows, to scale on the dunnhumby day axis (1 to 711):
    one observation   features use only days before the cutoff; the label reads the 30 days after
    Target A split    train / valid / test on campaign start day, test scored once
    Target B split    train / valid / test on scoring day, with 90-day gaps between folds

Run:  python -I scripts/diagrams/build_timeline_diagram.py
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import build_architecture_diagram as d  # noqa: E402

OUT = d.ROOT / "docs/architecture/evaluation_timeline.excalidraw"
X0, X1 = 260, 1660            # pixels for day 1 and day 711
GOLD = ("#e8590c", "#ffd8a8")


def x(day):
    return X0 + (day - 1) * (X1 - X0) / 710


def band(eid, d0, d1, y, label, kind, h=64, dashed=False, colors=None):
    stroke, bg = colors or d.COLORS[kind]
    r = d._base("rectangle", eid, x(d0), y, max(x(d1) - x(d0), 4), h, stroke, bg, roundness={"type": 3},
                strokeStyle="dashed" if dashed else "solid")
    d.elements.append(r)
    if label:
        d.text(f"{eid}-t", x(d0) + 4, y + (h - 2 * 15 * d.LINE) / 2, max(x(d1) - x(d0) - 8, 60), label, size=15)
    return r


def build():
    d.elements.clear()
    d.rng.seed(11)
    d.text("title", 40, 20, 1200, "How the models are kept honest — evaluation on the day axis", size=28, align="left")

    # day axis
    axis_y = 110
    d.elements.append(d._base("line", "axis", X0, axis_y, X1 - X0, 0, "#495057", points=[[0, 0], [X1 - X0, 0]],
                              lastCommittedPoint=None, startBinding=None, endBinding=None,
                              startArrowhead=None, endArrowhead=None))
    for day in (1, 120, 224, 316, 412, 504, 587, 711):
        d.elements.append(d._base("line", f"tick{day}", x(day), axis_y - 6, 0, 12, "#495057",
                                  points=[[0, 0], [0, 12]], lastCommittedPoint=None, startBinding=None,
                                  endBinding=None, startArrowhead=None, endArrowhead=None))
        d.text(f"tl{day}", x(day) - 30, axis_y - 34, 60, str(day), size=14, color="#495057")
    d.text("axis-l", 40, axis_y - 12, 200, "day", size=16, align="left", color="#495057")

    # one observation
    y1 = 170
    d.text("r1", 40, y1 + 18, 210, "One Target A\nobservation", size=17, align="left")
    band("feat", 1, 412, y1, "features: only days before the cutoff", "real")
    band("out", 412, 442, y1, "", "real", colors=GOLD)
    d.text("out-l", x(442) + 12, y1 + 10, 330, "label: private-label buy\nin days 412 to 442", size=15, align="left")
    d.elements.append(d._base("line", "cut", x(412), y1 - 20, 0, 104, "#c92a2a", strokeStyle="dashed",
                              points=[[0, 0], [0, 104]], lastCommittedPoint=None, startBinding=None,
                              endBinding=None, startArrowhead=None, endArrowhead=None))
    d.text("cut-l", x(412) - 90, y1 + 88, 180, "cutoff = campaign start", size=14, color="#c92a2a")

    # Target A split
    y2 = 320
    d.text("r2", 40, y2 + 18, 210, "Target A split\n(real labels)", size=17, align="left")
    band("a-tr", 224, 477, y2, "train: campaigns\nup to day 477", "real")
    band("a-va", 504, 575, y2, "valid: early stop,\ncalibration", "real")
    band("a-te", 587, 659, y2, "test: scored\nonce", "real", colors=GOLD)
    d.text("a-roll", x(224), y2 + 76, 1100, "Rolling-origin check: retrain at days 412, 504 and 587 "
           "on labels fully observed before each origin", size=14, align="left", color="#495057")

    # Target B split
    y3 = 470
    d.text("r3", 40, y3 + 18, 210, "Target B split\n(SYNTHETIC labels)", size=17, align="left")
    band("b-tr", 120, 316, y3, "train: scoring\ndays 120 to 316", "synthetic")
    band("b-g1", 316, 428, y3, "90-day gap", "neutral", dashed=True)
    band("b-va", 428, 456, y3, "valid", "synthetic")
    band("b-g2", 456, 568, y3, "90-day gap", "neutral", dashed=True)
    band("b-te", 568, 596, y3, "test", "synthetic", colors=GOLD)
    d.text("b-note", x(120), y3 + 76, 1200, "Each label looks 90 days ahead, so every fold's outcomes close "
           "before the next fold begins", size=14, align="left", color="#495057")

    return {"type": "excalidraw", "version": 2, "source": "bazaro scripts/diagrams/build_timeline_diagram.py",
            "elements": d.elements, "appState": {"viewBackgroundColor": "#ffffff", "gridSize": None}, "files": {}}


if __name__ == "__main__":
    OUT.write_text(json.dumps(build(), indent=1), encoding="utf-8")
    print(f"wrote {OUT} ({len(d.elements)} elements)")

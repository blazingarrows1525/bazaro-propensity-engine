"""Generate the frontend architecture and deployment topology diagrams as Excalidraw scenes.

Outputs (open at https://excalidraw.com, menu > Open, to edit or export an image):
    docs/frontend/FRONTEND_ARCHITECTURE.excalidraw
    docs/frontend/DEPLOYMENT_TOPOLOGY.excalidraw

Reuses the drawing helpers and colour code of build_architecture_diagram.py
(blue real data, purple SYNTHETIC, green Docker services, grey artifacts and people).

Run:  python -I scripts/diagrams/build_frontend_diagrams.py
"""
from __future__ import annotations

import importlib.util
import json
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
spec = importlib.util.spec_from_file_location("arch", HERE / "build_architecture_diagram.py")
d = importlib.util.module_from_spec(spec)
spec.loader.exec_module(d)


def scene():
    return {"type": "excalidraw", "version": 2, "source": "bazaro scripts/diagrams/build_frontend_diagrams.py",
            "elements": list(d.elements), "appState": {"viewBackgroundColor": "#ffffff", "gridSize": None}, "files": {}}


def frontend():
    d.elements.clear()
    d.text("title", 40, 20, 1100, "Bazaro web app — how the frontend talks to the model", size=28, align="left")
    browser = d.box("browser", 40, 150, "Browser\nlanding + workspace\nno API URL, no secrets", "neutral")
    web = d.box("web", 340, 120, "web (Next.js 16)\nServer Components\nstatic analytics pages\nfrom the aggregate export", "docker", w=260, h=170)
    bff = d.box("bff", 340, 330, "Route Handlers (BFF)\n/api/health  /api/models\n/api/score/target_a|target_b\nZod, 5 records, 64 KB, 10 s", "docker", w=260, h=150)
    api = d.box("api", 680, 330, "api (FastAPI)\ncalibrated LightGBM\nTreeSHAP reasons", "docker", w=240, h=130)
    models = d.box("models", 1000, 330, "artifacts/models\nread-only mount\nMANIFEST.json + SHA256", "neutral", w=240, h=130)
    export = d.box("export", 680, 120, "Aggregate export\nsrc/data/generated/*.json\nallowlisted, privacy-tested", "real", w=240, h=130)
    reports = d.box("reports", 1000, 120, "Committed reports\nreports/evaluation\nreports/synthetic", "real", w=240, h=130)
    tb = d.box("tb", 680, 530, "Target B results\nlabelled SYNTHETIC\nin every view and score", "synthetic", w=240, h=110)
    dash = d.box("dash", 340, 530, "dashboard (Streamlit)\nlegacy, kept until\nparity is accepted", "neutral", w=260, h=110, dashed=True)
    d.arrow("a1", browser, "right", web, "left", "pages")
    d.arrow("a2", browser, "right", bff, "left", "fetch /api/*", label_dy=14)
    d.arrow("a3", bff, "right", api, "left", "http://api:8000")
    d.arrow("a4", api, "right", models, "left", "verify, then load")
    d.arrow("a5", reports, "left", export, "right", "export_web_data.py")
    d.arrow("a6", export, "left", web, "right", "build time")
    d.arrow("a7", dash, "right", api, "left", dashed=True)
    d.arrow("a8", api, "bottom", tb, "top", dashed=True)
    d.text("note", 40, 690, 1200, "The browser never calls FastAPI directly. TypeScript never re-implements the model: "
           "probabilities, calibration and explanations come only from the API.", size=16, align="left")
    return scene()


def deployment():
    d.elements.clear()
    d.text("title", 40, 20, 1100, "Deployment topology — what runs where", size=28, align="left")
    d.text("local-h", 40, 80, 500, "v1: local Docker Compose (official)", size=20, align="left")
    web = d.box("web", 40, 130, "web :3000\n(BAZARO_WEB_PORT)", "docker", w=200, h=90)
    api = d.box("api", 290, 130, "api :8000\n(BAZARO_PORT)", "docker", w=200, h=90)
    dash = d.box("dash", 540, 130, "dashboard :8501\nlegacy", "docker", w=200, h=90, dashed=True)
    m = d.box("m", 290, 260, "artifacts/models\nread-only, api only", "neutral", w=200, h=90)
    tools = d.box("tools", 540, 260, "tools profile\npipeline, tests,\nweb-tests, web-e2e", "docker", w=200, h=90)
    d.arrow("l1", web, "right", api, "left", "api:8000")
    d.arrow("l2", dash, "left", api, "right", dashed=True)
    d.arrow("l3", api, "bottom", m, "top")
    d.text("pub-h", 820, 80, 520, "Prepared, not deployed: analytics-only preview", size=20, align="left")
    pub = d.box("pub", 820, 130, "web-public :3001\nsame image, no API\nno model, no row data", "real", w=240, h=110)
    d.text("pub-n", 820, 260, 460, "Candidate host: Vercel Hobby, only if the owner\nconfirms personal / non-commercial use (O-2).",
           size=16, align="left")
    d.text("blk-h", 40, 400, 900, "Blocked: public live scoring", size=20, align="left")
    blk = d.box("blk", 40, 450, "API on Render Free or Selfhost.dev\nneeds: licence for hosted model (O-3),\nprivate checksummed artifact store,\n"
                "API token auth, rate limits (O-4)", "neutral", w=420, h=140, dashed=True)
    d.text("blk-n", 500, 470, 760, "Render Free: 512 MB, 0.1 CPU, sleeps after 15 min, ~1 min wake-up, ephemeral disk.\n"
           "Selfhost.dev: whole Compose stack, ~$0.02/hour (~$14 per 30 days) after a $5 credit.\n"
           "Measured API footprint: 124 MiB after three 1,000-row batches.", size=16, align="left")
    _ = blk
    return scene()


if __name__ == "__main__":
    out = ROOT / "docs/frontend"
    for name, build in (("FRONTEND_ARCHITECTURE.excalidraw", frontend), ("DEPLOYMENT_TOPOLOGY.excalidraw", deployment)):
        (out / name).write_text(json.dumps(build(), indent=1), encoding="utf-8")
        print(f"wrote docs/frontend/{name}")

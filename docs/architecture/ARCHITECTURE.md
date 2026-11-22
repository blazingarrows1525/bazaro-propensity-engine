# System architecture

![System architecture](architecture.png)

The source is `architecture.excalidraw`, which `scripts/diagrams/build_architecture_diagram.py`
generates. The PNG was exported from that scene with Excalidraw. To change the diagram, edit the
script and rerun it, or open the `.excalidraw` file at excalidraw.com and export again.

Colours: blue is real dunnhumby data, purple is SYNTHETIC (Target B only), green runs in
Docker, grey is artifacts and people.

## 1. Data layer (real)

| Stage | Code | What it guarantees |
|---|---|---|
| Raw CSVs | `data/raw/` (gitignored, checksummed) | Never modified; provenance in `docs/data_sourcing/DATASET_MANIFEST.csv` |
| Canonical layer | `scripts/build_canonical_db.py`, `src/bazaro/db/canonical.py` | 12 tables in SQLite and parquet. 23 checks covering keys, links between tables and value ranges, and the build fails if any check fails. |

The canonical `fact_membership` table stays empty, because dunnhumby has no membership data.

## 2. Target A pipeline (real)

1. **Labels** (`src/bazaro/labels/target_a.py`). There is one row per household, campaign and target category. It is positive if the household buys private label in that category within days [*cutoff*, *cutoff* + 30]. Rows without a complete follow-up window are excluded.
2. **Features** (`src/bazaro/features/point_in_time.py`). There are 62 features in six families, all computed from days before the cutoff. Unit tests and a real-data audit confirm that changing the future leaves every feature unchanged.
3. **Models**. A dummy model, a logistic regression and LightGBM. Early stopping and isotonic calibration use the validation fold only.
4. **Evaluation**. A chronological split with the test fold scored once, a rolling-origin check over three campaign waves, segment breakdowns, SHAP explanations, and a price-tier premium sensitivity.

## 3. Target B pipeline (SYNTHETIC labels on real households)

1. **Generator** (`src/bazaro/synthetic/membership.py`, fixed seed). Each eligible household gets a weekly chance to join, driven by its real behaviour before that week, time effects, a hidden taste for memberships and randomness. Every household gets one explicit record, and nobody joins twice.
2. **Labels** (`src/bazaro/labels/target_b.py`). On monthly scoring days, only eligible non-members are scored. A row is positive if the household joins within 90 days, and rows need a complete follow-up window. 13 integrity checks run on every build.
3. **Features** (`src/bazaro/features/target_b.py`). There are 37 features of real behaviour, computed as of the scoring day. No membership field is a feature.
4. **Models**. A spend rule, a logistic regression and LightGBM, on a chronological split with 90-day gaps between folds.

## 4. Serving (Docker)

| Service | Image | Reads | Exposes |
|---|---|---|---|
| `api` | `Dockerfile` | model bundles, mounted read-only; committed report JSON | `:8000` `/health`, `/models`, `/score/{target}` |
| `dashboard` | `Dockerfile.dashboard` | committed aggregate reports; the API over the Docker network | `:8501` five pages (legacy, kept until the web app is accepted) |
| `web` | `Dockerfile.web` (context `apps/web` only) | the allowlisted aggregate export, built into the pages; the API over the Docker network via its server-side BFF | `:3000` landing, methodology, eight workspace pages, `/api/*` proxy |
| `web-public` | same image, no API configured | the aggregate export only | `:3001` analytics-only preview (profile `public-preview`) |

- **Startup order:** The dashboard starts only after the API passes its health check. The web app
  starts after the API but never waits for it: its analytics work without the API.
- **Users:** All containers run as a non-root user.
- **Versions:** Python images are pinned to the versions that trained the model bundles; the web
  image pins Node 26 LTS and every npm package through its lockfile.
- **Model versions:** The API checks each bundle against `artifacts/models/MANIFEST.json`
  (SHA256 and library versions) before loading it, and reports only verified versions.
- **Contents:** No image contains licensed rows; only the API container sees model files, through
  a read-only mount.

The frontend architecture is documented in `docs/frontend/IMPLEMENTATION_ARCHITECTURE.md`, with an
editable diagram in `docs/frontend/FRONTEND_ARCHITECTURE.excalidraw`.

## 5. Where provenance is enforced

| Layer | Mechanism |
|---|---|
| Data | Synthetic rows carry `is_synthetic` and `provenance` columns and live in `data/synthetic/`, apart from the canonical data |
| Reports | Every Target B report opens with a SYNTHETIC banner |
| API | `MODEL_SPECS` attaches provenance to every response and a disclaimer to every Target B response |
| Dashboard | Target A and Target B have separate pages and panels, and every Target B view shows the banner |
| Web export | `src/bazaro/webexport.py` fixes provenance per document (REAL / SYNTHETIC / EXTERNAL STUDY) and refuses identifiers, row-level records and paths |
| Web app | Provenance badges in text, the SYNTHETIC banner above every Target B metric and inside every Target B score; X5 shown only as an external study |
| Tests | Tests check that the Target B page and API responses carry the SYNTHETIC marker |

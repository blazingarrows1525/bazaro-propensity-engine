# ENVIRONMENT & CAPABILITIES REPORT — Day 1

> Verified on 2026-11-12 by running actual commands in the workspace. No value in this
> file is assumed; each was produced by a command whose output was inspected.

## 1. Host / runtime

| Item | Value | How verified |
|---|---|---|
| OS | Windows 11 Home Single Language (10.0.26300) | environment report |
| Shell | PowerShell (primary) + Git Bash (POSIX) | environment report |
| Working directory | `C:\Users\ASUS\Desktop\propel intern main` | `pwd` |
| Python | 3.10.11 | `python --version` |
| pip | 26.2 | `pip --version` |
| CPU cores | 16 | `os.cpu_count()` |
| Free disk (C:) | ~299 GB free of ~750 GB | `shutil.disk_usage` |
| Git | 2.54.0.windows.1 (repo initialised Day 1) | `git --version` |
| GitHub CLI (`gh`) | 2.83.1 — **auth state not yet verified** | `gh --version` |

## 2. Python libraries present (no install needed)

`pandas`, `numpy`, `pyarrow`, `scikit-learn`, `lightgbm`, `xgboost`, `shap`,
`fastapi`, `streamlit`, `pytest`, `matplotlib`, `requests` — all import successfully.

## 3. Libraries NOT present (install only if/when justified)

| Library | Prompt role | Plan |
|---|---|---|
| `polars` | larger-data processing | Not needed yet; pandas + pyarrow cover expected scale. Install only if a dataset is large enough to need it. |
| `duckdb` | local analytical DB | Install when canonical layer / joins warrant it (Day 5–6). |
| `pandera` | schema/data validation | Install at Day 6 (validation pipeline). |
| `ydata-profiling` | profiling | Optional; only if it adds value over hand-written profiles. |
| `mlflow` | experiment tracking | Stretch (P2) only. |

**Policy:** do not bulk-install the whole stack. Install per phase, record versions in `requirements.txt` as they are added.

## 4. Dataset-discovery capabilities (honest disclosure — prompt §28 / Part II)

| Channel | Available? | Notes |
|---|---|---|
| **WebSearch** | ✅ Yes | Tool present. **Results are US-only region.** Good for primary-source discovery; India-region-gated pages may rank lower. |
| **WebFetch** | ✅ Yes | Fetches + summarises public pages. **Fails on authenticated / login-gated / localhost URLs.** Cross-host redirects returned, not followed. |
| **Kaggle CLI** | ❌ **Not installed** | `kaggle` command not found. Kaggle **dataset/competition pages** can still be read via WebFetch, but **programmatic download is not available** without installing the CLI and the user providing credentials (`kaggle.json`). I will **not** ask for a private token in chat/code. Kaggle acquisition will be documented as a **manual step** for the user where needed. |
| **GitHub `gh` CLI** | ⚠️ Installed, auth unverified | Public repo pages readable via WebFetch; `gh` API usable if authenticated. |
| **Direct HTTP download** (`requests`) | ✅ Yes | For genuinely open, unauthenticated files (e.g. UCI `.xlsx`), subject to licence + size checks first. |

**What I cannot do, stated plainly:**
- I cannot crawl "the entire internet"; I perform a documented multi-channel search and log coverage + gaps.
- I cannot bypass logins, rate limits, registration gates or paywalls, and will not try.
- I cannot programmatically pull Kaggle data without the CLI + user-provided credentials; such datasets are flagged **registration-gated** and handled as manual acquisition.
- WebSearch is US-region; some India-specific portals may be under-represented — I will query `data.gov.in` and Indian sources directly by URL to compensate.

## 5. Immediate consequences for the dataset plan

- Prefer candidates with **open, directly downloadable, unauthenticated** files and clear licences (e.g. UCI) for *acquisition*, while still evaluating registration-gated sets (dunnhumby, Instacart, Favorita) for *fit*.
- Any Kaggle-hosted recommendation ships with an explicit manual-acquisition note, not a claimed automated download.

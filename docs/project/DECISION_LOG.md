# DECISION LOG

> Every material decision: what, why, alternatives, assumptions, limitations.

| ID | Date | Decision | Why | Alternatives considered | Assumptions / limitations |
|---|---|---|---|---|---|
| D-01 | 2026-11-12 | Build the project **in the working directory itself** (not a nested `Bazaro-Propensity-Engine/`). | The working dir `propel intern main` is already the project root and was empty. | Nested folder per prompt example. | None material. |
| D-02 | 2026-11-12 | Extract PDF text with **PyMuPDF to UTF-8 files**, keep originals in `references/`. | The Read tool's PDF image renderer (pdftoppm) is absent; Windows console raised cp1252 errors on `≥`. | Install poppler; read via another tool. | Extracted text is the working copy; originals remain authoritative. |
| D-03 | 2026-11-12 | **Install Python packages per phase**, not up front. | Prompt §9.1: smallest reliable stack; avoid bloat. | Install full stack now. | `polars`/`duckdb`/`pandera` added when their phase arrives. |
| D-04 | 2026-11-12 | Treat **Kaggle datasets as registration-gated**: evaluate fit via public pages, document manual acquisition, do **not** request tokens in chat/code. | Kaggle CLI absent; prompt §5.2A/§8 privacy rules. | Ask user to paste `kaggle.json` (rejected — unsafe). | Kaggle data not auto-downloadable this session. |
| D-05 | 2026-11-12 | Present the 21-day sprint as an **execution plan aligned to the brochure**, overlapping the exam/festival break, **not assuming mentor availability**. | Brochure shows break Sat 14 Nov–Sun 13 Dec; prompt §4.3. | Treat sprint as the whole calendar (rejected — misrepresents schedule). | Mentor escalation may be delayed by the break. |

<!-- Dataset decisions (primary/fallback) appended after discovery + Friday gate. -->

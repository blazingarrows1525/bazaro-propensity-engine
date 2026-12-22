# Design system

> **Since 2026-12-22 the direction is [Art Direction V3, "Own label"](redesign-v3/ART_DIRECTION_V3.md) (D-30):** one
> 3D scene behind the pages, flat colour grounds with one ink, depth only on things to touch, solid lines for real
> data and dashed or hatched ones for simulated data. The [V3 audit](redesign-v3/AUDIT.md) records what changed and
> what was measured. Where this page and `apps/web/src/app/globals.css` disagree, `globals.css` is right.

Direction before V3: Swiss editorial minimalism with Bauhaus geometry; one restrained aurora wash and one 3D
object on the landing page only (see `VISUAL_DIRECTION.md`). Light theme only in v1.
Source of truth: `apps/web/src/app/globals.css`; chart colours mirror it in `src/lib/tokens.ts`
and `tokens.test.ts` fails if they drift or if any listed pair loses WCAG contrast.

## Tokens

| Token | Value | Tailwind class | Use | Contrast on paper |
|---|---|---|---|---|
| `--background` | `#fbfbf8` | `bg-background` | canvas | — |
| `--surface` | `#ffffff` | `bg-surface` | panels, charts | — |
| `--surface-muted` | `#eef1f4` | `bg-surface-muted` | table heads, quiet areas | — |
| `--foreground` | `#14213d` | `text-foreground` | text, numbers, primary buttons | 15.4:1 |
| `--text-muted` | `#4a5568` | `text-muted-foreground` | body copy, captions | 7.3:1 |
| `--target-a` / `-tint` | `#2a6f97` / `#e3eef5` | `text-target-a` … | Target A, always with "REAL" | 5.3:1 (4.7:1 on tint) |
| `--target-b` / `-deep` / `-tint` | `#7a4f8c` / `#4b2e5a` / `#f0e8f4` | `text-target-b-deep` … | Target B, always with "SYNTHETIC" | 6.1:1 (9.6:1 deep on tint) |
| `--external` / `-tint` | `#4a5568` / `#e9ecef` | `text-external` | X5 study, always with "EXTERNAL STUDY" | 7.3:1 |
| `--accent-gold` | `#c08a2a` | `bg-gold` | fills, reference lines, hero arc — never text on paper | 2.9:1 |
| `--accent-gold-text` | `#8a5f12` | `text-gold-text` | gold text | 5.4:1 |
| `--baseline` | `#8a8a8a` | — | dashed baseline series | — |
| `--warning` / `-tint` | `#8a4b00` / `#fbf1e0` | — | caveats (icon + "Caveat") | 6.6:1 |
| `--danger` / `-tint` | `#a63a32` / `#f8e7e5` | — | errors | 6.2:1 |
| `--success` / `-tint` | `#2f6f4e` / `#e4f1ea` | — | loaded, passed | 5.8:1 |
| `--border-subtle` | `#d5dbe1` | `border-border-subtle` | decorative hairlines | 1.35:1 (decorative) |
| `--border-control` | `#7b8794` | `border-border-control` | inputs, buttons | 3.5:1 (≥ 3:1 non-text) |
| `--focus-ring` | `#14213d` | `outline` | 2 px focus outline, 2 px offset | 15.4:1 |

Radius: `rounded-control` 4 px, `rounded-card` 8 px. Spacing: Tailwind 4 px scale. One shadow level,
for overlays only. Sidebar 248 px (`w-62`), 64 px collapsed; drawer below 1024 px.

## Typography

Space Grotesk (display, KPI values) and Inter (body, tables, charts) through `next/font/google`,
self-hosted at build time. `tabular-nums` on all metrics and tables. Body 16 px / 1.6; chart labels
12 px minimum. `.eyebrow` for section labels (12 px, 0.12em tracking, uppercase).

## Components

| Component | File | Notes |
|---|---|---|
| `ProvenanceBadge` | provenance/provenance.tsx | REAL / SYNTHETIC / EXTERNAL STUDY, text + icon |
| `SyntheticBanner` | provenance/provenance.tsx | `role="note"`, named "Synthetic data notice" |
| `Caveat`, `ExternalStudyNote` | provenance/provenance.tsx | icon + the word "Caveat" / "EXTERNAL STUDY" |
| `PageHeader`, `Section`, `Panel`, `Metric`, `MetricGrid`, `Period`, `Prose` | dashboard/layout.tsx | page rhythm; metrics with optional definition popover |
| `Definition` | ui/definition.tsx | Radix Popover: click/tap/Enter, Escape closes, focus returns |
| `Button`, `ButtonLink` | ui/button.tsx | 44 px default (`md`), 36 px `sm`, 48 px `lg`; primary, secondary, ghost |
| `Sheet` | ui/sheet.tsx | Radix Dialog: focus trap, Escape, focus return |
| `DataTable` | tables/data-table.tsx | caption, row headers, labelled scroll region |
| `ChartFrame` | charts/chart-frame.tsx | title, definition, provenance, source, summary, "View data table" |
| `ColumnChart`, `BarListChart`, `LineChart`, `SeriesLegend` | charts/charts.tsx | no animation; dashed/marker distinction |
| `ErrorState`, `NotConfiguredState`, `UnreachableState`, `Skeleton` | feedback/states.tsx | honest states |
| `ApiStatus`, `ModelStatusPanel` | shell/api-status.tsx, system/model-status.tsx | "responded" vs "all models loaded" |
| `BrandMark` | shell/brand.tsx | original square + quarter-arc + dot |
| `WithheldNotice`, `WithheldPage` | provenance/withheld.tsx | public build only: "Results withheld" note (`role="note"`) and the page shell that lists what the local build shows, with no values |
| `LineageDiagram`, `ArchitectureDiagram` | diagrams/*.tsx | static SVG with a text equivalent; X5 drawn as a separate source |

## Chart grammar

Target A blue, Target B plum, baseline grey dashed, brief targets gold dashed reference lines,
warnings amber. Series are also distinguished by dash pattern and marker (circle / square).
Every chart has a title, a definition, its provenance, its source report and a data table.

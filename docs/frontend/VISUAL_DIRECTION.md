# Visual direction (proposal for review)

Input: the style inventory transcribed in the master prompt (the reference images themselves were not
available), the existing light deck (`deck.css`), the Streamlit theme, and the mentor's instruction:
light, minimal, not overloaded.

## 1. Direction

**Swiss editorial minimalism with Bauhaus geometry**, for both the landing page and the workspace.
The landing page adds one sculptural 3D object and a faint aurora wash behind the hero only. The
workspace has no decorative effects: grid, type, numbers, charts.

What each style contributes:

| Style | Use |
|---|---|
| Swiss design | 12-column grid, strict left alignment, a short type scale, generous but bounded whitespace |
| Editorial | Large Space Grotesk headlines, short standfirsts, numbered sections, pull-quote style callouts for caveats |
| Minimalism | One accent per view; surfaces separated by hairlines rather than shadows |
| Bauhaus | The brand mark and section markers built from circle, square and quarter-arc; the 3D hero uses the same primitives |
| Vector art | Flat SVG diagrams for the pipeline, lineage and the 3D fallback |
| Aurora (accent) | One soft gradient behind the hero's 3D object; never behind text or data |
| Isometric (diagrams only) | Optional for the architecture preview |

Rejected, with reasons: neumorphism and skeuomorphism (weak control boundaries); glassmorphism beyond a
single overlay (contrast); Memphis, pop art, graffiti, maximalism, Y2K, cyberpunk, vaporwave,
psychedelic, glitch, anti-design (noise over clarity, conflicts with the mentor's brief); Victorian,
steampunk, grunge, Art Nouveau, Ukiyo-e (wrong tone); handwriting (never for data or controls); liquid
chrome and 3D inflated (at most a material hint on the single hero object).

## 2. Brand mark

A geometric mark drawn for the project: a square basket outline holding a rising quarter-arc (the
purchase window) and a dot (the household). Original SVG, no third-party logo. "Bazaro" is a fictional
retailer, so the mark carries no claim of an existing brand.

## 3. Colour roles (existing palette kept, contrast measured on paper `#FBFBF8`)

| Role | Value | Contrast | Use |
|---|---|---|---|
| Background (paper) | `#FBFBF8` | — | Page background |
| Surface muted | `#EEF1F4` | — | Alternating bands, table headers |
| Foreground (ink) | `#14213D` | 15.4:1 | Headlines, numbers, primary buttons |
| Muted text | `#4A5568` | 7.3:1 | Body copy, captions |
| Target A — REAL | `#2A6F97`, tint `#E3EEF5` | 5.3:1 (4.7:1 on tint) | Target A series, badges, eyebrow labels, always with the word REAL |
| Target B — SYNTHETIC | `#7A4F8C`, deep `#4B2E5A`, tint `#F0E8F4` | 6.1:1 (9.6:1 deep on tint) | Target B series and the SYNTHETIC banner, always with the word SYNTHETIC |
| Accent (gold) | `#C08A2A` fills; `#8A5F12` for text | 2.9:1 fill only / 5.4:1 text | Brief-target reference lines, the hero highlight. Never as text at `#C08A2A` |
| Baseline | `#8A8A8A` series, dashed | — | Dummy/logistic/rule comparisons |
| Warning | `#8A4B00` text on amber tint, with an icon and the word "Caveat" | 6.6:1 | Caveats (TypeA concentration, calibration needs recent data) |
| Danger | `#A63A32` | 6.2:1 | Errors, API unreachable |
| Success | `#2F6F4E` | 5.8:1 | Model loaded, checks passed |
| Hairline | `#D5DBE1` | 1.35:1 (decorative only) | Dividers. Input and control borders use a darker `#7B8794`-class value to meet the 3:1 non-text contrast rule |
| External study (X5) | neutral slate with the text "External study" | — | X5 uplift only, never blue or plum |

A dark theme is out of scope for v1.

## 4. Typography

- Display: **Space Grotesk** (headings, KPI values); body and data: **Inter**, both through
  `next/font/google` (self-hosted at build time, no runtime font request), matching the deck.
- `font-variant-numeric: tabular-nums` for every metric, table and axis.
- Scale (rem): 0.75, 0.875, 1, 1.125, 1.5, 2, 3, 4.5 (landing hero only). Body 1rem/1.6.
- Chart labels never below 12 px.

## 5. Layout, shape and depth

- Spacing scale in 4 px steps; content max width 1200 px in the workspace, 1280 px on the landing page.
- Radius: 4 px controls, 8 px cards; no pill-shaped cards.
- Depth: hairline borders; one shadow level, used for overlays (dialogs, popovers) only.
- Workspace sidebar 248 px (collapsible to 64 px); below 1024 px it becomes a drawer.

## 6. Motion

- Landing page: headline and sections fade/rise once on entry (≤ 300 ms, ≤ 12 px). The 3D object
  rotates slowly while visible and responds to the pointer with low amplitude on desktop only.
- Workspace: no entrance animation on data. Only state transitions (drawer, tooltip, tab underline).
- Reduced motion: no transforms, no parallax, 3D static (first frame), crossfades only.

## 7. 3D hero concept: "From basket to better decisions"

One procedural composition, about the size of the hero's right column:

- A square open basket frame (thin extruded edges) in ink.
- Five to seven unbranded product blocks (boxes and cylinders) in paper, blue and plum tints, resting in
  and around it.
- A gold quarter-arc rising out of the basket, standing for the purchase window, and a small orbit of
  points standing for household signals.
- Soft key light plus ambient light; no real-time shadows, no post-processing, no textures.

Fallback: the same composition as a flat SVG, rendered first in the reserved box and kept when WebGL is
unavailable, on small screens, or with reduced motion. The 3D scene never sits behind text, and nothing
essential depends on it.

## 8. What stays the same as the existing material

The deck's ink/paper/blue/plum palette, Space Grotesk + Inter, the REAL/SYNTHETIC wording, and the
"propensity is not uplift" caveat, so the slides, the Streamlit dashboard and the new frontend read as
one project.

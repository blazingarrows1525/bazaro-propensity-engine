# Asset register — experience upgrade

**Nothing was downloaded and no package was added.** `apps/web/package.json`, its lock file and
`apps/web/public/` are unchanged since `704b74b`. The register for everything already in the app is
[`visual-upgrade/ASSET_REGISTER.md`](../visual-upgrade/ASSET_REGISTER.md).

| New or rebuilt | Where | Source | Licence |
|---|---|---|---|
| The instrument: base, basket, products, glass ring, paths, two scales, cut-off plate | `observatory/geometry.ts`, `parts.tsx` | built in code from three.js shapes; no model file | project code |
| Materials and light | `observatory/materials.ts` | three.js built-in materials; the studio light is five plain panels built in code | project code; three.js is MIT |
| Drawings of the instrument: whole, open, one per chapter | `landing/hero-fallback.tsx` | inline SVG written by hand | project code |
| Bar lists, contribution bars, share bar, fold timeline, lineage drawing | `charts/`, `diagrams/` | HTML, CSS and SVG; values come from the project's own export | project code |
| `moodboard.jpg` | this folder | design sketches made for this upgrade; not used by the app | project asset |
| `baseline/`, `after/` | this folder | captures of this site | project asset |

The scene and its drawings carry no data values, and say so in their caption.

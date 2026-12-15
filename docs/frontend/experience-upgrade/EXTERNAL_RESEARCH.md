# External research — experience upgrade

Accessed 2026-12-15. Sites were opened in desktop Chrome on a fast laptop. "Observed" means seen on screen.
No code, asset or composition is copied, and third-party screenshots are not stored here. Phone behaviour,
keyboard access and frame rates of these sites were **not tested**, so trade-offs marked † are judgements.

## Live references

| Reference | Observed | Why it works | What Bazaro can take | What not to copy | Trade-off |
|---|---|---|---|---|---|
| https://ciechanow.ski/mechanical-watch/ | A light page. A watch drawn in 3D sits between paragraphs, with its own pause button and slider. The text says dragging turns it and the slider shows what is inside. Parts are laid out in a line and colour-coded to words in the text | The reader operates the thing being explained; colour ties word to part | **The main influence:** take the instrument apart in order, with one control, on a light page | The watch, its drawing style, its colours | Long page with many canvases†; we keep one |
| https://www.igloo.inc/ | One object fills the centre. Its blocks sit apart and pull together into a whole; thin numbered marks track individual blocks | One subject and one transformation are enough | Separation and reassembly as the key motion; large object scale | Dark landscape, glow, scrambled text | Heavy scene; copy overlaps the 3D† |
| https://bruno-simon.com/ | A small lit diorama opens, with a hand-drawn "click to start" pointing at it | The invitation to act is unmistakable | Say plainly that the object opens | Game controls, neon, sound | Needs a start click before any content |
| https://unseen.co/world/ | A loader, then "Enter" and "Enter without audio" on flat colour | Calm, deliberate start | Restraint with colour | Any gate before content | About 7 s later the content was still behind a loader |
| https://www.lusionstudio.com/ | Very large headline mixing a sans and an italic serif over a moving image; one accent colour | Type carries the page, the picture supports it | Bigger headline, stronger size contrast | Dark film, orange, serif pairing | Text over moving images risks contrast |
| https://activetheory.net/ | About 18 s to a dark scene with a glowing logo, particles and "scroll down" | Strong atmosphere | Nothing structural | Particles (they would suggest "thousands of households"), dark stage | Slow first view |
| https://science.nasa.gov/eyes/ and https://eyes.nasa.gov/apps/solar-system/ | A solar system with text labels on objects, story cards at the side, and a time control that states "live" and the rate | A complex system stays readable because every object is named and the state is always shown | Names always visible; story list beside the scene; state shown in words | Dark space, dense controls | Many small targets† |
| https://stripe.com/ | Light page, left-aligned two-tone headline, a colour ribbon that leaves the grid and runs off the page edge | The art is not in a box, so the page feels open | Let the scene bleed off the right edge | The ribbon, its colours, the layout | The ribbon runs behind headline text; we will not |
| https://pudding.cool/ | A grid of visual essays, each with its own colour block and a one-line plain summary | Each story has an identity but the frame is shared | Distinct accents for Target A and B in one frame | The loud style | — |
| https://www.awwwards.com/websites/3d/ | Current 3D listings: mostly oversized type, single hero objects, inflated shapes | Useful to see what is now common | Confirmation that one object beats many | Trend styles as such | — |
| https://threejs.org/ | Project gallery and documentation links | — | Built-in geometry and environment tools are enough | — | — |

## Technical sources

| Source | What it says | Effect on this plan |
|---|---|---|
| https://r3f.docs.pmnd.rs/advanced/scaling-performance | Render on demand when nothing moves; share geometry and materials; instance repeats; lower resolution when frames drop | Cap idle drawing (E-05); keep instancing |
| https://r3f.docs.pmnd.rs/advanced/pitfalls | No state updates or new objects inside the frame loop | Remove the remaining per-frame allocations |
| https://threejs.org/docs/pages/MeshPhysicalMaterial.html | The costliest built-in material per pixel; each extra effect adds cost; use an environment map | Glass on the ring only |
| https://github.com/mrdoob/three.js/pull/28423 (via search summary, not opened) | Transmission draws opaque objects a second time | **No transmission:** it would break the 40-draw-call budget |
| https://motion.dev/docs/react-scroll-animations | Separates scroll-linked values from one-time scroll triggers | Chapters keep triggering stops; no scroll hijacking |
| https://nextjs.org/docs/app/guides/lazy-loading | Client-only modules load with `ssr: false` inside a client component | Already done; keep |
| https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html | Motion over five seconds needs a pause control that is not just hover | Keep Pause |
| https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html | Dragging needs a click or tap alternative; a keyboard alone is not enough | "Open" and the stops are buttons; the cut-off gets step buttons |
| https://web.dev/articles/inp | 200 ms or less is good; long tasks delay input | Supports cutting chart hydration |
| https://developer.chrome.com/docs/css-ui/scroll-driven-animations | Scroll-driven CSS can animate transform and opacity; support varies by browser | Optional polish only, never required |

## What the research changes

1. The missing idea was **operation**: let the visitor open the instrument and see the pipeline order.
2. The scene should leave its box but stay on the light page.
3. Part names should always be visible.
4. Dark stages, particles, gates, sound and transmission stay out.

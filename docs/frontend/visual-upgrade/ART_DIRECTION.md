# Art direction: Bazaro Signal Studio (Loop 1)

> The `prototype/` and `screenshots/` folders named here are kept outside the repository, by the owner's choice.

**One line:** a calm, precise instrument on a paper ground, examined stop by stop. It should look
like a carefully made object in a design museum, not like a game or a data spectacle.

Reference prototype: `prototype/hero.html?c=a`. Screenshots: `screenshots/prototype/`.

## Principles

1. **Every visible thing means something.** If an element can't be named as a project stage, it
   goes.
2. **The paper stays paper.** The site's light theme stays; the scene sits on it, with no dark
   stage.
3. **Quiet until asked.** The first view is calm, and detail appears as stops are visited.
4. **Honest marks.** Shapes are illustrative and say so, and no data value appears in the scene.

## Palette and roles

| Token | Hex | Role in the scene | Never use it for |
|---|---|---|---|
| Ink | `#14213d` | Structure: basket wire, ring band, signal paths before validation | Target colours |
| Target A blue | `#2a6f97` | Target A scale, its marks and ticks; signals after the ring that feed A | Anything Target B |
| Target B plum | `#7a4f8c` | Target B scale (dashed), its ring marks and ticks; signals that feed B | Anything Target A |
| Gold | `#c08a2a` | The cut-off plane and its edges only | Decoration, rims, highlights |
| Ceramic | `#f2eee6` | Plinth top, products | — |
| Stone | `#d9d3c7` | Plinth base, arch pedestals, products | — |
| Sand / clay | `#e6dac4` / `#cbbca3` | Products | — |
| Grey | `#b9bcc2` | Marks below the cut-off at the Decide stop | — |
| Aurora tints | blue `#e3eef5`, plum `#f0e8f4`, gold at 10% | Soft background light behind the object (CSS radial gradients) | Anything in front of the object |

## Materials

| Material | Settings (three.js) | Used for |
|---|---|---|
| Matte ceramic | `MeshPhysicalMaterial`, roughness 0.6 to 0.72, clearcoat 0.15 to 0.35 | Plinth, products, pedestals |
| Satin metal | `MeshStandardMaterial`, ink, metalness 0.75, roughness 0.36 | Basket, ring band, ticks, seam |
| Target finish | `MeshStandardMaterial`, metalness 0.2, roughness 0.38 | Scales, marks, ticks |
| Gold | metalness 1, roughness 0.3; the plane at 5% to 25% opacity | Cut-off only |
| Glass | `MeshPhysicalMaterial`, roughness 0.06, clearcoat 1, transparent, opacity 0.22 to 0.58 | Validation ring |

No transmission, no textures from files, no HDRI downloads.

## Light

- Environment: `RoomEnvironment` through PMREM, intensity 0.6.
- Key: warm `#fff3e2`, intensity 1.5, from the upper right and front.
- Back: cool `#e3eef5`, intensity 0.6, from the upper left and behind.
- Hemisphere: `#f7f8fa` over `#d9d3c7`, 0.55.
- Tone mapping: Neutral, exposure 1.
- Shadow: procedural radial contact shadow under the plinth, about 34% ink at the centre. No shadow
  maps.

## Form language

- Bauhaus primitives: circles, arcs, cylinders, thin straight struts.
- Instrument detail: tick marks on the ring and the scales. Longer ticks every sixth on the ring.
- **Line style carries provenance.** Solid means real data and dashed means simulated, in the scene,
  in the badges (dashed border for SYNTHETIC) and in the static SVG.
- **Mark shape carries provenance.** Spheres are Target A and threaded rings are Target B.
- Composition: the object sits slightly right of and above centre, clear of the text column and the
  caption area.

## Motion

| Motion | Value | Stops when |
|---|---|---|
| Camera move between stops | 1.5 s, cubic ease-in-out, around the target (never through the object) | — |
| Intro | 2.2 s ease in from 22% further away | Reduced motion (static fallback instead) |
| Idle sway | ±0.07 rad, one cycle about every 29 s | Paused, off-screen |
| Validation ring turn | 0.12 rad/s | Paused, off-screen |
| Signals along paths | one lap in about 12 s; fade in and out at the ends | Paused, off-screen |
| Cut-off sweep (Decide, until touched) | 0.2 units down and back, about a 10 s cycle | Paused, off-screen, or once the slider is used |
| Emphasis changes | exponential ease, rate 3.2/s | — |
| Button feedback | 150 ms colour and ring; pressed state 1 px nudge | Reduced motion (transitions off) |

Nothing flashes, nothing moves faster than a slow walk, and nothing autoplays sound.

## Type and UI around the scene

- Headings in Space Grotesk 600; body and labels in Inter.
- Caption kicker: 11 px, uppercase, 0.08 em tracking, muted.
- Stop buttons: 30 px circles. Ink outline when idle, gold outline once explored, filled ink when
  active. A name tag appears on hover and on focus.
- Controls: 30 px high, 1 px control-grey border, visible focus ring (2 px ink, 2 px offset).

## Don't

- Don't use dark stages, glow, bloom, grain, chromatic aberration or particle fields.
- Don't put numbers on marks, scales or labels.
- Don't use gold anywhere except the cut-off.
- Don't join, overlap or rank the two scales against each other.
- Don't show a coupon, arrow or motion that suggests the coupon causes a purchase.
- Don't put text only inside the canvas. Every word is HTML.

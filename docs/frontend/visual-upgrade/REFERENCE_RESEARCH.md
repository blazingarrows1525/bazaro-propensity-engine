# Reference research (Loop 0)

All sites were opened in a desktop Chrome browser on **2026-11-26** and observed by looking at
and using them: scrolling, dragging, hovering, reading visible text. Nothing was downloaded and no
source code was inspected.

Each entry separates **Observed** (what was on screen) from **Interpretation** (what it means for
Bazaro). A technical stack is named only where the site itself or its developer documentation
says so; otherwise the entry says "not documented", and no library is inferred from looks.

These are references for principles. Bazaro will not copy any layout, asset, code, model, brand
element, copy or sound from them.

## Live sites

### 1. Bruno Simon — https://bruno-simon.com/

| Field | Notes |
|---|---|
| Observed | Dark purple grid world with a glowing ring as a loading pad; a low-poly car on a small platform under pink trees with a lamp post; a hand-drawn "CLICK TO START" with a speaker icon. An achievements panel (0/38): driving distances, flips, honking, explosive crates, races, weather, a debug UI, "Reset achievements" |
| Visual technique | Stylised low-poly world, strong single-hue palette, glow on interactive objects |
| Interaction | The visitor drives the car; discoverable goals reward exploration |
| Stack | not documented on the page; not inferred |
| Interpretation: what Bazaro can learn | Make the interactive parts announce themselves (glow, labels, a visible "start"). Give the visitor a reason to explore: a small, finite set of things to discover, with progress shown |
| What not to copy | The car, the game world, the dark palette, the achievements mechanic, the sound. A game metaphor would undercut an evidence-first research tool |
| Feasibility for Bazaro | Discoverable hotspots with a "3 of 5 explored" hint: high. A game: no |
| Accessibility / performance concern | Game-style control is keyboard-unfriendly without an alternative; heavy scenes are unsuitable for low-end devices |

### 2. Unseen Studio — https://unseen.co/world/

| Field | Notes |
|---|---|
| Observed | Pastel pink entry screen with a cartoon eyes logo, the studio blurb, and two buttons: "Enter" and "Enter without audio". Inside: a dark wireframe sphere with project image cards placed on its surface; dragging rotates the world; a grab-hand cursor; fixed top navigation (Index / Projects / Contact and a dots menu); film grain and chromatic aberration; "© 2026" |
| Visual technique | Content placed on a 3D surface; post-processing grain |
| Interaction | Drag to rotate; cards open projects |
| Stack | not documented on the page; not inferred |
| Interpretation | An explicit audio choice before entry is a good pattern. Placing real content on the 3D object makes the scene functional, not decorative. The grab cursor is an honest affordance for drag |
| What not to copy | The sphere-of-cards layout, the entry gate, grain and aberration effects, the branding |
| Feasibility | Labels anchored to scene positions: high (HTML overlay, no extra library). Post-processing: avoid (bundle and GPU cost) |
| Accessibility / performance concern | An entry gate delays content; drag-only navigation needs a keyboard equivalent; grain and aberration reduce legibility |

### 3. Lusion — https://www.lusionstudio.com/

| Field | Notes |
|---|---|
| Observed | Dark hero over a full-bleed underwater video; very large display type mixing a grotesque and an italic serif, with an orange square accent; small monospaced navigation (Work / Studio / Services / Contact); a "Start a project" pill with a dot; sound and language toggles; a "See the work" pill and a "SCROLL" cue. On scroll, an orange 3D ribbon follows the page from the dark hero into light off-white sections; then a client logo marquee and sections "Work, in motion", "Stills & frames", "Four Ways We Bring Ideas To Life" and statistics. The site now presents itself as an AI film and image studio |
| Visual technique | One continuous 3D element that carries the visitor between sections; strong type hierarchy |
| Interaction | Scroll drives the ribbon; normal scrolling is preserved |
| Stack | not documented on the page; not inferred |
| Interpretation | **Continuity is the lesson**: one object that changes state as the story advances links separate sections. Scroll can drive the scene without taking over the scrollbar |
| What not to copy | The ribbon, the video, the type pairing, the orange accent, the marquee |
| Feasibility | A scene that changes state per section (driven by `IntersectionObserver`, not by scroll position on every frame): high |
| Accessibility / performance concern | Full-bleed video is heavy; scroll-linked motion must stop under reduced motion |

### 4. Active Theory — https://activetheory.net/

| Field | Notes |
|---|---|
| Observed | Black canvas; an iridescent glass ring logo above a looping metallic ribbon; drifting multicolour particle fields; scrolling moves the camera and shifts colour; one glowing pill navigation "WORK —— CONTACT"; an audio toggle and song/artist controls; very little text |
| Visual technique | Particles, iridescent materials, camera moves tied to scroll |
| Interaction | Scroll; navigation pill |
| Stack | not documented on the page; not inferred |
| Interpretation | Spectacle without words. It shows how far atmosphere alone can go, and why Bazaro should not rely on it: the visitor learns nothing about the work from the scene |
| What not to copy | Everything visual. Particle fields in particular would suggest "thousands of real households" (see Concept B) |
| Feasibility | Not appropriate |
| Accessibility / performance concern | Almost no text alternative; constant motion; high GPU load |

### 5. Igloo — https://igloo.inc/ (redirects to https://www.igloo.inc/)

| Field | Notes |
|---|---|
| Observed | One hero object, an igloo built of stone or ice blocks, in a monochrome grey snowy landscape. Tiny monospaced corner captions ("IGLOO // Copyright © 2026 Igloo, Inc. All Rights Reserved.", a manifesto line). A "Sound: Off" toggle. No DOM text found by the text reader (canvas only). Scrolling brought a rainbow chromatic fog, then the igloo glowing with small numbered or triangular annotation markers on individual blocks |
| Visual technique | A single, well-lit object; restrained palette; annotations attached to parts of the object |
| Interaction | Scroll moves the camera around one object; annotations appear in sequence |
| Stack | not documented on the page; not inferred |
| Interpretation | **The closest model for Bazaro.** One object, examined from several angles, with numbered annotations on its parts, is exactly a "basket under inspection". A monochrome base with one accent keeps attention on the object |
| What not to copy | The igloo, the snow world, the fog, the corner-caption typography, the canvas-only text |
| Feasibility | High: preset camera viewpoints and HTML annotations need only Three.js and R3F |
| Accessibility / performance concern | Canvas-only text is invisible to assistive technology; Bazaro's annotations must be real HTML buttons and text |

### 6. NASA's Eyes — https://science.nasa.gov/eyes/

| Field | Notes |
|---|---|
| Observed | Landing page with a video-like hero (Perseverance "Backshell Separation" with live-looking telemetry text: altitude, velocity) and a pause button; a carousel of apps (Eyes on the Solar System, Asteroids, Earth, Exoplanets, DSN Now, Mars Relay Network, Mars 2020 EDL); "5 cool things to do in Eyes" with numbered entry points (Land a Rover, Track Asteroids, Pluto First Pic, Grand Finale, Phone Home) |
| Visual technique | Real data shown in 3D; each app is a separate, launched experience |
| Interaction | Explicit "Start Exploring" launches; within apps, time controls and guided "scrolly-telling" (the page names this for Eyes on Asteroids) |
| Stack | The page says the apps are "immersive real-time 3D web-based apps" that run "inside a regular web browser", and that the team "transforms complex mission CAD models into lightweight models optimized for the web". No library is named |
| Interpretation | **Evidence-first 3D.** The hero has a visible pause control. Numbered, named entry points ("5 cool things") are a good template for Bazaro's hotspots. Heavy 3D is opt-in: it launches when asked, not on page load |
| What not to copy | NASA branding, imagery, models, the telemetry overlay design |
| Feasibility | Pause control, numbered tour stops, opt-in deeper interaction: high |
| Accessibility / performance concern | The hero video starts automatically but can be paused, which is the pattern Bazaro's hero lacks (G-05) |

### 7. Awwwards 3D collection — https://www.awwwards.com/websites/3d/

| Field | Notes |
|---|---|
| Observed | A filterable gallery of sites tagged 3D (filters: Awards, Category, Tag, Technology, Country, Font, Color), with a promoted entry and a cookie notice. Visible thumbnails included a fisheye wall of screens, a product mock-up on paper, a glass cube with colour gradients, a pixel-icon pack, and a gold 3D letterform |
| Interpretation | A survey of current taste, not a single reference. Most entries are agency showcases where 3D is the product. Bazaro's 3D must instead serve an analytical message, which few gallery entries attempt |
| What not to copy | Any individual entry |
| Feasibility / concern | Used only to calibrate ambition; no entry was opened in depth |

## Official documentation consulted

| Source | URL | Point used | Status |
|---|---|---|---|
| React Three Fiber, Events | https://r3f.docs.pmnd.rs/api/events | Meshes with a `raycast` method get pointer, click and wheel events; `onPointerMissed` on the canvas; events bubble nearest-first, and `stopPropagation` also stops delivery to objects behind | read 2026-11-26 |
| React Three Fiber, Scaling performance; Canvas | https://r3f.docs.pmnd.rs/advanced/scaling-performance, https://r3f.docs.pmnd.rs/api/canvas | `frameloop="demand"`, DPR caps, dispose what you create | recorded in `audit/FRONTEND_RESEARCH_LEDGER.md` (row 9), still applies |
| three.js manual, How to dispose of objects | https://threejs.org/manual/#en/how-to-dispose-of-objects | Geometries, materials and textures create WebGL resources that "are not released automatically"; the application must call `dispose()` | read 2026-11-26 (manual page served in an iframe from `/manual/pages/how-to-dispose-of-objects.html`) |
| MDN, WebGL best practices | https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices | Budget VRAM conservatively; handle `webglcontextlost`; offer lower quality settings; delete objects eagerly; lose contexts eagerly with `WEBGL_lose_context` when done | read 2026-11-26 |
| W3C Technique C39 | https://www.w3.org/WAI/WCAG22/Techniques/css/C39 | Use `prefers-reduced-motion` to suppress motion triggered by interaction (relates to SC 2.3.3) | read 2026-11-26 |
| W3C Understanding SC 2.2.2 Pause, Stop, Hide | https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html | Moving content that starts automatically, lasts over 5 s and runs beside other content needs "a mechanism for the user to pause, stop, or hide it"; pause is meant "in the sense of a 'pause button'" | read 2026-11-26; basis of G-05 |
| Motion, accessibility and `MotionConfig` | https://motion.dev/docs/react-accessibility, https://motion.dev/docs/react-motion-config | `reducedMotion="user"` follows the OS setting | ledger row 11 |
| web.dev, Web Vitals; lab vs field | https://web.dev/articles/vitals, https://web.dev/articles/lab-and-field-data-differences | LCP ≤ 2.5 s, INP ≤ 200 ms, CLS ≤ 0.1 at p75 of field data; TBT is the lab proxy for INP | ledger row 8 |
| Playwright, visual comparisons | https://playwright.dev/docs/test-snapshots | `toHaveScreenshot` disables animations by default; masks for dynamic regions | ledger row 13; relevant for the visual regression suite in loop 9 |

## Principles carried into the design concepts

1. One object, examined, beats many objects, admired (Igloo, NASA).
2. The scene must carry real explanatory content as HTML, never canvas-only text (Igloo's gap).
3. One element with continuity across sections, changing state as the story advances (Lusion).
4. Discoverable, finite tour stops with visible progress (Bruno Simon, NASA's "5 cool things").
5. A visible pause control on any automatic motion (NASA; WCAG 2.2.2).
6. Heavy effects (post-processing, particle fields, video) are not needed and are not worth their
   cost here (Active Theory, Lusion).

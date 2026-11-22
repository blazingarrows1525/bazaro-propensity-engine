# Research and technology decisions (Loop 1)

Access date for every source: **2026-11-22**. Versions come from the npm registry (`npm view <pkg>
dist-tags`, publish time from `npm view <pkg> time`), which is the primary source for what is
released. Documentation pages were read directly; "not stated" means the page did not say it.

## 1. Versions to pin

| Package | Latest stable | Published | Decision |
|---|---|---|---|
| `next` | 16.4.6 | 2026-11-09 | Pin 16.4.6 (App Router). The 16.x line also lists canary/rc tags; none are used. |
| `react`, `react-dom` | 19.3.1 | 2026-10-14 | Pin 19.3.1. React Three Fiber 9 requires `react >=19 <19.4`, so React 19.4 must not be adopted until R3F allows it. |
| `typescript` | 7.0.2 | 2026-07-08 | Use the version `create-next-app@16.4.6` installs, strict mode. If `next build` type-checking fails on 7.x, fall back to 6.0.3 and record it. |
| `tailwindcss`, `@tailwindcss/postcss` | 4.3.5 | 2026-11-06 | Tailwind v4, CSS-first tokens (`@theme`). |
| `shadcn` (CLI) | 4.23.0 | 2026-10-27 | Copy components into `src/components/ui`; one primitive family (see §3). |
| `radix-ui` | 1.8.1 | — | Primitive family for shadcn components (decision in §3). |
| `lucide-react` | 1.77.0 | — | Icons. |
| `motion` | 14.14.0 | 2026-11-13 | DOM animation, `motion/react`. |
| `three` | 0.187.0 | 2026-10-30 | Landing hero only. |
| `@react-three/fiber` | 9.8.2 | 2026-10-14 | v9 stable. v10 is alpha and is not used. |
| `@react-three/drei` | 10.7.9 | — | Only if a specific helper is needed; peer `@react-three/fiber ^9`. |
| `recharts` | 3.11.0 | 2026-11-17 | Single charting library (see §4). Published 5 days ago: pin the exact version and re-check before scaffolding; fall back to the previous 3.10.x if the release is unstable. |
| `zod` | 4.6.7 | — | Runtime validation at the server boundary. |
| `vitest` | 5.1.1 | — | Unit and component tests. |
| `@testing-library/react` | 16.3.3 | — | Component tests. |
| `@playwright/test` | 1.65.1 | — | End-to-end and responsive screenshots. |
| `@axe-core/playwright` | 4.14.0 | — | Accessibility scans inside Playwright. |
| `eslint` / `eslint-config-next` | 10.15.0 / 16.4.6 | — | Lint. |

Node in the web image: the current LTS line chosen at scaffold time (this laptop runs Node 25.2.1, a
non-LTS release, so the container must not inherit it). A lockfile (`package-lock.json`) is committed.

## 2. Next.js architecture facts that drive the design

Source: https://nextjs.org/docs/app/getting-started/server-and-client-components,
https://nextjs.org/docs/app/getting-started/route-handlers,
https://nextjs.org/docs/app/getting-started/deploying (pages last updated 2026-08 to 2026-10; they do
not print a version number).

- Layouts and pages are Server Components by default. `'use client'` marks a boundary, and the whole
  imported module graph of that file goes to the browser. → Charts, the planner slider, the scoring form
  and the 3D hero are client islands; pages, data loading and copy stay on the server.
- `import 'server-only'` makes accidental client imports a build error. → All API access lives in
  `src/lib/api/` behind `server-only`.
- Only `NEXT_PUBLIC_` variables reach the browser. → `BAZARO_API_ORIGIN` and any access token stay
  unprefixed.
- Route Handlers are **not cached by default**; only GET can opt in, and POST is never cached. →
  The scoring proxy needs no extra cache configuration; health and model metadata can use short
  revalidation explicitly.
- Docker deployments support all Next.js features. The documented Docker example uses
  `output: "standalone"` for a minimal runtime image. → `Dockerfile.web` uses standalone output.
- The docs recommend `npm run dev` outside Docker on Windows/macOS for development speed. The mentor
  requires Docker for running the project, so the committed workflow is Docker; local `npm run dev` is
  documented as an optional inner loop only.

## 3. Component system

Source: https://ui.shadcn.com/docs/installation/next. The CLI (`shadcn@latest init`, or `init -t next`
for a new app) asks for a primitive "base"; component docs exist for Base UI as well as Radix.

Decision: **shadcn/ui on Radix primitives**, Tailwind v4 tokens, lucide icons. Reasons: Radix covers
every primitive the specification needs (Dialog, Sheet, Tooltip, Tabs, Select, Slider, Dropdown) with
documented focus trapping and Escape handling; it is the longest-established base in the shadcn
catalogue. Base UI (`@base-ui/react` 1.9.0) is a valid alternative but mixing the two is ruled out.
Only the components actually used are copied in.

## 4. Charts

Options compared: Recharts, Visx, ECharts.

| | Recharts 3 | Visx | ECharts |
|---|---|---|---|
| React fit | Declarative React components | Low-level primitives, more code per chart | Imperative canvas library via wrapper |
| Charts needed (bar, line, reference line, area, scatter) | All built in | All, hand-assembled | All |
| Accessibility | SVG output; has an accessibility layer with keyboard focus on points | SVG, accessibility is up to the author | Canvas by default; needs aria configuration |
| Bundle | Moderate | Small per chart | Large |
| shadcn chart pattern | Built on Recharts | No | No |

Decision: **Recharts**, one library for every chart. Each chart also gets a visually hidden or
toggleable data table, so the exact values never depend on the SVG alone. TanStack Table is **not**
added: every table here is small and static (10 deciles, 3 origins, 4 models).

## 5. Motion

Sources: https://motion.dev/docs/react, https://motion.dev/docs/react-use-reduced-motion.

`useReducedMotion()` returns `true` when the operating-system reduced-motion setting is on and
re-renders when it changes. Decision: **Motion** for entrance and layout transitions on the landing
page and small UI transitions; CSS transitions for hover and focus. No GSAP, no smooth-scroll library.
With reduced motion on, transforms are replaced by opacity changes or dropped, and the 3D scene stops
animating.

## 6. 3D

Source: https://r3f.docs.pmnd.rs/getting-started/introduction. The docs default to v9.8.2 and say v10
is in alpha; `@react-three/fiber@9` pairs with React 19.

Decision: `three` + `@react-three/fiber` 9, procedural geometry only, no downloaded models or textures.
Loaded with `next/dynamic` and `ssr: false` inside a client component, mounted only when the hero
enters the viewport, `frameloop="demand"` (or a low, capped frame rate while visible), DPR capped at
1.5 (mobile) and 2 (desktop), static SVG fallback rendered first and kept when WebGL is unavailable or
reduced motion is on. Drei only if a specific helper saves real code.

## 7. Accessibility and performance targets

- WCAG 2.2 AA (https://www.w3.org/TR/WCAG22/), including 2.4.11 Focus Not Obscured, 2.5.8 Target Size
  (minimum 24×24 CSS px; 44×44 for primary touch controls where practical) and 3.3.8 accessible
  authentication (not applicable unless auth is added).
- Core Web Vitals "good" thresholds at the 75th percentile
  (https://developers.google.com/search/docs/appearance/core-web-vitals): LCP ≤ 2.5 s, INP ≤ 200 ms,
  CLS ≤ 0.1. Local Lighthouse runs are **lab** results and will be reported as such; no field data will
  exist for a demo.

## 8. Hosting facts

See `DEPLOYMENT_COMPARISON.md` for the comparison and recommendation. Sources read: the Vercel Hobby
docs (updated 2026-11-12), Vercel Terms (updated 2026-10-19) and pricing; Render free docs, pricing,
Docker, compute plans, regions and bandwidth pages; Selfhost.dev pricing, projects and Docker pages.

## 9. Decisions that need the owner

| # | Decision | Why it is the owner's |
|---|---|---|
| O-1 | Commit the P0 work, then branch `feature/nextjs-frontend` from it | Commits need the owner's authorisation |
| O-2 | Whether a public deployment is wanted at all, and whether it is "personal or non-commercial" under Vercel's Hobby terms | Legal/use assessment; an internship project may not qualify |
| O-3 | Whether a model derived from dunnhumby data may be hosted on a third-party service | Licence (academic use, redistribution not assumed) |
| O-4 | Whether the public demo may include live scoring, or analytics only | Security and abuse exposure |
| O-5 | Git author identity for future commits | Personal data; placeholder identity in use today |

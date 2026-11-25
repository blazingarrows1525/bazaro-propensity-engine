# Dependency audit (Phase 7.2)

Run on 2026-11-26 inside the `bazaro-web-test:1.0` image (Node 26.13.1, npm 11.20.0) from
`apps/web/package-lock.json`.

## Vulnerabilities

```
npm audit --json   → info 0, low 0, moderate 0, high 0, critical 0 (total 0)
dependencies       → prod 154, dev 478, optional 110, peer 1 (670 total)
npm audit --omit=dev --audit-level=high (simulated CI)   → found 0 vulnerabilities
```

**No CVE or advisory applies to the installed tree at this date**, so no forced upgrade was made.
The new CI job repeats `npm audit --omit=dev --audit-level=high` on every pull request.

## Direct dependencies

| Package | Version | Role | Note |
|---|---|---|---|
| next | 16.4.6 | framework | exact pin; `eslint-config-next` matches |
| react / react-dom | 19.3.1 | UI | |
| recharts | 3.11.0 | charts | `accessibilityLayer` disabled on purpose (data tables instead) |
| three / @react-three/fiber | 0.187.0 / 9.8.2 | landing hero only | loaded by `next/dynamic`, never on workspace routes |
| motion | 14.14.0 | hero fade | `MotionConfig reducedMotion="user"` |
| radix-ui | 1.8.1 | Dialog, Popover, Slider | |
| zod | 4.6.7 | runtime schemas | |
| lucide-react | 1.77.0 | icons | |
| clsx / tailwind-merge | 2.1.1 / 3.7.1 | class names | |
| server-only | 0.0.1 | build guard | |

Dev: TypeScript 6.0.3, ESLint 9.39.5, Vitest 5.1.1, Vite 8.3.8, jsdom 31.0.1, Playwright 1.65.1,
@axe-core/playwright 4.14.0, Tailwind 4.3.5, Testing Library.

## Maintenance risks

| Item | Risk | Action |
|---|---|---|
| ESLint 9.39.5 | `npm ci` prints "This version is no longer supported" (dev-only; not shipped) | Upgrade to the ESLint major supported by `eslint-config-next` 16.x in a separate change, with lint re-run (follow-up F-06). Not forced in this audit |
| `@testing-library/jest-dom` 8.0.0 | none found | – |
| Python `fastapi.testclient` | emits a Starlette deprecation warning about `httpx` | test-only; recorded |

## Licences

Direct runtime dependencies, read from each installed `package.json` on 2026-11-26: `lucide-react`
is ISC, and `next`, `react`, `react-dom`, `recharts`, `three`, `@react-three/fiber`, `motion`,
`radix-ui`, `zod`, `clsx`, `tailwind-merge` and `server-only` are MIT. The
3D hero uses **no downloaded models, textures or fonts**: geometry is procedural, and fonts are
Inter and Space Grotesk (SIL Open Font License), self-hosted by `next/font`. A full transitive
licence inventory was not generated (no licence-reporting tool in the toolchain): **NOT RUN**.

## Container images

| Image | Base |
|---|---|
| web runtime | `node:26.13.1-bookworm-slim` (pinned) |
| e2e | `mcr.microsoft.com/playwright:v1.65.1-noble` (pinned) |
| pipeline / tests | `python:3.10-slim-bookworm` |

Image vulnerability scanning (e.g. Trivy or Docker Scout) was **NOT RUN**: no scanner is installed,
and installing one was outside the authorised scope. Recommended as follow-up F-08.

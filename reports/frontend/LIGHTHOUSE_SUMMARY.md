# Lighthouse lab results (2026-11-23) — archived

> **Superseded.** The current results (2026-11-26, nine pages including the public build) are in
> `docs/frontend/audit/PERFORMANCE_AUDIT.md`, and the raw JSON in this folder is from that run. The
> table below is kept as the baseline it is compared against.

**Lab data, not field data.** Lighthouse 13.6.0 in Docker (Chromium from the Playwright 1.65.1 image),
against the production web container (`http://web:3000`) on the same machine, with the API
connected. Mobile runs use Lighthouse's default mobile emulation (4× CPU slowdown, simulated slow
4G); the desktop run uses its desktop preset. There is no real-user (field) data for this local
prototype, so no Core Web Vitals field values are claimed. Raw JSON is regenerated on demand and
gitignored (`reports/frontend/lighthouse-*.json`).

| Page | Form factor | Performance | Accessibility | Best practices | SEO | FCP | LCP | CLS | TBT (INP lab proxy) | Transfer |
|---|---|--:|--:|--:|--:|--:|--:|--:|--:|--:|
| landing | desktop | 100 | 100 | 78 | 63 | 0.25 s | 0.25 s | 0.000 | 43 ms | 380 KB |
| landing | mobile | 88 | 100 | 78 | 63 | 0.93 s | 0.93 s | 0.000 | 466 ms | 380 KB |
| overview | mobile | 90 | 100 | 78 | 63 | 0.76 s | 0.76 s | 0.000 | 429 ms | 432 KB |
| scoring | mobile | 91 | 100 | 78 | 63 | 0.76 s | 0.76 s | 0.000 | 372 ms | 318 KB |
| target-a | mobile | 86 | 100 | 78 | 63 | 0.91 s | 0.91 s | 0.000 | 573 ms | 427 KB |
| target-b | mobile | 84 | 100 | 78 | 63 | 0.91 s | 0.91 s | 0.000 | 615 ms | 426 KB |

Reading:

- **LCP is under 1 s and CLS is 0 on every page measured**, inside the 2.5 s and 0.1 "good" targets.
- **Accessibility 100** on every page (Lighthouse's axe subset; the Playwright suite runs the full axe WCAG 2.2 A/AA rule set on all 10 routes).
- **Best practices 78** only because the local stack is served over plain HTTP (`is-on-https`, `redirects-http`); an HTTPS deployment built with `BAZARO_HTTPS=true` adds HSTS and COOP.
- **SEO 63** by design: no public domain is configured, so every page is `noindex` and `robots.txt` disallows crawling.
- **Total blocking time 370–620 ms on throttled mobile** is above Lighthouse's 200 ms "good" mark. It comes from hydrating the Recharts and Radix islands; charts already mount only near the viewport (which cut Target A from 1.33 s to 0.53 s). Further reduction is listed in docs/frontend/REMAINING_IMPROVEMENTS.md.
- **3D hero:** the Three.js / React Three Fiber chunk is 924 KB raw, 237 KB gzip. It is requested only on the landing page, only on screens at least 768 px wide with motion allowed and WebGL available, and only when the hero is near the viewport; the mobile landing run therefore never downloads it.

Re-run:

```bash
docker run --rm --network propelinternmain_default -v "$PWD/reports/frontend:/out" mcr.microsoft.com/playwright:v1.65.1-noble   bash -lc 'export CHROME_PATH=$(ls -d /ms-playwright/chromium-*/chrome-linux*/chrome | head -1); cd /tmp && npm i lighthouse@13.6.0 &&   npx lighthouse http://web:3000/ --form-factor=mobile --chrome-flags="--headless=new --no-sandbox" --output=json --output-path=/out/lighthouse-landing-mobile.json'
```

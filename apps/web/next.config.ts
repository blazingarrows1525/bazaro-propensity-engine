import type { NextConfig } from "next";
import { MOVED } from "./src/lib/moved";

const isDev = process.env.NODE_ENV !== "production";

/**
 * Content Security Policy.
 * - script-src allows 'unsafe-inline' because every analytics page is prerendered at build time and
 *   Next.js inlines its bootstrap scripts; a nonce-based policy would force every page to render on
 *   each request. No 'unsafe-eval' in production (development needs it for React refresh).
 * - style-src 'unsafe-inline' is required by inline style attributes (chart geometry, CSS variables).
 * - WebGL needs no CSP exception; no external origins are allowed at all.
 * See docs/frontend/FRONTEND_ADR.md (ADR-08).
 */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "connect-src 'self'",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
  // HSTS and COOP only when the deployment is really served over HTTPS (set at build time):
  // browsers ignore COOP on plain-HTTP, non-localhost origins and log an error.
  ...(process.env.BAZARO_HTTPS === "true"
    ? [
        { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
        { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
      ]
    : []),
];

/**
 * Data publication gate (fail-closed). Unless BAZARO_DATA_PUBLICATION is exactly "full", every
 * dunnhumby-derived export document and figure is replaced at build time by an empty stub, so the
 * derived numbers cannot appear in any page, chunk or server bundle. Local Docker builds set
 * "full"; the public (Vercel) build does not. scripts/scan-public-build.mjs verifies the output.
 */
const PUBLISH_DATA = process.env.BAZARO_DATA_PUBLICATION === "full";
const EXPORT_DOCS = ["data_quality", "eda", "explainability", "features", "index", "planner", "target_a", "target_b", "uplift"];
// The full page bodies of the withheld routes (src/views). Swapping them for a stub keeps their chart code
// out of the public build: a withheld page renders no chart, so it should not download one (F-11).
const FULL_VIEWS = ["campaign-planner", "data-exploration", "overview", "target-a", "target-b"];
const withheldAliases: Record<string, string> = PUBLISH_DATA
  ? {}
  : {
      ...Object.fromEntries(EXPORT_DOCS.map((d) => [`@/data/generated/${d}.json`, "./src/data/withheld.json"])),
      "@/data/generated/figures/shap_beeswarm_target_a.png": "./src/data/withheld.png",
      ...Object.fromEntries(FULL_VIEWS.map((v) => [`@/views/${v}`, "./src/views/withheld.tsx"])),
    };

/**
 * Live scoring gate (fail-closed). The sealed scoring models (src/data/model/models.enc.json, opened by
 * src/lib/api/embedded.ts with a key held only in the hosting environment) are bundled only into the live
 * public build: full data and NEXT_PUBLIC_BAZARO_DEPLOYMENT exactly "live". Every other build, the local
 * Docker one included (it scores through FastAPI), gets a stub that holds no model.
 */
const LIVE_SCORING = PUBLISH_DATA && process.env.NEXT_PUBLIC_BAZARO_DEPLOYMENT === "live";
const modelAliases: Record<string, string> = LIVE_SCORING ? {} : { "@/data/model/models.enc.json": "./src/data/model/none.json" };

/**
 * A withheld build serves no picture through Next's image optimizer (they are all made to size), so the optimizer is off
 * there and its native library, 16 MB, stays out of the standalone output, as it always is on Vercel. That keeps the
 * output to files scan-public-build.mjs can judge: in compiled code any six digits can happen to be one of our figures.
 */
const noOptimizer: Partial<NextConfig> = PUBLISH_DATA
  ? {}
  : { images: { unoptimized: true }, outputFileTracingExcludes: { "next-server": ["**/node_modules/sharp/**/*", "**/node_modules/@img/**/*"] } };

const nextConfig: NextConfig = {
  output: "standalone",
  ...noOptimizer,
  turbopack: { resolveAlias: { ...withheldAliases, ...modelAliases } },
  poweredByHeader: false,
  reactStrictMode: true,
  // Public, non-secret build stamp shown on the system page.
  env: { BAZARO_WEB_BUILT_AT: new Date().toISOString() },
  async redirects() {
    return MOVED.map(({ from, to }) => ({ source: from, destination: to, permanent: false }));
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      { source: "/app/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
      { source: "/api/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
    ];
  },
};

export default nextConfig;

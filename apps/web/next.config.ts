import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";

/**
 * Content Security Policy.
 * - script-src allows 'unsafe-inline' because every analytics page is prerendered at build time and
 *   Next.js inlines its bootstrap scripts; a nonce-based policy would force every page to render on
 *   each request. No 'unsafe-eval' in production (development needs it for React refresh).
 * - style-src 'unsafe-inline' is required by inline style attributes from Recharts and Motion.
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
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()" },
  // HSTS and COOP only when the deployment is really served over HTTPS (set at build time):
  // browsers ignore COOP on plain-HTTP, non-localhost origins and log an error.
  ...(process.env.BAZARO_HTTPS === "true"
    ? [
        { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
        { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
      ]
    : []),
];

const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  reactStrictMode: true,
  // Public, non-secret build stamp shown on the system page.
  env: { BAZARO_WEB_BUILT_AT: new Date().toISOString() },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      { source: "/app/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
      { source: "/api/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
    ];
  },
};

export default nextConfig;

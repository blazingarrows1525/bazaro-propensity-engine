/**
 * Deployment mode, fixed at build time. Both default to the safe public setting (fail-closed):
 *
 *   BAZARO_DATA_PUBLICATION   "full" includes the dunnhumby-derived aggregate export; anything else
 *                             ("withheld", or unset) aliases every export file to an empty stub in
 *                             next.config.ts, so no derived number can enter the build output.
 *                             Server-only. See docs/frontend/PUBLICATION_PERMISSION_REVIEW.md.
 *   NEXT_PUBLIC_BAZARO_DEPLOYMENT  "local" (Docker with the FastAPI service) or "public" (default).
 *                             Public builds render the scoring and status pages as disabled
 *                             without making any request to discover that no backend exists.
 *
 * Local Docker builds set full + local (docker-compose.yml). Vercel and the web-public preview use
 * the defaults.
 */
export type Publication = "full" | "withheld";
export type Deployment = "local" | "public";

export const PUBLICATION: Publication = process.env.BAZARO_DATA_PUBLICATION === "full" ? "full" : "withheld";
export const DEPLOYMENT: Deployment = process.env.NEXT_PUBLIC_BAZARO_DEPLOYMENT === "local" ? "local" : "public";

export const WITHHELD = PUBLICATION === "withheld";
export const PUBLIC_DEPLOYMENT = DEPLOYMENT === "public";

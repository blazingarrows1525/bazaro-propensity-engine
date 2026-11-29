/**
 * Deployment mode, fixed at build time. Both default to the safe public setting (fail-closed):
 *
 *   BAZARO_DATA_PUBLICATION   "full" includes the dunnhumby-derived aggregate export; anything else
 *                             ("withheld", or unset) aliases every export file to an empty stub in
 *                             next.config.ts, so no derived number can enter the build output.
 *                             Server-only. See docs/frontend/PUBLICATION_PERMISSION_REVIEW.md.
 *   NEXT_PUBLIC_BAZARO_DEPLOYMENT  "local" (Docker with the FastAPI service), "live" (the public site,
 *                             scoring with the website's own copy of the models: src/lib/api/embedded.ts)
 *                             or "public" (default). Public builds render the scoring and status pages
 *                             as disabled without making any request to discover that no backend exists.
 *                             A live build scores only with the full data and a model key at run time
 *                             (BAZARO_MODEL_KEY); without the key it reports "analytics only".
 *
 * Local Docker builds set full + local (docker-compose.yml). The Vercel production site sets full + live
 * (docs/frontend/DEPLOYMENT_RUNBOOK.md); Vercel previews and the web-public image use the defaults.
 */
export type Publication = "full" | "withheld";
export type Deployment = "local" | "live" | "public";

export const PUBLICATION: Publication = process.env.BAZARO_DATA_PUBLICATION === "full" ? "full" : "withheld";
const requested = process.env.NEXT_PUBLIC_BAZARO_DEPLOYMENT;
export const DEPLOYMENT: Deployment = requested === "local" || requested === "live" ? requested : "public";

export const WITHHELD = PUBLICATION === "withheld";
export const PUBLIC_DEPLOYMENT = DEPLOYMENT === "public";
/** The public site with scoring on: the models run in the web service, not in a FastAPI container. */
export const LIVE_DEPLOYMENT = DEPLOYMENT === "live";

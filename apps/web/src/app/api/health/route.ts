import { getHealth, httpStatusFor } from "@/lib/api/server";

export const dynamic = "force-dynamic";

/**
 * GET /api/health[?fresh=1] — API and per-model state; 15 s server cache, `fresh=1` bypasses it.
 * 200 when the API answered (healthy or degraded, see `data.state`); 502 / 503 / 504 otherwise.
 */
export async function GET(req: Request) {
  const fresh = new URL(req.url).searchParams.get("fresh") === "1";
  const result = await getHealth(fresh);
  return Response.json(result, { status: result.ok ? 200 : httpStatusFor(result.code), headers: { "Cache-Control": "no-store" } });
}

import { getHealth } from "@/lib/api/server";

export const dynamic = "force-dynamic";

/** GET /api/health[?fresh=1] — API and per-model state; 15 s server cache, `fresh=1` bypasses it. */
export async function GET(req: Request) {
  const fresh = new URL(req.url).searchParams.get("fresh") === "1";
  const result = await getHealth(fresh);
  return Response.json(result, { headers: { "Cache-Control": "no-store" } });
}

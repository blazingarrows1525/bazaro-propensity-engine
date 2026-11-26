import { getModels, httpStatusFor } from "@/lib/api/server";

export const dynamic = "force-dynamic";

/** GET /api/models — validated model metadata for loaded models (60 s server cache). */
export async function GET(req: Request) {
  const fresh = new URL(req.url).searchParams.get("fresh") === "1";
  const result = await getModels(fresh);
  return Response.json(result, { status: result.ok ? 200 : httpStatusFor(result.code), headers: { "Cache-Control": "no-store" } });
}

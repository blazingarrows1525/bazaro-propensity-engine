// Liveness of the web process only (Docker health check). Never calls FastAPI, so the web
// container stays healthy and keeps serving analytics when the API or its models are missing.
export const dynamic = "force-dynamic";

export function GET() {
  return Response.json({ status: "ok", service: "bazaro-web" }, { headers: { "Cache-Control": "no-store" } });
}

import { httpStatusFor, score } from "@/lib/api/server";
import { MAX_BODY_BYTES, ScoreRequest, Target, type BffError } from "@/lib/schemas/api";

export const dynamic = "force-dynamic";

const json = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

const fail = (status: number, code: BffError["code"], message: string, details?: string[]) =>
  json({ ok: false, code, message, ...(details ? { details } : {}) } satisfies BffError, status);

/** Read at most `max` bytes of the body; null when it is larger (the rest is never read). */
async function readBounded(req: Request, max: number): Promise<string | null> {
  if (!req.body) return "";
  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > max) {
      await reader.cancel().catch(() => undefined);
      return null;
    }
    chunks.push(value);
  }
  const all = new Uint8Array(total);
  let at = 0;
  for (const c of chunks) {
    all.set(c, at);
    at += c.byteLength;
  }
  return new TextDecoder().decode(all);
}

/**
 * POST /api/score/target_a | /api/score/target_b
 * Fixed target allowlist, 64 KB body cap, 1-5 records, top_k <= 10, 10 s upstream timeout,
 * never cached. Provenance and disclaimer are passed through exactly as the API sends them.
 */
export async function POST(req: Request, ctx: { params: Promise<{ target: string }> }) {
  const { target: rawTarget } = await ctx.params;
  const target = Target.safeParse(rawTarget);
  if (!target.success) return fail(404, "unknown_target", "Unknown scoring target. Use target_a or target_b.");

  const declared = Number(req.headers.get("content-length") ?? "0");
  if (declared > MAX_BODY_BYTES) return fail(413, "payload_too_large", "The request body is larger than 64 KB.");
  // Content-Length can be absent (chunked upload) or wrong: stop reading at the cap either way.
  const text = await readBounded(req, MAX_BODY_BYTES);
  if (text === null) return fail(413, "payload_too_large", "The request body is larger than 64 KB.");

  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return fail(400, "invalid_input", "The request body is not valid JSON.");
  }
  const body = ScoreRequest.safeParse(raw);
  if (!body.success) {
    return fail(
      400,
      "invalid_input",
      "The request does not match the scoring contract (1-5 records, top_k up to 10).",
      body.error.issues.slice(0, 5).map((i) => `${i.path.join(".") || "body"}: ${i.message}`),
    );
  }

  const result = await score(target.data, body.data);
  return json(result, result.ok ? 200 : httpStatusFor(result.code));
}

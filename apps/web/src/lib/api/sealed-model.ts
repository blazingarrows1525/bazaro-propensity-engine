/**
 * The sealed model file: the exported scoring models (scripts/export_web_model.py), gzipped and encrypted
 * with AES-256-GCM by scripts/encrypt-models.mjs into src/data/model/models.enc.json. The repository is
 * public, so only ciphertext is committed; the 32-byte key lives in the hosting environment
 * (BAZARO_MODEL_KEY, base64) and never in the repository or the browser. GCM authenticates the file, so
 * a wrong key or a changed byte is refused rather than half-read.
 */
import { createDecipheriv } from "node:crypto";
import { gunzipSync } from "node:zlib";

/** Bound into the tag: a file sealed for something else cannot be opened as the models. */
export const SEALED_AAD = "bazaro-web-models-v1";

export type Sealed = { v: 1; alg: "aes-256-gcm"; zip: "gzip"; iv: string; tag: string; data: string };

export function isSealed(x: unknown): x is Sealed {
  if (!x || typeof x !== "object") return false;
  const s = x as Record<string, unknown>;
  return typeof s.iv === "string" && typeof s.tag === "string" && typeof s.data === "string" && s.data.length > 0;
}

/** The key from its base64 text; null unless it is exactly 32 bytes. */
export function decodeKey(text: string | undefined): Buffer | null {
  const t = text?.trim();
  if (!t) return null;
  const key = Buffer.from(t, "base64");
  return key.length === 32 ? key : null;
}

/** The plain JSON text; throws on a wrong key, a changed file or an unknown format. */
export function openSealed(sealed: unknown, key: Buffer): string {
  if (!isSealed(sealed)) throw new Error("not a sealed model file");
  if (sealed.v !== 1 || sealed.alg !== "aes-256-gcm" || sealed.zip !== "gzip") throw new Error("unknown sealed model format");
  const iv = Buffer.from(sealed.iv, "base64");
  const tag = Buffer.from(sealed.tag, "base64");
  if (iv.length !== 12 || tag.length !== 16) throw new Error("malformed sealed model file");
  const d = createDecipheriv("aes-256-gcm", key, iv);
  d.setAAD(Buffer.from(SEALED_AAD));
  d.setAuthTag(tag);
  const zipped = Buffer.concat([d.update(Buffer.from(sealed.data, "base64")), d.final()]);
  return gunzipSync(zipped).toString("utf8");
}

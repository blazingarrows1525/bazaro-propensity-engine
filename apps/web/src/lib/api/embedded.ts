/**
 * The live public site's scorer: the two models, shipped sealed (sealed-model.ts) and opened on the server
 * with BAZARO_MODEL_KEY, answering the BFF the way FastAPI does (embedded-api.ts). server.ts uses it only
 * when no API origin is configured.
 *
 * Off unless all three hold, so every other build stays as it was (fail-closed):
 *   - the build is the live one (NEXT_PUBLIC_BAZARO_DEPLOYMENT=live with BAZARO_DATA_PUBLICATION=full;
 *     next.config.ts gives every other build an empty stub in place of the sealed file),
 *   - the key is set at run time and is 32 bytes of base64,
 *   - the file is a sealed one.
 * A key that does not open the file is not an error here: the scorer then reports both models as not
 * loaded, the UI says so, and no score is produced.
 */
import "server-only";

import sealed from "@/data/model/models.enc.json";
import { DEPLOYMENT } from "@/lib/deployment";
import { createEmbeddedApi, type EmbeddedFetch } from "./embedded-api";
import type { ExportedModel } from "./embedded-scorer";
import { decodeKey, isSealed, openSealed } from "./sealed-model";

let cached: { keyText: string; api: EmbeddedFetch } | null = null;

export function embeddedFetch(): EmbeddedFetch | null {
  if (DEPLOYMENT !== "live") return null;
  const keyText = process.env.BAZARO_MODEL_KEY?.trim() ?? "";
  const key = decodeKey(keyText);
  if (!key || !isSealed(sealed)) return null;
  if (cached?.keyText !== keyText) {
    cached = {
      keyText,
      api: createEmbeddedApi(() => (JSON.parse(openSealed(sealed, key)) as { models: Record<string, ExportedModel> }).models),
    };
  }
  return cached.api;
}

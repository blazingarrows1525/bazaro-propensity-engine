/**
 * Seal the exported scoring models for the live public site (src/lib/api/sealed-model.ts opens them).
 *
 *   node scripts/encrypt-models.mjs <models.json> <key-file> [out]
 *     models.json  the plain export from scripts/export_web_model.py (git-ignored, artifacts/web/)
 *     key-file     base64 of a 32-byte key; created with a fresh random key when it does not exist.
 *                  Keep it out of git (artifacts/web/ is ignored) and put the same text in the hosting
 *                  environment as BAZARO_MODEL_KEY (sensitive, production only).
 *     out          default src/data/model/models.enc.json, the only form of the models that is committed
 *
 * gzip, then AES-256-GCM with a random 12-byte nonce and the AAD below. Each run writes new ciphertext,
 * so run it only when the models change. The key is never printed.
 */
import { createCipheriv, randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { gzipSync } from "node:zlib";

const AAD = "bazaro-web-models-v1"; // must equal SEALED_AAD in src/lib/api/sealed-model.ts

const [input, keyFile, out = "src/data/model/models.enc.json"] = process.argv.slice(2);
if (!input || !keyFile) {
  console.error("usage: node scripts/encrypt-models.mjs <models.json> <key-file> [out]");
  process.exit(2);
}

const plain = readFileSync(input, "utf8");
const doc = JSON.parse(plain);
const targets = Object.keys(doc.models ?? {});
if (doc.schema !== 1 || !targets.includes("target_a") || !targets.includes("target_b")) {
  console.error(`${input}: expected {"schema": 1, "models": {target_a, target_b}}`);
  process.exit(1);
}

let created = false;
if (!existsSync(keyFile)) {
  mkdirSync(dirname(keyFile), { recursive: true });
  writeFileSync(keyFile, randomBytes(32).toString("base64") + "\n", { mode: 0o600 });
  created = true;
}
const key = Buffer.from(readFileSync(keyFile, "utf8").trim(), "base64");
if (key.length !== 32) {
  console.error(`${keyFile}: not a base64 32-byte key`);
  process.exit(1);
}

const iv = randomBytes(12);
const cipher = createCipheriv("aes-256-gcm", key, iv);
cipher.setAAD(Buffer.from(AAD));
const data = Buffer.concat([cipher.update(gzipSync(Buffer.from(plain, "utf8"), { level: 9 })), cipher.final()]);
const sealed = { v: 1, alg: "aes-256-gcm", zip: "gzip", iv: iv.toString("base64"), tag: cipher.getAuthTag().toString("base64"), data: data.toString("base64") };

mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, JSON.stringify(sealed) + "\n");
console.log(`sealed ${targets.join(", ")} (${Math.round(plain.length / 1024)} KB) into ${out} (${Math.round(JSON.stringify(sealed).length / 1024)} KB)` +
  (created ? `; new key written to ${keyFile}` : `; key from ${keyFile}`));

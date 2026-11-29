/**
 * The sealed model file (scripts/encrypt-models.mjs writes it, sealed-model.ts opens it): AES-256-GCM over
 * the gzipped export, so a wrong key, a changed byte or a different file format is refused, never
 * half-read. The committed file is only checked for its shape here; the release check opens it with
 * the real key (docs/frontend/PUBLICATION_PERMISSION_REVIEW.md, "Live scoring").
 */
import { createCipheriv, randomBytes } from "node:crypto";
import { gzipSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import committed from "@/data/model/models.enc.json";
import none from "@/data/model/none.json";
import { decodeKey, isSealed, openSealed, SEALED_AAD } from "./sealed-model";

/** The format scripts/encrypt-models.mjs writes, rebuilt here so the test does not import the script. */
function seal(plain: string, key: Buffer) {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", key, iv);
  c.setAAD(Buffer.from(SEALED_AAD));
  const data = Buffer.concat([c.update(gzipSync(Buffer.from(plain, "utf8"))), c.final()]);
  return { v: 1, alg: "aes-256-gcm", zip: "gzip", iv: iv.toString("base64"), tag: c.getAuthTag().toString("base64"), data: data.toString("base64") };
}

describe("sealed model file", () => {
  const key = randomBytes(32);
  const plain = JSON.stringify({ schema: 1, models: { target_a: { features: ["x"] } } });

  it("opens with the right key to exactly what was sealed", () => {
    expect(openSealed(seal(plain, key), key)).toBe(plain);
  });
  it("refuses a wrong key", () => {
    expect(() => openSealed(seal(plain, key), randomBytes(32))).toThrow();
  });
  it("refuses a file whose ciphertext was changed", () => {
    const s = seal(plain, key);
    const bytes = Buffer.from(s.data, "base64");
    bytes[0] = bytes[0]! ^ 1;
    expect(() => openSealed({ ...s, data: bytes.toString("base64") }, key)).toThrow();
  });
  it("refuses another format version or algorithm", () => {
    expect(() => openSealed({ ...seal(plain, key), v: 2 }, key)).toThrow();
    expect(() => openSealed({ ...seal(plain, key), alg: "aes-128-gcm" }, key)).toThrow();
  });
  it("tells a sealed file from the empty stub other builds get", () => {
    expect(isSealed(seal(plain, key))).toBe(true);
    expect(isSealed(none)).toBe(false);
    expect(isSealed({})).toBe(false);
    expect(isSealed(null)).toBe(false);
  });
  it("the committed file is sealed: a 12-byte nonce, a 16-byte tag and no readable model", () => {
    expect(isSealed(committed)).toBe(true);
    const c = committed as { iv: string; tag: string; data: string };
    expect(Buffer.from(c.iv, "base64")).toHaveLength(12);
    expect(Buffer.from(c.tag, "base64")).toHaveLength(16);
    expect(JSON.stringify(committed)).not.toMatch(/split_feature|leaf_value|threshold|cust_spend_90|calibrator/);
  });
  it("accepts only a base64 key of exactly 32 bytes", () => {
    expect(decodeKey(key.toString("base64"))).toEqual(key);
    expect(decodeKey(` ${key.toString("base64")}\n`)).toEqual(key);
    expect(decodeKey(randomBytes(16).toString("base64"))).toBeNull();
    expect(decodeKey("")).toBeNull();
    expect(decodeKey(undefined)).toBeNull();
  });
});

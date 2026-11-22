/**
 * The BFF's Zod schemas for FastAPI responses must have exactly the fields the API documents.
 * The snapshot is generated from the live FastAPI app by scripts/export_api_contract.py, and a
 * Python test keeps the snapshot current, so a backend change cannot drift silently.
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import type { z } from "zod";
import { MAX_RECORDS, MAX_TOP_K, Reason, ScoreRequest, ScoreResult, UpstreamHealth, UpstreamModelHealth, UpstreamModelMetadata, UpstreamScore } from "./api";

type Snapshot = { paths: Record<string, string[]>; schemas: Record<string, { properties: Record<string, unknown>; required?: string[] }> };
const snap = JSON.parse(readFileSync(resolve(process.cwd(), "src/types/openapi.snapshot.json"), "utf-8")) as Snapshot;

const PAIRS: [string, z.ZodObject][] = [
  ["HealthResponse", UpstreamHealth],
  ["ModelHealth", UpstreamModelHealth],
  ["ModelMetadata", UpstreamModelMetadata],
  ["ScoreResponse", UpstreamScore],
  ["ScoreResult", ScoreResult],
  ["Reason", Reason],
];

describe("FastAPI contract", () => {
  it.each(PAIRS)("%s fields match the Zod schema", (name, schema) => {
    expect(Object.keys(schema.shape).sort()).toEqual(Object.keys(snap.schemas[name]!.properties).sort());
  });

  it("the BFF only proxies the three documented endpoints", () => {
    expect(Object.keys(snap.paths).sort()).toEqual(["/health", "/models", "/score/{target}"]);
  });

  it("the BFF limits are stricter than the API's", () => {
    expect(MAX_RECORDS).toBeLessThanOrEqual(5);
    expect(MAX_TOP_K).toBeLessThanOrEqual(10);
  });
});

describe("ScoreRequest (BFF validation)", () => {
  const rec = { cust_spend_90: 100, demo_homeowner: "Homeowner", flag: true, gone: null };
  it("accepts 1-5 records with numbers, strings, booleans and nulls", () => {
    expect(ScoreRequest.safeParse({ records: [rec], top_k: 8 }).success).toBe(true);
  });
  it.each([
    ["no records", { records: [] }],
    ["too many records", { records: Array(6).fill(rec) }],
    ["top_k too high", { records: [rec], top_k: 11 }],
    ["infinite value", { records: [{ cust_spend_90: Infinity }] }],
    ["odd feature name", { records: [{ "../etc": 1 }] }],
    ["nested object", { records: [{ cust_spend_90: { $gt: 1 } }] }],
  ])("rejects %s", (_, body) => {
    expect(ScoreRequest.safeParse(body).success).toBe(false);
  });
});

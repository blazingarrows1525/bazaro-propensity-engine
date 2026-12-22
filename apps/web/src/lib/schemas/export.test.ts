import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  DataQualityDoc, EdaDoc, ExplainabilityDoc, FeaturesDoc, IndexDoc, PlannerDoc, TargetADoc, TargetBDoc, UpliftDoc,
} from "./export";

const dir = resolve(process.cwd(), "src/data/generated") + "/";
const read = (f: string) => JSON.parse(readFileSync(dir + f, "utf-8")) as unknown;

const SCHEMAS = {
  "target_a.json": TargetADoc,
  "planner.json": PlannerDoc,
  "target_b.json": TargetBDoc,
  "features.json": FeaturesDoc,
  "explainability.json": ExplainabilityDoc,
  "data_quality.json": DataQualityDoc,
  "eda.json": EdaDoc,
  "uplift.json": UpliftDoc,
  "index.json": IndexDoc,
} as const;

describe("aggregate export", () => {
  it("has a schema for every exported document", () => {
    expect(readdirSync(dir).filter((f) => f.endsWith(".json")).sort()).toEqual(Object.keys(SCHEMAS).sort());
  });

  it.each(Object.entries(SCHEMAS))("%s matches its schema", (file, schema) => {
    const r = schema.safeParse(read(file));
    expect(r.success, r.success ? "" : r.error.message).toBe(true);
  });

  it("labels provenance per document", () => {
    expect(TargetADoc.parse(read("target_a.json")).meta.provenance).toBe("REAL");
    const b = TargetBDoc.parse(read("target_b.json"));
    expect(b.meta.provenance).toBe("SYNTHETIC");
    expect(b.banner).toContain("SYNTHETIC");
    expect(UpliftDoc.parse(read("uplift.json")).meta.provenance).toBe("EXTERNAL STUDY");
  });

  it("rejects a document with a missing metric instead of rendering a fake value", () => {
    const a = read("target_a.json") as { deciles: unknown[] };
    const broken = { ...a, deciles: a.deciles.slice(0, 9) };
    expect(TargetADoc.safeParse(broken).success).toBe(false);
    const p = read("planner.json") as { curve: { hit_rate: unknown }[] };
    const nan = { ...p, curve: p.curve.map((c, i) => (i === 0 ? { ...c, hit_rate: "NaN" } : c)) };
    expect(PlannerDoc.safeParse(nan).success).toBe(false);
  });

  it("contains no row identifiers anywhere", () => {
    const blob = Object.keys(SCHEMAS).map((f) => readFileSync(dir + f, "utf-8")).join("\n");
    for (const key of ["customer_id", "household_key", "observation_id", "signup_day", "\"label\""]) {
      expect(blob.includes(`"${key.replaceAll("\"", "")}":`)).toBe(false);
    }
  });

  it("labels the demo vector as aggregate, not a household", () => {
    const f = FeaturesDoc.parse(read("features.json"));
    expect(f.demo_vectors.provenance).toBe("aggregate_medians");
    expect(f.demo_vectors.label_text).toMatch(/not a real household/);
  });
});

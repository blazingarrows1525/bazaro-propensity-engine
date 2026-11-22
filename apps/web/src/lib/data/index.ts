/**
 * Build-time access to the allowlisted aggregate export. Every document is validated here once;
 * a malformed export fails `next build`. Server-only: pages pass plain, serialisable slices of
 * these objects to client islands as props.
 */
import "server-only";

import dataQualityJson from "@/data/generated/data_quality.json";
import explainabilityJson from "@/data/generated/explainability.json";
import featuresJson from "@/data/generated/features.json";
import indexJson from "@/data/generated/index.json";
import plannerJson from "@/data/generated/planner.json";
import targetAJson from "@/data/generated/target_a.json";
import targetBJson from "@/data/generated/target_b.json";
import upliftJson from "@/data/generated/uplift.json";
import {
  DataQualityDoc,
  ExplainabilityDoc,
  FeaturesDoc,
  IndexDoc,
  PlannerDoc,
  TargetADoc,
  TargetBDoc,
  UpliftDoc,
} from "@/lib/schemas/export";
import type { z } from "zod";

function load<S extends z.ZodType>(name: string, schema: S, raw: unknown): z.infer<S> {
  const r = schema.safeParse(raw);
  if (!r.success) {
    throw new Error(`Aggregate export ${name} does not match its schema: ${r.error.message}`);
  }
  return r.data;
}

export const targetA = load("target_a.json", TargetADoc, targetAJson);
export const planner = load("planner.json", PlannerDoc, plannerJson);
export const targetB = load("target_b.json", TargetBDoc, targetBJson);
export const features = load("features.json", FeaturesDoc, featuresJson);
export const explainability = load("explainability.json", ExplainabilityDoc, explainabilityJson);
export const dataQuality = load("data_quality.json", DataQualityDoc, dataQualityJson);
export const uplift = load("uplift.json", UpliftDoc, upliftJson);
export const exportIndex = load("index.json", IndexDoc, indexJson);

/** The calibrated LightGBM test metrics (the headline model). */
export function headlineA() {
  const m = targetA.models_test.find((x) => x.key === "lightgbm_calibrated");
  if (!m) throw new Error("target_a.json has no lightgbm_calibrated row");
  return m;
}

export function headlineB() {
  const m = targetB.results.find((x) => x.display === "LightGBM (calibrated)");
  if (!m) throw new Error("target_b.json has no LightGBM (calibrated) row");
  return m;
}

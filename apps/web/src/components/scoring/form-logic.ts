/** Pure helpers for the scoring form (unit-tested in form-logic.test.ts). */
import type { FeatureRow } from "@/lib/schemas/export";

/** Raw text per feature; null means "send as missing". */
export type Inputs = Record<string, string | null>;

export const FAMILY_LABEL: Record<string, string> = {
  cust: "Household behaviour (cust_)",
  cc: "Household × category (cc_)",
  comm: "Category context (comm_)",
  hist: "Campaign and redemption history (hist_)",
  camp: "Campaign offer (camp_)",
  campaign: "Campaign type",
  demo: "Anonymised demographics (demo_)",
  other: "Other",
};
const ORDER = ["cust", "cc", "comm", "hist", "camp", "campaign", "demo", "other"];

export function familyOf(feature: string): string {
  const p = feature.split("_")[0] ?? "other";
  return p in FAMILY_LABEL ? p : "other";
}

/** Group features (in the API's order) by family, families in a fixed reading order. */
export function groupFeatures(features: string[]): [string, string[]][] {
  const m = new Map<string, string[]>();
  for (const f of features) {
    const k = familyOf(f);
    m.set(k, [...(m.get(k) ?? []), f]);
  }
  return ORDER.filter((k) => m.has(k)).map((k) => [k, m.get(k)!]);
}

export function initialInputs(demo: Record<string, number | null>): Inputs {
  return Object.fromEntries(Object.entries(demo).map(([k, v]) => [k, v === null ? null : String(v)]));
}

export const notANumber = (feature: string) => `${feature}: enter a number, or clear the field to send it as missing`;

/**
 * Turn the form into one API record. Only features the model knows are sent (the API rejects
 * others); empty fields become null (missing). Numeric fields must parse as finite numbers;
 * categorical values must be one of the API's allowed levels.
 */
export function buildRecord(
  features: string[],
  categorical: Record<string, string[]>,
  inputs: Inputs,
): { record: Record<string, number | string | null>; errors: string[] } {
  const record: Record<string, number | string | null> = {};
  const errors: string[] = [];
  for (const f of features) {
    const raw = inputs[f];
    if (raw === null || raw === undefined || raw.trim() === "") {
      record[f] = null;
      continue;
    }
    const levels = categorical[f];
    if (levels) {
      if (!levels.includes(raw)) errors.push(`${f}: choose one of the listed values or unset it`);
      else record[f] = raw;
      continue;
    }
    const n = Number(raw);
    if (!Number.isFinite(n)) errors.push(notANumber(f));
    else record[f] = n;
  }
  return { record, errors };
}

/** Describe a value outside the observed range (shown, never clamped). */
export function outsideRange(v: number, m: FeatureRow | undefined): string | null {
  if (!m || m.min === null || m.max === null || !Number.isFinite(v)) return null;
  if (v < m.min) return `below the minimum ${m.min}`;
  if (v > m.max) return `above the maximum ${m.max}`;
  return null;
}

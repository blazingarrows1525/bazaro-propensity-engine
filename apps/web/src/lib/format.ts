/**
 * Central formatters. Missing, NaN or infinite values never render as "NaN", "undefined" or a fake
 * zero: they render as an em dash, and `isMissing` lets components add "Not available" for
 * screen readers.
 */
export const MISSING = "—";

export function isMissing(v: unknown): v is null | undefined {
  return v === null || v === undefined || (typeof v === "number" && !Number.isFinite(v));
}

export function fmtPct(v: number | null | undefined, digits = 1): string {
  if (isMissing(v)) return MISSING;
  return `${(v * 100).toFixed(digits)}%`;
}

export function fmtRatio(v: number | null | undefined, digits = 2): string {
  if (isMissing(v)) return MISSING;
  return `${v.toFixed(digits)}×`;
}

export function fmtCount(v: number | null | undefined): string {
  if (isMissing(v)) return MISSING;
  return Math.round(v).toLocaleString("en-US");
}

export function fmtDecimal(v: number | null | undefined, digits = 3): string {
  if (isMissing(v)) return MISSING;
  return v.toFixed(digits);
}

/** Probability as a percentage, with more precision for small values. */
export function fmtProbability(v: number | null | undefined): string {
  if (isMissing(v)) return MISSING;
  return v < 0.01 ? `${(v * 100).toFixed(2)}%` : `${(v * 100).toFixed(1)}%`;
}

/** Source data uses relative day indices (no calendar dates). */
export function fmtDay(v: number | null | undefined): string {
  if (isMissing(v)) return MISSING;
  return `day ${Math.round(v)}`;
}

export function fmtDayRange(a: number | null | undefined, b: number | null | undefined): string {
  if (isMissing(a) || isMissing(b)) return MISSING;
  return `days ${Math.round(a)}–${Math.round(b)}`;
}

/** USD is the source dataset's currency (US grocer), not Bazaro or INR economics. */
export function fmtUSD(v: number | null | undefined): string {
  if (isMissing(v)) return MISSING;
  return `US$${v.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function fmtSigned(v: number | null | undefined, digits = 3): string {
  if (isMissing(v)) return MISSING;
  return `${v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(v).toFixed(digits)}`;
}

export function fmtTimestamp(iso: string | null | undefined): string {
  if (!iso) return "Not supplied";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "Not supplied";
  return d.toISOString().slice(0, 16).replace("T", " ") + " UTC";
}

export function humanise(s: string): string {
  return s.replace(/_/g, " ");
}

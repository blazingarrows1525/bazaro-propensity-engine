/** Number formats and colours shared by the server-rendered bars and the interactive charts. */
import { fmtCount, fmtDecimal, fmtPct, fmtRatio, fmtSigned } from "@/lib/format";
import { COLORS } from "@/lib/tokens";

export type Fmt = "pct" | "pct0" | "ratio" | "count" | "decimal" | "decimal2" | "signed";

export function format(kind: Fmt, v: number | null | undefined): string {
  switch (kind) {
    case "pct":
      return fmtPct(v, 1);
    case "pct0":
      return fmtPct(v, 0);
    case "ratio":
      return fmtRatio(v, 2);
    case "count":
      return fmtCount(v);
    case "decimal2":
      return fmtDecimal(v, 2);
    case "signed":
      return fmtSigned(v, 3);
    default:
      return fmtDecimal(v, 3);
  }
}

export type Tone = "a" | "b" | "neutral" | "external";
export const toneColor = (t: Tone) => (t === "a" ? COLORS.targetA : t === "b" ? COLORS.targetB : t === "external" ? COLORS.external : COLORS.muted);

export type Series = {
  name: string;
  tone: Tone | "baseline" | "gold";
  /** a comparison line. Dotted, because dashes mean simulated data everywhere on this site */
  dotted?: boolean;
  marker?: "circle" | "square" | "none";
  points: { x: number; y: number | null }[];
};
export const seriesColor = (t: Series["tone"]) => (t === "baseline" ? COLORS.baseline : t === "gold" ? COLORS.gold : toneColor(t));
/** Round dots: a zero-length dash with round caps. */
export const DOTS = "0.1 6";

/** A level to compare with (a target, the base rate): a thin ink line, named under the plot, never on it. */
export type Reference = { y: number; label: string };

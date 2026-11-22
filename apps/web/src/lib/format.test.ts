import { describe, expect, it } from "vitest";
import { MISSING, fmtCount, fmtDay, fmtDecimal, fmtPct, fmtProbability, fmtRatio, fmtSigned, fmtTimestamp, fmtUSD, isMissing } from "./format";

describe("formatters never print NaN, undefined or fake zeros", () => {
  const bad = [null, undefined, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY];
  it.each(bad)("renders %s as an em dash", (v) => {
    for (const f of [fmtPct, fmtRatio, fmtCount, fmtDecimal, fmtProbability, fmtDay, fmtUSD, fmtSigned]) {
      expect(f(v as number)).toBe(MISSING);
    }
    expect(isMissing(v)).toBe(true);
  });

  it("keeps real zeros as zeros", () => {
    expect(fmtPct(0)).toBe("0.0%");
    expect(fmtCount(0)).toBe("0");
    expect(isMissing(0)).toBe(false);
  });
});

describe("values", () => {
  it("formats percentages, ratios and counts", () => {
    expect(fmtPct(0.06563)).toBe("6.6%");
    expect(fmtRatio(8.4025)).toBe("8.40×");
    expect(fmtCount(146326)).toBe("146,326");
    expect(fmtDecimal(0.0030629)).toBe("0.003");
  });
  it("shows small probabilities with more precision", () => {
    expect(fmtProbability(0.0045)).toBe("0.45%");
    expect(fmtProbability(0.4516)).toBe("45.2%");
  });
  it("signs contributions with a real minus sign", () => {
    expect(fmtSigned(0.4854)).toBe("+0.485");
    expect(fmtSigned(-0.2786)).toBe("−0.279");
  });
  it("labels relative days and USD as source-data units", () => {
    expect(fmtDay(587)).toBe("day 587");
    expect(fmtUSD(653.42)).toBe("US$653.42");
  });
  it("says Not supplied for a missing timestamp", () => {
    expect(fmtTimestamp(null)).toBe("Not supplied");
    expect(fmtTimestamp("garbage")).toBe("Not supplied");
    expect(fmtTimestamp("2026-11-22T18:20:00Z")).toBe("2026-11-22 18:20 UTC");
  });
});

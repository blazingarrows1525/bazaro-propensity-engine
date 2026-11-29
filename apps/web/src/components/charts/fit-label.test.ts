import { describe, expect, it } from "vitest";
import { fitLabel } from "./fit-label";

/** A monospace stand-in for the canvas: every character is 7 px wide. */
const mono = (s: string) => s.length * 7;

describe("fitLabel (V-02: feature names keep their start)", () => {
  it("leaves a name that fits unchanged", () => {
    expect(fitLabel("cust_spend_90", 156, mono)).toBe("cust_spend_90");
  });

  it("cuts a long name at the end, never at the start, and stays within the width", () => {
    const out = fitLabel("cc_premium_spend_share_90", 156, mono);
    expect(out).toBe("cc_premium_spend_shar…");
    expect(mono(out)).toBeLessThanOrEqual(156);
  });

  it("returns only the ellipsis when not even one character fits beside it", () => {
    expect(fitLabel("cc_premium", 10, mono)).toBe("…");
  });

  it("keeps an empty name empty", () => {
    expect(fitLabel("", 156, mono)).toBe("");
  });
});

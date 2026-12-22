import { describe, expect, it } from "vitest";
import { buildRecord, familyOf, groupFeatures, initialInputs, outsideRange } from "./form-logic";

describe("scoring form logic", () => {
  const features = ["cust_spend_90", "cc_lines_ever", "demo_homeowner", "campaign_type"];
  const cats = { demo_homeowner: ["Homeowner", "Renter"], campaign_type: ["TypeA", "TypeB", "TypeC"] };

  it("sends empty fields as missing (null), never as a fabricated value", () => {
    const { record, errors } = buildRecord(features, cats, { cust_spend_90: "", cc_lines_ever: null, demo_homeowner: null, campaign_type: "" });
    expect(errors).toEqual([]);
    expect(record).toEqual({ cust_spend_90: null, cc_lines_ever: null, demo_homeowner: null, campaign_type: null });
  });

  it("parses numbers and keeps categorical levels as text", () => {
    const { record } = buildRecord(features, cats, { cust_spend_90: "120.5", cc_lines_ever: "3", demo_homeowner: "Renter", campaign_type: "TypeA" });
    expect(record).toEqual({ cust_spend_90: 120.5, cc_lines_ever: 3, demo_homeowner: "Renter", campaign_type: "TypeA" });
  });

  it("rejects text in numeric fields and unknown categorical levels", () => {
    const { errors } = buildRecord(features, cats, { cust_spend_90: "lots", cc_lines_ever: "1", demo_homeowner: "Castle", campaign_type: "TypeA" });
    expect(errors).toHaveLength(2);
    // the plain names the form shows, not the code names
    expect(errors[0]).toMatch(/^Spend, 90 days: enter a number/);
    expect(errors[1]).toMatch(/^Homeowner group, anonymised: choose one of the listed values/);
  });

  it("only sends features the model knows", () => {
    const { record } = buildRecord(["cust_spend_90"], {}, { cust_spend_90: "1", injected: "2" });
    expect(Object.keys(record)).toEqual(["cust_spend_90"]);
  });

  it("groups features by family in reading order", () => {
    expect(groupFeatures(["demo_x", "cust_a", "cc_b", "campaign_type"]).map(([k]) => k)).toEqual(["cust", "cc", "campaign", "demo"]);
    expect(familyOf("zzz_odd")).toBe("other");
  });

  it("starts from the demo vector, with nulls kept as missing", () => {
    expect(initialInputs({ a: 1.5, b: null })).toEqual({ a: "1.5", b: null });
  });

  it("flags values outside the observed range without clamping them", () => {
    const m = { feature: "a", family: "cust", dtype: "float64", definition: null, null_rate: 0, min: 0, p50: 5, max: 10 };
    expect(outsideRange(11, m)).toMatch(/above/);
    expect(outsideRange(-1, m)).toMatch(/below/);
    expect(outsideRange(5, m)).toBeNull();
  });
});

import { describe, expect, it } from "vitest";
import { sectionForChapter } from "./use-active-section";

describe("sectionForChapter (which header link the section in view belongs to)", () => {
  it("maps the evidence strip to Model evidence", () => {
    expect(sectionForChapter("evidence")).toBe("Model evidence");
  });

  it("maps every chapter to Product", () => {
    for (const id of ["objectives", "validate", "understand", "estimate", "decide"]) {
      expect(sectionForChapter(id)).toBe("Product");
    }
  });

  it("maps anything else, or nothing, to no link", () => {
    expect(sectionForChapter(null)).toBeNull();
    expect(sectionForChapter("architecture")).toBeNull();
  });
});

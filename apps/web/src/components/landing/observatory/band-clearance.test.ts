import { describe, expect, it } from "vitest";
import { scrollToClear } from "./band-clearance";

describe("scrollToClear (A-05)", () => {
  const band = { top: -40, bottom: 280 };

  it("is 0 when the control is clear of the band, edges touching included", () => {
    expect(scrollToClear({ top: 300, bottom: 340 }, band)).toBe(0);
    expect(scrollToClear({ top: 280, bottom: 320 }, band)).toBe(0);
    expect(scrollToClear({ top: -90, bottom: -40 }, band)).toBe(0);
  });

  it("scrolls down past the band's bottom when that is the shorter way", () => {
    // control near the band's bottom edge: 280 - 250 + 12 = 42 down, against 290 + 12 up
    expect(scrollToClear({ top: 250, bottom: 290 }, band)).toBe(42);
  });

  it("scrolls up past the band's top when that is the shorter way", () => {
    // band rising from below over the control: 340 - 300 + 12 = 52 up, against 600 - 300 + 12 down
    expect(scrollToClear({ top: 300, bottom: 340 }, { top: 300, bottom: 600 })).toBe(-52);
  });

  it("uses the margin it is given", () => {
    expect(scrollToClear({ top: 250, bottom: 290 }, band, 0)).toBe(30);
  });
});

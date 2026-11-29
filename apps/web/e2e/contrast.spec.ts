import { expect, test } from "@playwright/test";
import { contrastRatio, worstContrast } from "./visual/contrast";

/**
 * The WCAG 2.2 contrast math behind the visual probe (e2e/visual/probe.ts), which measures text
 * drawn over the 3D scene, where axe cannot see the pixels. Expected values are worked out by hand
 * from the WCAG relative-luminance formula, e.g. #767676 has luminance 0.18117.
 */
const px = (...colours: [number, number, number][]) => new Uint8ClampedArray(colours.flatMap(([r, g, b]) => [r, g, b, 255]));

test.describe("WCAG contrast math", () => {
  test("black on white is the maximum, 21:1, in either order", () => {
    expect(contrastRatio([0, 0, 0], [255, 255, 255])).toBeCloseTo(21, 5);
    expect(contrastRatio([255, 255, 255], [0, 0, 0])).toBeCloseTo(21, 5);
  });

  test("#767676 on white sits just above the 4.5:1 AA line", () => {
    expect(contrastRatio([0x76, 0x76, 0x76], [255, 255, 255])).toBeCloseTo(4.54, 2);
  });

  test("channels are weighted by luminance: pure red on black is 5.25:1", () => {
    expect(contrastRatio([255, 0, 0], [0, 0, 0])).toBeCloseTo(5.25, 2);
  });

  test("the worst pixel decides: black text over white, #767676, white is 4.62:1", () => {
    expect(worstContrast([0, 0, 0], px([255, 255, 255], [0x76, 0x76, 0x76], [255, 255, 255]))).toBeCloseTo(4.62, 2);
  });

  test("half-transparent text is blended over each pixel: 50% black over white is 3.98:1", () => {
    expect(worstContrast([0, 0, 0], px([255, 255, 255]), 0.5)).toBeCloseTo(3.98, 2);
  });

  test("a capture with no pixels is an error, never a pass", () => {
    expect(() => worstContrast([0, 0, 0], new Uint8ClampedArray(0))).toThrow(/no background pixels/);
  });
});

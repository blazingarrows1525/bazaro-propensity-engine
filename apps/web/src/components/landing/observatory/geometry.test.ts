import { describe, expect, it } from "vitest";
import { A_RANGE, B_RANGE, CUT_DEFAULT, CUT_HIGH, CUT_LOW, OPEN, RING_Y, SHARE_DEFAULT, archPoint, cutFromShare, cutHeight, describeCut, markAngles } from "./geometry";

const DEG = Math.PI / 180;

describe("observatory geometry", () => {
  it("places the arch feet either side of the plinth", () => {
    const left = archPoint(Math.PI);
    const right = archPoint(0);
    [-1.62, 0.26, -0.38].forEach((v, i) => expect(left[i]).toBeCloseTo(v, 6));
    [1.62, 0.26, -0.38].forEach((v, i) => expect(right[i]).toBeCloseTo(v, 6));
  });

  it("the two scales never touch", () => {
    expect(A_RANGE[1] - B_RANGE[0]).toBeGreaterThanOrEqual(4 * DEG - 1e-9);
  });

  it("marks are seeded, distinct and inside their scale", () => {
    const a = markAngles(11, 14, A_RANGE);
    expect(markAngles(11, 14, A_RANGE)).toEqual(a);
    expect(markAngles(12, 14, A_RANGE)).not.toEqual(a);
    expect(a).toHaveLength(14);
    const [lo, hi] = [Math.min(...A_RANGE), Math.max(...A_RANGE)];
    a.forEach((x) => {
      expect(x).toBeGreaterThanOrEqual(lo);
      expect(x).toBeLessThanOrEqual(hi);
    });
    expect(new Set(a).size).toBe(a.length);
  });

  it("clamps the cut-off and never returns NaN", () => {
    expect(cutHeight(0)).toBe(CUT_HIGH);
    expect(cutHeight(1)).toBeCloseTo(CUT_LOW, 9);
    expect(cutHeight(-3)).toBe(CUT_HIGH);
    expect(cutHeight(7)).toBeCloseTo(CUT_LOW, 9);
    expect(cutHeight(Number.NaN)).toBe(cutHeight(CUT_DEFAULT));
    expect(Number.isFinite(cutHeight(Number.NaN))).toBe(true);
  });

  it("a deeper share always sets the plane lower, inside its range", () => {
    let last = -1;
    for (let s = 1; s <= 100; s++) {
      const u = cutFromShare(s);
      expect(u).toBeGreaterThan(last);
      expect(u).toBeLessThanOrEqual(1);
      last = u;
    }
    expect(cutFromShare(100)).toBe(1);
    expect(CUT_DEFAULT).toBe(cutFromShare(SHARE_DEFAULT));
  });

  it("opened, the parts keep their order along the axis and the scales move apart", () => {
    expect(RING_Y + OPEN.ring).toBeLessThan(CUT_HIGH + OPEN.cut);
    expect(OPEN.scaleX).toBeGreaterThan(0);
  });

  it("describes the cut-off in words", () => {
    expect(describeCut(0)).toBe("Top of each ranking only");
    expect(describeCut(0.34)).toBe("Middle of each ranking");
    expect(describeCut(0.67)).toBe("Deep into each ranking");
  });
});

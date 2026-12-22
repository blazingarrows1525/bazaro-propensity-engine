import { describe, expect, it } from "vitest";
import { Pace } from "./pace";

/** The calls, out of `gaps`, on which the pace asked to draw less (1-based). */
const asks = (gaps: number[]) => {
  const pace = new Pace();
  return gaps.flatMap((gap, i) => (pace.tooSlow(gap) ? [i + 1] : []));
};

describe("how fast the scene draws", () => {
  it("never asks for less at 60 frames a second", () => {
    expect(asks(Array(3000).fill(16.7))).toEqual([]);
  });

  it("asks for less after about a second of frames that take 30 ms", () => {
    expect(asks(Array(41).fill(30))).toEqual([40]);
  });

  it("asks within about a second at 2.5 frames a second, instead of mistaking every frame for a hidden tab", () => {
    expect(asks(Array(7).fill(400))).toEqual([3, 6]);
  });

  it("does not count a hidden tab or a sleeping scene as slow drawing", () => {
    expect(asks([5000, 5000, 5000, 5000])).toEqual([]);
    expect(asks([400, 400, 5000, 400])).toEqual([4]);
  });

  it("forgets the odd slow frame once drawing is quick again", () => {
    expect(asks([...Array(30).fill(30), ...Array(200).fill(16.7), ...Array(30).fill(30)])).toEqual([]);
  });
});

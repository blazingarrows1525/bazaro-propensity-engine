import { describe, expect, it } from "vitest";
import { clear } from "./clear";

const label = (x: number, y: number, w = 28, h = 18) => ({ x, y, w, h });

describe("labels that move with a turning scene", () => {
  it("are all shown while there is room", () => {
    expect(clear([label(0, 0), label(0, 20), label(40, 0)])).toEqual([true, true, true]);
  });

  it("leave out the ones that would sit on an earlier one, so a crowded row shows every second or third", () => {
    expect(clear(Array.from({ length: 7 }, (_, i) => label(i * 7, i * 8)))).toEqual([true, false, false, true, false, false, true]);
  });

  it("only count the ones that are shown", () => {
    expect(clear([label(0, 0), label(0, 10), label(0, 20)])).toEqual([true, false, true]);
  });
});

import { describe, expect, it } from "vitest";
import { createFrameCap } from "./frame-cap";

const drawn = (hz: number, seconds = 4) => {
  const due = createFrameCap(60);
  let n = 0;
  for (let i = 0; i < hz * seconds; i++) if (due((i * 1000) / hz)) n++;
  return n / seconds;
};

describe("createFrameCap (E-05)", () => {
  it("never draws more than 60 frames a second on fast displays", () => {
    for (const hz of [75, 120, 144, 165, 240, 300]) {
      expect(drawn(hz), `${hz} Hz`).toBeLessThanOrEqual(61);
      expect(drawn(hz), `${hz} Hz`).toBeGreaterThan(55);
    }
  });

  it("draws every frame of a 60 Hz or slower display", () => {
    expect(drawn(60)).toBeGreaterThanOrEqual(59);
    expect(drawn(30)).toBeGreaterThanOrEqual(29.5);
  });

  it("does not try to catch up after a pause", () => {
    const due = createFrameCap(60);
    expect(due(0)).toBe(true);
    expect(due(5000)).toBe(true);
    expect(due(5002)).toBe(false);
  });
});

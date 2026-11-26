import { describe, expect, it } from "vitest";
import { clampOrbit, rigLerp, type View } from "./rig-math";
import { STOPS } from "./stops";

const view = (i: number): View => ({ position: STOPS[i]!.camera.position, target: STOPS[i]!.camera.target });
const dist = (v: View) => Math.hypot(...v.position.map((p, i) => p - v.target[i]!));
const expectView = (a: View, b: View) => {
  a.position.forEach((p, i) => expect(p).toBeCloseTo(b.position[i]!, 6));
  a.target.forEach((p, i) => expect(p).toBeCloseTo(b.target[i]!, 6));
};

describe("camera rig maths", () => {
  const observe = view(0);
  const validate = view(1);
  const understand = view(2);
  const decide = view(4);

  it("starts and ends exactly on the two views", () => {
    expectView(rigLerp(observe, understand, 0), observe);
    expectView(rigLerp(observe, understand, 1), understand);
  });

  it("never cuts through the object", () => {
    const floor = Math.min(dist(observe), dist(understand));
    for (let k = 0.1; k < 0.95; k += 0.1) expect(dist(rigLerp(observe, understand, k))).toBeGreaterThanOrEqual(floor - 1e-6);
  });

  it("retargets from a mid-move view", () => {
    const m = rigLerp(observe, validate, 0.4);
    expectView(rigLerp(m, decide, 0), m);
    expectView(rigLerp(m, decide, 1), decide);
  });

  it("clamps k and the drag", () => {
    expectView(rigLerp(observe, decide, 3), decide);
    expect(clampOrbit(5, -5)).toEqual([0.7, -0.22]);
    expect(clampOrbit(-5, 5)).toEqual([-0.7, 0.28]);
  });
});

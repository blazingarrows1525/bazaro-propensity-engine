import { PerspectiveCamera, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { ARCH_R, OPEN, archPoint } from "./geometry";
import { clampOrbit, rigLerp, stepBack, type View } from "./rig-math";
import { ESTIMATE, HOME_VIEW, OPEN_VIEW, STOPS } from "./stops";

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

  it("steps back only where the stage is narrower than the view was framed for", () => {
    expect(stepBack(undefined, 0.9)).toBe(1);
    expect(stepBack(1.2, 1.5)).toBe(1);
    expect(stepBack(1.2, 0.6)).toBeCloseTo(2, 6);
    expect(rigLerp({ ...observe, fit: 1.2 }, understand, 1).fit).toBeCloseTo(0, 6);
  });

  // the stage's real proportions at 1024, 1180, 1440, 1366, 1920 (beside the text) and 2560 px wide
  it.each([0.98, 1.03, 1.23, 1.47, 1.44, 1.88])("both scales stay in frame in the whole, opened and Estimate views (stage %s wide to 1 high)", (aspect) => {
    const estimate = STOPS[ESTIMATE]!.camera;
    // the stage fades out over its left 16%; only the Estimate view must keep clear of all of it
    for (const [v, apart, left] of [[HOME_VIEW, 0, 8], [OPEN_VIEW, OPEN.scaleX, 8], [estimate, 0, 15]] as const) {
      const camera = new PerspectiveCamera(28, aspect, 0.1, 60);
      const target = new Vector3(...v.target);
      camera.position.set(...v.position).sub(target).multiplyScalar(stepBack(v.fit, aspect)).add(target);
      camera.lookAt(target);
      camera.updateMatrixWorld();
      const x = Array.from({ length: 61 }, (_, i) => {
        const p = new Vector3(...archPoint((i * 3 * Math.PI) / 180, ARCH_R + 0.16));
        p.x += (i > 30 ? -1 : 1) * apart;
        return p.project(camera).x * 50 + 50;
      });
      expect(Math.min(...x)).toBeGreaterThan(left);
      expect(Math.max(...x)).toBeLessThan(98.5);
    }
  });

  it("clamps k and the drag", () => {
    expectView(rigLerp(observe, decide, 3), decide);
    expect(clampOrbit(5, -5)).toEqual([0.7, -0.22]);
    expect(clampOrbit(-5, 5)).toEqual([-0.7, 0.28]);
  });
});

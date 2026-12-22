import { CubeReflectionMapping, DataUtils } from "three";
import { describe, expect, it } from "vitest";
import { bakeStudio, ROOM, seen, studioLight } from "./studio";

type V = [number, number, number];
const unit = (v: V): V => {
  const l = Math.hypot(...v);
  return [v[0] / l, v[1] / l, v[2] / l];
};
type Level = { width: number; data: Uint16Array };
const levels = (face: number) => (studioLight().image as unknown as { mipmaps: Level[] }[])[face]!.mipmaps;
/** The light stored in one face of the cube at (u, v), each from -1 to 1, as the graphics card reads it. */
function texel(face: number, u: number, v: number) {
  const { width: n, data } = levels(face)[0]!;
  const x = Math.min(n - 1, Math.floor(((u + 1) / 2) * n));
  const y = Math.min(n - 1, Math.floor(((v + 1) / 2) * n));
  return [0, 1, 2].map((k) => DataUtils.fromHalfFloat(data[(y * n + x) * 4 + k]!));
}

describe("the studio light", () => {
  it("shows a mirror the big soft light above, the wall in front, and a floor darker than the ceiling", () => {
    seen(unit([-2, 9, 4]), 0, 1).forEach((c) => expect(c).toBeCloseTo(8.5, 5));
    seen([0, 0, 1], 0, 1).forEach((c, i) => expect(c).toBeCloseTo(ROOM.wall[i]!, 5));
    expect(seen(unit([0.4, -1, -0.6]), 0, 1)[0]!).toBeLessThan(seen(unit([0.9, 1, -0.9]), 0, 1)[0]! * 0.3);
  });

  it("gives rougher surfaces a wider, dimmer light", () => {
    const up = unit([-2, 9, 4]);
    const [sharp, soft, rough] = [seen(up, 0, 1)[0]!, seen(up, 0.5, 96)[0]!, seen(up, 1, 256)[0]!];
    expect(sharp).toBeGreaterThan(soft);
    expect(soft).toBeGreaterThan(rough);
    expect(rough).toBeGreaterThan(ROOM.wall[0]);
  });

  it("is a cube three.js reads as an already filtered light: five levels, from 128 pixels down to 8", () => {
    const t = studioLight();
    expect(t.mapping).toBe(CubeReflectionMapping);
    expect((t as { isPMREMTexture?: boolean }).isPMREMTexture).toBe(true);
    expect(t.image).toHaveLength(6);
    expect(levels(0).map((l) => l.width)).toEqual([128, 64, 32, 16, 8]);
  });

  it("is stored mirrored left to right, because that is how three.js reads a cube made off the graphics card", () => {
    // three.js looks up (-x, y, z), so the cool strip on the right (+x) must sit on the -x face: (-1, -v, u)
    const d = unit([-9, 2, 2]);
    const [r, , b] = texel(1, d[2] / -d[0], -d[1] / -d[0]);
    expect(r! / b!).toBeCloseTo(0.88, 1);
    expect(b).toBeCloseTo(13, 0);
  });

  it("does the sums once a visit, a face at a time when asked to wait, and gives each renderer its own texture", async () => {
    await bakeStudio();
    const [a, b] = [studioLight(), studioLight()];
    expect(a).not.toBe(b);
    expect(a.image[0]).toBe(b.image[0]);
  });
});

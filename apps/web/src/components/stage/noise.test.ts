import { describe, expect, it } from "vitest";
import { bakeNoise, CELLS, noiseTexture, SLOPE } from "./noise";

const SIZE = CELLS * 4;
const voxel = (x: number, y: number, z: number, k: number) => (noiseTexture().image.data as Uint8Array)[((((z + SIZE) % SIZE) * SIZE + ((y + SIZE) % SIZE)) * SIZE + ((x + SIZE) % SIZE)) * 4 + k]! / 255;

describe("the noise block", () => {
  it("stores slopes that match its own values, across the seam where it repeats too", async () => {
    await bakeNoise();
    let worst = 0;
    for (const x of [-1, 0, 5, 17, 40, SIZE - 1])
      for (const y of [3, 30]) {
        const slope = (voxel(x, y, 9, 0) - 0.5) * 2 * SLOPE;
        const measured = ((voxel(x + 1, y, 9, 3) - voxel(x - 1, y, 9, 3)) / 2) * 4; // per cell of 4 voxels
        worst = Math.max(worst, Math.abs(slope - measured));
      }
    expect(worst).toBeLessThan(0.25);
  });

  it("uses its whole range and leans neither up nor down, so distance blurs it to flat", () => {
    const data = noiseTexture().image.data as Uint8Array;
    let [sum, value, low, high] = [0, 0, 255, 0];
    for (let i = 0; i < data.length; i += 4) {
      sum += data[i]!;
      value += data[i + 3]!;
      low = Math.min(low, data[i + 3]!);
      high = Math.max(high, data[i + 3]!);
    }
    const n = data.length / 4;
    expect(Math.abs(sum / n - 127.5)).toBeLessThan(1.5);
    expect(Math.abs(value / n - 127.5)).toBeLessThan(8);
    expect(high - low).toBeGreaterThan(200);
  });

  it("is made once and shared", () => {
    expect(noiseTexture()).toBe(noiseTexture());
  });
});

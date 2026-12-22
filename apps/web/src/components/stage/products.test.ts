import { describe, expect, it } from "vitest";
import { PRODUCTS } from "./cast";
import { SIZES } from "./formations";
import { MODELS } from "./products";
import { coarsely } from "./soft-geometry";

const triangles = () => PRODUCTS.reduce((n, p) => {
  const g = MODELS[p.id].geometry();
  return n + (g.index?.count ?? g.attributes.position!.count) / 3;
}, 0);

describe("the twelve groceries", () => {
  it.each(PRODUCTS.map((p, i) => [p.id, i] as const))("%s is as big as the layouts and collisions think it is", (id, i) => {
    const g = MODELS[id].geometry();
    g.computeBoundingBox();
    const { min, max } = g.boundingBox!;
    const { w, h, d } = SIZES[i]!;
    for (const [real, planned, axis] of [[max.x - min.x, w, "wide"], [max.y - min.y, h, "tall"], [max.z - min.z, d, "deep"]] as const) {
      expect(Math.abs(real - planned), `${id} is ${real.toFixed(2)} ${axis}, planned ${planned}`).toBeLessThan(0.03);
    }
    // centred on its middle, so it turns and bends around itself
    expect(Math.abs(max.y + min.y)).toBeLessThan(0.2);
  });

  it("stay light enough for a phone: under 60,000 triangles all together", () => {
    expect(triangles()).toBeLessThan(60_000);
  });

  it("have a coarse version for drawing on the processor: the same sizes from under a third of the triangles", () => {
    const fine = triangles();
    expect(coarsely(triangles)).toBeLessThan(fine / 3);
    expect(triangles(), "only what is made inside is coarse").toBe(fine);
    for (const [i, p] of PRODUCTS.entries()) {
      const g = coarsely(() => MODELS[p.id].geometry());
      const { min, max } = g.boundingBox!;
      expect(Math.abs(max.x - min.x - SIZES[i]!.w), p.id).toBeLessThan(0.07);
      expect(Math.abs(max.y - min.y - SIZES[i]!.h), p.id).toBeLessThan(0.07);
      expect(Array.from(g.attributes.normal!.array).every(Number.isFinite), p.id).toBe(true);
    }
  });

  it("carry collision balls that cover them, and little else", () => {
    for (const [i, p] of PRODUCTS.entries()) {
      const { w, h, d } = SIZES[i]!;
      for (const [x, y, z, r] of MODELS[p.id].bumpers) {
        expect(r).toBeGreaterThan(0);
        expect(Math.abs(x) + r).toBeLessThan(w / 2 + 0.35);
        expect(Math.abs(y) + r).toBeLessThan(h / 2 + 0.35);
        expect(Math.abs(z)).toBeLessThan(d);
      }
    }
  });
});

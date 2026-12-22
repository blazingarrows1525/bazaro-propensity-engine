/** Where everything stands in each scene: pure geometry, checked without WebGL. */
import { describe, expect, it } from "vitest";
import { barLayout, formation, FORMATIONS, layersLayout, priceEdge, queueLayout, SIZES, standLayout, TILT, tilted, type Slot, underArch } from "./formations";

const wide: Slot = { w: 11, h: 8.4 };
const phone: Slot = { w: 3.6, h: 3.4 };
const rates = [0.73, 0.54, 0.51, 0.46, 0.31, 0.23, 0.22, 0.2, 0.19, 0.19, 0.17, 0.17];

describe("formations", () => {
  it.each(FORMATIONS.flatMap((name) => [[name, "wide", wide], [name, "phone", phone]] as const))("%s fits its %s slot", (name, _, slot) => {
    const homes = formation(name, slot, { values: rates, time: 0 });
    expect(homes).toHaveLength(12);
    for (const h of homes) {
      expect(Number.isFinite(h.x + h.y + h.z + h.scale + h.rx + h.ry + h.rz)).toBe(true);
      if (h.scale === 0) continue; // off stage
      // a product may lean over the edge of its slot, never leave it (the belt runs off on purpose)
      expect(Math.abs(h.y)).toBeLessThan(slot.h / 2 + 0.1);
      if (name !== "belt") expect(Math.abs(h.x)).toBeLessThan(slot.w / 2 + 0.1);
    }
  });

  // the landing's slots at 1024, 1440 and 1920 wide (hero beside its headline) and at 390 (stands across the page)
  const hero: Slot[] = [{ w: 5.12, h: 7.04 }, { w: 7.2, h: 8.36 }, { w: 9.6, h: 10.16 }];
  const strips: Slot[] = [{ w: 14.4, h: 4.16 }, { w: 3.9, h: 2.56 }];

  it("the haul keeps every product whole inside its box, a little in from the sides, clear of the headline beside it", () => {
    for (const slot of [wide, phone, ...hero]) {
      formation("haul", slot, { values: null, time: 0 }).forEach((h, i) => {
        const size = SIZES[i]!;
        expect(Math.abs(h.x) + (Math.hypot(size.w, size.d) / 2) * h.scale, `product ${i} across, ${slot.w} wide`).toBeLessThanOrEqual(slot.w * 0.43 + 1e-9);
        expect(Math.abs(h.y) + (size.h / 2) * h.scale, `product ${i} up and down, ${slot.h} high`).toBeLessThanOrEqual(slot.h * 0.5 + 1e-9);
      });
    }
  });

  it("the closing row stands in two rows where there is no width for twelve, inside its slot", () => {
    const slot = { w: 3.58, h: 2.08 };
    const homes = formation("finale", slot, { values: null, time: 0 });
    const twelve = slot.w / 12.4 * 0.62; // the size they would have in one row
    expect(homes[0]!.scale).toBeGreaterThan(twelve * 1.6);
    expect(new Set(homes.map((h) => (h.y > 0 ? "up" : "down"))).size).toBe(2);
    homes.forEach((h, i) => {
      expect(Math.abs(h.y) + (SIZES[i]!.h / 2) * h.scale, `${i} stays inside`).toBeLessThan(slot.h * 0.56);
      expect(Math.abs(h.x) + (SIZES[i]!.w / 2) * h.scale, `${i} stays inside`).toBeLessThan(slot.w * 0.54);
    });
    const wide = formation("finale", { w: 14, h: 2.9 }, { values: null, time: 0 });
    expect(wide.every((h, i) => i === 0 || h.x > wide[i - 1]!.x)).toBe(true); // one row where there is room
  });

  it("the arch reads a product standing in it, and not one that is only flying past", () => {
    const home = { x: 0, scale: 1 };
    expect(underArch({ p: { x: 0.05 }, home }, 0)).toBe(true);
    expect(underArch({ p: { x: 0.4 }, home: { x: 0.4, scale: 1 } }, 0)).toBe(false); // not there yet
    expect(underArch({ p: { x: 0.05 }, home: { x: 6, scale: 1 } }, 0)).toBe(false); // on its way to another place
    expect(underArch({ p: { x: 0.05 }, home: { x: 0, scale: 0 } }, 0)).toBe(false); // out of sight, going round again
  });

  it("the haul fills a tall box with three columns of bigger products, and a wide one with four", () => {
    const columns = (slot: Slot) => new Set(formation("haul", slot, { values: null, time: 0 }).map((h) => Math.round((h.x / slot.w) * 5))).size;
    const [tall, wide4] = [formation("haul", { w: 7.2, h: 8.36 }, { values: null, time: 0 }), formation("haul", { w: 7.2, h: 4.2 }, { values: null, time: 0 })];
    expect(columns({ w: 7.2, h: 8.36 })).toBe(3);
    expect(tall[0]!.scale).toBeGreaterThan(0.93); // the milk stands over two units high
    expect(tall[0]!.scale).toBeGreaterThan(wide4[0]!.scale * 1.3);
    expect(Math.max(...tall.map((h) => h.y)) - Math.min(...tall.map((h) => h.y))).toBeGreaterThan(8.36 * 0.55);
  });

  it("the bars' front feet stay above the floor of their slot after the tilt, clear of the caption below", () => {
    for (const slot of [wide, phone, { w: 6.4, h: 3.6 }, { w: 3.6, h: 3.36 }]) {
      const pitch = Math.min(slot.w / 6.75, slot.h / 4.1);
      for (const bar of barLayout(slot, rates)) {
        const foot = tilted({ x: bar.x, y: bar.foot, z: bar.z + bar.width / 2 }, TILT.bars);
        expect(foot.y, `${slot.w} × ${slot.h}`).toBeGreaterThanOrEqual(-slot.h / 2 + 0.25 * pitch);
      }
    }
  });

  it("the stands' platforms stay above the floor of their slot, clear of the text below", () => {
    // a platform reaches 0.62 of its radius below the stand's centre: lowered 0.3, then tilted 0.2 (pieces.ts)
    for (const slot of [wide, phone, ...strips]) for (const s of standLayout(slot)) expect(s.y - 0.62 * s.radius, `${slot.w} × ${slot.h}`).toBeGreaterThanOrEqual(-slot.h / 2 + 0.2);
  });

  it("the haul leaves no two products on top of each other", () => {
    for (const slot of [wide, phone]) {
      const homes = formation("haul", slot, { values: null, time: 0 });
      for (let i = 0; i < 12; i++)
        for (let j = i + 1; j < 12; j++) {
          const [a, b] = [homes[i]!, homes[j]!];
          if (!a.scale || !b.scale) continue;
          expect(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z), `${i} and ${j}`).toBeGreaterThan(0.6 * (a.scale + b.scale));
        }
    }
  });

  it("bars stand as tall as their values, from one floor", () => {
    const bars = barLayout(wide, rates);
    const heights = bars.map((b) => b.height);
    expect(heights[0]! / heights[1]!).toBeCloseTo(0.73 / 0.54, 5);
    expect(heights[11]! / heights[0]!).toBeCloseTo(0.17 / 0.73, 5);
    expect(new Set(bars.map((b) => b.width)).size).toBe(1);
  });

  it("without published values every bar is the same height", () => {
    expect(new Set(barLayout(wide, null).map((b) => b.height)).size).toBe(1);
  });

  it("each product stands on top of its own bar", () => {
    const bars = barLayout(wide, rates);
    formation("bars", wide, { values: rates, time: 0 }).forEach((h, i) => {
      const [bar, size] = [bars[i]!, SIZES[i]!];
      const place = tilted({ x: bar.x, y: bar.foot + bar.height + (size.h / 2) * h.scale, z: bar.z }, TILT.bars);
      for (const axis of ["x", "y", "z"] as const) expect(h[axis]).toBeCloseTo(place[axis], 5);
    });
  });

  it.each([["wide", wide], ["phone", phone]] as const)("the front row's prices sit on their own bars, clear of every product (%s)", (_, slot) => {
    const bars = barLayout(slot, rates);
    const homes = formation("bars", slot, { values: rates, time: 0 });
    for (let i = 6; i < 12; i++) {
      const at = priceEdge(slot, rates, i);
      const bar = bars[i]!;
      const edge = tilted({ x: bar.x, y: bar.foot + bar.height, z: bar.z + bar.width / 2 }, TILT.bars);
      const foot = tilted({ x: bar.x, y: bar.foot, z: bar.z + bar.width / 2 }, TILT.bars);
      expect(at.y).toBeLessThan(edge.y - 0.1);
      expect(at.y).toBeGreaterThan(foot.y + 0.1);
      expect(Math.abs(at.x - edge.x)).toBeLessThan(bar.width / 2);
      // nothing stands lower than the top of a front bar except on the bars beside it
      homes.slice(0, 6).forEach((h) => expect(h.y - (h.scale * 0.6) / 2).toBeGreaterThan(at.y));
    }
  });

  it("small values stay small: the last tenths are slivers beside the first", () => {
    const steps = queueLayout(wide, [0.42, 0.11, 0.05, 0.03, 0.02, 0.01, 0.007, 0.004, 0.003, 0.002]);
    expect(steps[1]!.height / steps[0]!.height).toBeCloseTo(0.11 / 0.42, 5);
    expect(steps[9]!.height).toBeLessThan(steps[0]!.height * 0.03);
  });

  it("real and simulated groups stand apart", () => {
    const homes = formation("stands", wide, { values: null, time: 0 });
    const [real, ghosts] = [homes.slice(0, 6), homes.slice(6)];
    expect(Math.max(...real.map((h) => h.x))).toBeLessThan(Math.min(...ghosts.map((h) => h.x)) - 0.8);
  });

  it("the carton opens into five layers, bottom to top", () => {
    const [closed, open] = [layersLayout(wide, 0), layersLayout(wide, 1)];
    expect(open).toHaveLength(5);
    for (let i = 1; i < 5; i++) {
      expect(open[i]!.y).toBeGreaterThan(open[i - 1]!.y);
      expect(open[i]!.y - open[i - 1]!.y).toBeGreaterThan((closed[i]!.y - closed[i - 1]!.y) * 1.3);
    }
  });
});

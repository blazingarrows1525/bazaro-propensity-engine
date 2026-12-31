/** Where everything stands in each scene: pure geometry, checked without WebGL. */
import { Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { PRODUCTS } from "./cast";
import { barLayout, formation, FORMATIONS, layersLayout, priceEdge, queueLayout, scenery, shelving, SIZES, standLayout, TILT, tilted, type Formation, type Slot, underArch } from "./formations";
import { MODELS } from "./products";
import { Body, World } from "./world";

const wide: Slot = { w: 11, h: 8.4 };
const phone: Slot = { w: 3.6, h: 3.4 };
const rates = [0.73, 0.54, 0.51, 0.46, 0.31, 0.23, 0.22, 0.2, 0.19, 0.19, 0.17, 0.17];
// the page's real slots: the opening beside the headline (1280, 1440, 1920) and under it, the strips, the framed scenes and a page header
const SLOTS: Record<Formation, Slot[]> = {
  haul: [{ w: 6.4, h: 7.04 }, { w: 7.2, h: 8.36 }, { w: 9.6, h: 10.16 }, { w: 3.9, h: 2.98, narrow: true }, { w: 3.6, h: 1.76, narrow: true }, { w: 12.7, h: 3.84, narrow: true }],
  finale: [{ w: 14.4, h: 3.2 }, { w: 10.6, h: 3.2 }, { w: 3.9, h: 2.4, narrow: true }],
  bars: [{ w: 7.98, h: 6.65 }, { w: 3.58, h: 2.98 }],
  queue: [{ w: 7.37, h: 5.9 }, { w: 3.58, h: 2.86 }],
  layers: [{ w: 6.28, h: 7.33 }, { w: 3.58, h: 4.18 }],
  stands: [{ w: 13.73, h: 4.16 }, { w: 3.58, h: 1.63 }],
  belt: [{ w: 14.4, h: 3.84 }, { w: 3.9, h: 2.56 }],
  trio: [{ w: 4, h: 2.5 }],
};
const all = FORMATIONS.flatMap((name) => SLOTS[name].map((slot) => [name, `${slot.w} × ${slot.h}`, slot] as const));

describe("formations", () => {
  it.each(all)("%s fits its slot of %s, every pack upright", (name, _, slot) => {
    const homes = formation(name, slot, { values: rates, time: 0 });
    const { tilt } = scenery(name, slot);
    expect(homes).toHaveLength(12);
    homes.forEach((h, i) => {
      expect(Number.isFinite(h.x + h.y + h.z + h.scale + h.ry)).toBe(true);
      expect(h.rx === 0 && h.rz === 0).toBe(true);
      if (h.scale === 0) return; // off stage
      const top = tilted({ x: h.x, y: h.y + (SIZES[i]!.h / 2) * h.scale, z: h.z }, tilt);
      const foot = tilted({ x: h.x, y: h.y - (SIZES[i]!.h / 2) * h.scale, z: h.z }, tilt);
      expect(top.y, `${i} at the top`).toBeLessThan(slot.h / 2 + 0.05);
      expect(foot.y, `${i} at the foot`).toBeGreaterThan(-slot.h / 2);
      if (name !== "belt") expect(Math.abs(h.x) + (SIZES[i]!.w / 2) * h.scale * 0.8, `${i} at the side`).toBeLessThan(slot.w / 2 + 0.1); // the belt runs off on purpose
    });
  });

  it.each(all.filter(([name]) => name !== "belt"))("in %s (%s) everything stands: on its boards or bars, clear of its neighbours, and stays there", (name, _, slot) => {
    const homes = formation(name, slot, { values: rates, time: 0 });
    const bodies = homes.map((h, i) => {
      const b = new Body({ ...SIZES[i]!, kind: MODELS[PRODUCTS[i]!.id].kind, soft: 0 }, i);
      b.setHome(h);
      b.settle();
      b.state = "loose";
      b.touched = 1e9; // nobody straightens it up
      return b;
    });
    const world = new World(bodies);
    const bars = name === "bars" ? barLayout(slot, rates) : name === "queue" ? queueLayout(slot, rates) : [];
    world.boxes = [...scenery(name, slot).boxes, ...bars.map((b) => ({ x: b.x, y: b.foot + b.height / 2, z: b.z, w: b.width, h: b.height, d: b.width }))];
    for (let i = 0; i < 60; i++) world.step(1 / 60);
    bodies.forEach((b, i) => {
      if (!b.home.scale) return;
      expect(b.p.distanceTo(new Vector3(b.home.x, b.home.y, b.home.z)), `${PRODUCTS[i]!.id} moved`).toBeLessThan(0.06);
      expect(b.q.angleTo(b.homeQ), `${PRODUCTS[i]!.id} leans`).toBeLessThan(b.home.scale > 0.3 ? 0.065 : 0.1); // under four degrees with nothing holding it up; six for the smallest, on phones
    });
  });

  it("the opening fills a tall window with three boards, and a phone's box with two, two packs deep", () => {
    expect(SLOTS.haul.map((s) => shelving("haul", s))).toEqual(["three", "three", "three", "two", "two", "two"]);
    const [desk, phone2] = [formation("haul", SLOTS.haul[1]!, { values: null, time: 0 }), formation("haul", SLOTS.haul[3]!, { values: null, time: 0 })];
    expect(desk[0]!.scale).toBeGreaterThan(0.85); // the milk stands two units high
    // seen beside the headline, a wider window moves nothing: the picture of the shelf stays true
    expect(formation("haul", { w: 12, h: 8.36 }, { values: null, time: 0 })).toEqual(desk);
    expect(phone2[0]!.scale).toBeGreaterThan(0.4);
    expect(new Set(phone2.map((h) => Math.sign(h.z))).size).toBe(2);
  });

  it("the arch reads a product standing in it, and not one that is only flying past", () => {
    expect(underArch({ p: { x: 0.05 }, home: { x: 0, scale: 1 } })).toBe(true);
    expect(underArch({ p: { x: 0.4 }, home: { x: 0.4, scale: 1 } })).toBe(false); // not there yet
    expect(underArch({ p: { x: 0.05 }, home: { x: 6, scale: 1 } })).toBe(false); // on its way to another place
    expect(underArch({ p: { x: 0.05 }, home: { x: 0, scale: 0 } })).toBe(false); // out of sight, going round again
  });

  it("the bars' front feet stay above the floor of their slot after the tilt, clear of the caption below", () => {
    for (const slot of [wide, phone, ...SLOTS.bars]) {
      for (const bar of barLayout(slot, rates)) {
        const foot = tilted({ x: bar.x, y: bar.foot, z: bar.z + bar.width / 2 }, TILT.bars);
        expect(foot.y, `${slot.w} × ${slot.h}`).toBeGreaterThanOrEqual(-slot.h / 2 + 0.06 * slot.h);
      }
    }
  });

  it("bars stand as tall as their values, from one floor", () => {
    const bars = barLayout(wide, rates);
    const heights = bars.map((b) => b.height);
    expect(heights[0]! / heights[1]!).toBeCloseTo(0.73 / 0.54, 5);
    expect(heights[11]! / heights[0]!).toBeCloseTo(0.17 / 0.73, 5);
    expect(new Set(bars.map((b) => b.width)).size).toBe(1);
    expect(new Set(bars.map((b) => b.foot)).size).toBe(1);
  });

  it("without published values every bar is the same height", () => {
    expect(new Set(barLayout(wide, null).map((b) => b.height)).size).toBe(1);
  });

  it.each(SLOTS.bars.map((s) => [`${s.w} × ${s.h}`, s] as const))("the front row's prices sit on their own bars, clear of every product (%s)", (_, slot) => {
    const bars = barLayout(slot, rates);
    const homes = formation("bars", slot, { values: rates, time: 0 });
    for (let i = 6; i < 12; i++) {
      const at = priceEdge(slot, rates, i);
      const bar = bars[i]!;
      expect(at.y).toBeLessThan(bar.foot + bar.height);
      expect(at.y).toBeGreaterThan(bar.foot + 0.08);
      // nothing stands lower than the top of a front bar except on the bars beside it
      homes.slice(0, 6).forEach((h, k) => expect(h.y - (SIZES[k]!.h / 2) * h.scale).toBeGreaterThan(at.y));
    }
  });

  it("small values stay small: the last tenths are slivers beside the first", () => {
    const steps = queueLayout(wide, [0.42, 0.11, 0.05, 0.03, 0.02, 0.01, 0.007, 0.004, 0.003, 0.002]);
    expect(steps[1]!.height / steps[0]!.height).toBeCloseTo(0.11 / 0.42, 5);
    expect(steps[9]!.height).toBeLessThan(steps[0]!.height * 0.03);
  });

  it("real and simulated groups stand apart", () => {
    for (const slot of SLOTS.stands) {
      const homes = formation("stands", slot, { values: null, time: 0 });
      const edge = (h: (typeof homes)[number], i: number) => (SIZES[i]!.w / 2) * h.scale;
      expect(Math.max(...homes.slice(0, 6).map((h, i) => h.x + edge(h, i)))).toBeLessThan(0);
      expect(Math.min(...homes.slice(6).map((h, i) => h.x - edge(h, i + 6)))).toBeGreaterThan(0);
      const [real, simulated] = standLayout(slot);
      expect(real.x + real.radius * 1.15).toBeLessThan(simulated.x - simulated.radius * 1.15);
    }
  });

  it("the carton opens into five layers, bottom to top, inside its slot", () => {
    for (const slot of [wide, ...SLOTS.layers]) {
      const [closed, open] = [layersLayout(slot, 0), layersLayout(slot, 1)];
      expect(open).toHaveLength(5);
      for (let i = 1; i < 5; i++) expect(open[i]!.y - open[i - 1]!.y).toBeGreaterThan((closed[i]!.y - closed[i - 1]!.y) * 1.3);
      expect(open[4]!.y + open[4]!.height * 1.5).toBeLessThan(slot.h / 2);
    }
  });
});

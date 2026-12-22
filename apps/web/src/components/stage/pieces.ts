import {
  CanvasTexture, CatmullRomCurve3, Color, DoubleSide, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, RepeatWrapping, SRGBColorSpace,
  TubeGeometry, Vector3, type BufferGeometry, type Material,
} from "three";
import { barLayout, beltLayout, layersLayout, queueLayout, standLayout, TILT, type Bar, type Slot } from "./formations";
import { jellyMaterial, jellyShadow, jellyUniforms, type JellyUniforms } from "./jelly";
import { PACK } from "./labels";
import { madeOf, rounded, softBox, turned, type Skin } from "./soft-geometry";
import { Spring } from "./spring";

/** What the groceries stand on. Each set belongs to one slot of the page, moves with it, and pops in and out. */
export type SceneState = { slot: Slot; x: number; y: number; on: boolean; values: readonly number[] | null; share: number; layer: number | null; age: number };

const NONE: [number, number, number, number] = [0, 0, 0, 0];
const plain = (skin: Skin, size: [number, number, number], r: number, middle: [number, number, number] = [2, 6, 2], shape?: (p: Vector3) => void) =>
  softBox(size, r, { front: NONE }, { skin, middle, ...(shape ? { shape } : {}) });

class Soft extends Mesh<BufferGeometry, Material> {
  readonly u: JellyUniforms;
  readonly tint: Color;
  readonly tintTo: Color;
  constructor(geometry: BufferGeometry, color: string, simple: boolean, { rooted = true, clearcoat = 0.5 } = {}) {
    geometry.computeBoundingBox();
    const box = geometry.boundingBox!;
    const u = jellyUniforms(box.min.y, box.max.y - box.min.y, rooted);
    const material = jellyMaterial(u, { color, simple, clearcoat, roughness: 0.46 });
    super(geometry, material);
    this.u = u;
    this.tint = material.color;
    this.tintTo = new Color(color);
    this.castShadow = this.receiveShadow = true;
    this.customDepthMaterial = jellyShadow(u);
  }
  ease(dt: number) {
    this.tint.lerp(this.tintTo, 1 - Math.exp(-8 * dt));
  }
  free() {
    this.geometry.dispose();
    this.material.dispose();
    this.customDepthMaterial?.dispose();
  }
}

abstract class Piece {
  readonly group = new Group();
  protected readonly shown = new Spring(0, 0, 11, 0.5);
  abstract update(dt: number, s: SceneState): void;
  protected appear(dt: number, s: SceneState) {
    this.shown.target = s.on ? 1 : 0;
    const v = this.shown.step(dt);
    this.group.visible = v > 0.01;
    this.group.position.set(s.x, s.y, 0);
    return Math.max(0, v);
  }
  dispose() {
    this.group.traverse((o) => {
      if (o instanceof Soft) o.free();
      else if (o instanceof Mesh) {
        o.geometry.dispose();
        (o.material as Material).dispose();
      }
    });
  }
}

/** Bars that grow to their value, sway when they arrive, and can be coloured one by one. */
class Bars extends Piece {
  readonly bars: { mesh: Soft; height: Spring; sway: Spring }[];
  constructor(
    count: number,
    private readonly layout: (slot: Slot, values: readonly number[] | null) => Bar[],
    private readonly paint: (index: number, s: SceneState) => string,
    simple: boolean,
    [rx, ry]: readonly [number, number],
  ) {
    super();
    this.group.rotation.set(rx, ry, 0);
    const geometry = plain("wood", [1, 1, 1], 0.045);
    this.bars = Array.from({ length: count }, () => {
      const mesh = new Soft(geometry.clone(), PACK.white, simple);
      this.group.add(mesh);
      return { mesh, height: new Spring(0, 0, 10, 0.34), sway: new Spring(0, 0, 15, 0.12) };
    });
    geometry.dispose();
  }
  update(dt: number, s: SceneState) {
    const shown = this.appear(dt, s);
    if (!this.group.visible) return;
    this.layout(s.slot, s.values).forEach((bar, i) => {
      const { mesh, height, sway } = this.bars[i]!;
      height.target = bar.height;
      const h = Math.max(0, height.step(dt)) * shown;
      sway.velocity += height.velocity * dt * 1.6;
      sway.step(dt);
      const unit = bar.width;
      mesh.scale.setScalar(unit * Math.max(0.01, Math.min(1, shown)));
      const stretch = Math.max(-0.88, h / unit - 1); // the middle shrinks or grows, the rounded edges keep their size
      mesh.u.uStretch.value = stretch;
      mesh.u.uFoot.value = -0.5;
      mesh.u.uTall.value = 1 + stretch;
      mesh.u.uBend.value.x = sway.value * (i % 2 ? 1 : -1);
      mesh.position.set(bar.x, bar.foot + unit / 2, bar.z);
      mesh.tintTo.set(this.paint(i, s));
      mesh.ease(dt);
    });
  }
  /** Something landed on, or was pulled off, this bar. */
  knock(i: number, power: number) {
    const b = this.bars[i];
    if (b) b.sway.velocity += power;
  }
}

/** The checkout: a moving belt, and an arch whose light reads everything that passes. */
class Belt extends Piece {
  private readonly bed: Soft;
  private readonly top: Mesh<PlaneGeometry, MeshStandardMaterial>;
  private readonly arch: Soft;
  private readonly beam: Mesh<PlaneGeometry, MeshBasicMaterial>;
  private readonly line: Mesh<PlaneGeometry, MeshBasicMaterial>;
  private flash = 0;
  constructor(simple: boolean) {
    super();
    this.group.rotation.set(TILT.belt[0], TILT.belt[1], 0);
    this.bed = new Soft(plain("plastic", [4, 0.34, 1], 0.15, [16, 2, 2]), PACK.ink, simple, { rooted: false });
    const stripes = document.createElement("canvas");
    stripes.width = 64;
    stripes.height = 8;
    const c = stripes.getContext("2d")!;
    c.fillStyle = "#2b3478";
    c.fillRect(0, 0, 64, 8);
    c.fillStyle = "#39438f";
    c.fillRect(0, 0, 28, 8);
    const map = new CanvasTexture(stripes);
    map.colorSpace = SRGBColorSpace;
    map.wrapS = RepeatWrapping;
    map.repeat.x = 16;
    this.top = new Mesh(new PlaneGeometry(1, 1), new MeshStandardMaterial({ map, roughness: 0.7 }));
    this.top.rotation.x = -Math.PI / 2;
    this.top.receiveShadow = true;
    const path = new CatmullRomCurve3(
      ([[0, 0, 0.62], [0, 0.55, 0.62], [0, 1.1, 0.6], [0, 1.32, 0.42], [0, 1.36, 0], [0, 1.32, -0.42], [0, 1.1, -0.6], [0, 0.55, -0.62], [0, 0, -0.62]] as const).map((p) => new Vector3(...p)),
    );
    const tube = new TubeGeometry(path, 70, 0.115, 12);
    tube.deleteAttribute("uv");
    this.arch = new Soft(madeOf(tube, "metal"), "#e4e8ee", simple);
    const light = document.createElement("canvas");
    light.width = 4;
    light.height = 64;
    const l = light.getContext("2d")!;
    const g = l.createLinearGradient(0, 0, 0, 64);
    g.addColorStop(0, "rgba(239,65,48,.9)");
    g.addColorStop(1, "rgba(239,65,48,.35)");
    l.fillStyle = g;
    l.fillRect(0, 0, 4, 64);
    const fade = new CanvasTexture(light);
    fade.colorSpace = SRGBColorSpace;
    const glow = { transparent: true, depthWrite: false, side: DoubleSide, toneMapped: false } as const;
    this.beam = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({ map: fade, ...glow }));
    this.beam.rotation.y = Math.PI / 2;
    this.line = new Mesh(new PlaneGeometry(0.07, 1), new MeshBasicMaterial({ color: "#ff2d1a", ...glow }));
    this.line.rotation.x = -Math.PI / 2;
    this.group.add(this.bed, this.top, this.arch, this.beam, this.line);
  }
  update(dt: number, s: SceneState) {
    const shown = this.appear(dt, s);
    if (!this.group.visible) return;
    const b = beltLayout(s.slot);
    const k = Math.min(1, shown);
    this.bed.scale.set((b.length / 4) * shown, b.depth, b.depth * 1.04);
    this.bed.position.set(0, b.top - 0.17 * b.depth - 0.01, 0);
    this.top.scale.set(b.length * 0.985 * shown, b.depth * 0.84, 1);
    this.top.position.set(0, b.top + 0.004, 0);
    this.top.material.map!.offset.x = (this.top.material.map!.offset.x + (dt * b.speed * 16) / b.length) % 1;
    this.arch.scale.setScalar(b.depth * shown);
    this.arch.position.set(0, b.top - 0.02, 0);
    this.arch.u.uBend.value.x = Math.sin(s.age * 9) * 0.05 * Math.exp(-s.age * 1.6) + this.flash * 0.02;
    this.flash = Math.max(0, this.flash - dt * 3.2);
    this.beam.scale.set(b.depth * 1.14, b.depth * 1.24 * k, 1);
    this.beam.position.set(0, b.top + b.depth * 0.63 * k, 0);
    this.beam.material.opacity = (0.5 + 0.08 * Math.sin(s.age * 7) + this.flash * 0.4) * k;
    this.line.scale.set(1 + this.flash * 2, b.depth * 0.84 * k, 1);
    this.line.position.set(0, b.top + 0.012, 0);
    this.arch.tintTo.set(this.flash > 0.05 ? "#8ff0bd" : PACK.white);
    this.arch.ease(dt * 1.6);
  }
  scanned() {
    this.flash = 1;
  }
}

/** The milk carton, sliced into the five steps of the pipeline. */
class Layers extends Piece {
  readonly slabs: { mesh: Soft; y: Spring; out: Spring; turn: Spring }[];
  private readonly open = new Spring(0, 0, 6, 0.42);
  constructor(simple: boolean) {
    super();
    const colors = [PACK.blue, PACK.leaf, PACK.gold, PACK.tomato, PACK.white];
    this.slabs = colors.map((color, i) => {
      const roof = i === colors.length - 1;
      const mesh = new Soft(
        roof
          ? plain("card", [1, 0.62, 1], 0.035, [2, 8, 2], (p) => {
              if (p.y > -0.16) p.z *= Math.max(0.12, 1 - (p.y + 0.16) / 0.34);
            })
          : plain("card", [1, 0.32, 1], 0.035, [2, 3, 2]),
        color, simple, { rooted: false },
      );
      this.group.add(mesh);
      return { mesh, y: new Spring(0, 0, 11 - i * 0.8, 0.3), out: new Spring(0, 0, 12, 0.35), turn: new Spring(0.6, 0.6, 7, 0.4) };
    });
  }
  /** Where a tag for each layer belongs, relative to the slot's middle. */
  edge(i: number, slot: Slot) {
    const { mesh } = this.slabs[i]!;
    return [mesh.position.x - layersLayout(slot, 1)[0]!.width * 0.72, mesh.position.y] as const;
  }
  update(dt: number, s: SceneState) {
    const shown = this.appear(dt, s);
    if (!this.group.visible) return;
    this.open.target = s.on && s.age > 0.75 ? 1 : 0;
    this.open.step(dt);
    layersLayout(s.slot, this.open.value).forEach((layer, i) => {
      const slab = this.slabs[i]!;
      const chosen = s.layer === i;
      slab.y.target = layer.y + (i === 4 ? layer.height * 0.42 : 0);
      slab.out.target = chosen ? layer.width * 0.34 : 0;
      slab.turn.target = 0.62 + (chosen ? -0.24 : 0) + Math.sin(s.age * 0.5 + i * 0.5) * 0.05;
      const y = slab.y.step(dt);
      slab.mesh.position.set(slab.out.step(dt), y, slab.out.value * 0.4);
      slab.mesh.rotation.set(0.3, slab.turn.step(dt), 0);
      slab.mesh.scale.setScalar(layer.width * shown);
      slab.mesh.u.uBend.value.x = Math.max(-0.12, Math.min(0.12, -slab.out.velocity * 0.05));
      slab.mesh.u.uSquash.value = Math.max(-0.25, Math.min(0.25, slab.y.velocity * 0.07));
    });
  }
}

/** Two stands that never touch: a solid one for real data, a dashed one for the simulation. */
class Stands extends Piece {
  private readonly real: Group;
  private readonly simulated: Group;
  constructor(simple: boolean) {
    super();
    const disc = (r: number, h: number) => turned([[0.001, 0], ...rounded([[r * 0.5, 0], [r, 0], [r, h], [r * 0.5, h]], h * 0.3), [0.001, h]], NONE, { around: 64 });
    this.real = new Group();
    this.real.add(new Soft(disc(1.16, 0.26), PACK.blue, simple), new Soft(disc(0.98, 0.3), "#3f7fe6", simple));
    this.real.children[1]!.position.y = 0.02;
    this.simulated = new Group();
    const dashes = 18;
    for (let i = 0; i < dashes; i++) {
      const a = (i / dashes) * Math.PI * 2;
      const dash = new Soft(plain("plastic", [0.24, 0.26, 0.09], 0.04, [2, 2, 1]), PACK.plum, simple);
      dash.position.set(Math.sin(a) * 1.12, 0.13, Math.cos(a) * 1.12);
      dash.rotation.y = a;
      this.simulated.add(dash);
    }
    const top = new Soft(disc(0.98, 0.1), "#f0c4ea", simple);
    top.position.y = 0.17;
    this.simulated.add(top);
    this.group.add(this.real, this.simulated);
  }
  update(dt: number, s: SceneState) {
    const shown = this.appear(dt, s);
    if (!this.group.visible) return;
    [this.real, this.simulated].forEach((g, i) => {
      const stand = standLayout(s.slot)[i]!;
      const t = stand.radius;
      g.position.set(stand.x, stand.y - 0.3 * t, 0);
      g.scale.setScalar(Math.max(0.001, t * shown));
      g.rotation.set(0.2, i ? s.age * 0.12 : 0, 0);
    });
  }
}

/** The gold cut-off. Everything before it is contacted. */
class Gate extends Piece {
  private readonly at = new Spring(0, 0, 13, 0.36);
  private readonly frame: Soft;
  private readonly pane: Mesh<PlaneGeometry, MeshBasicMaterial>;
  constructor(simple: boolean) {
    super();
    this.group.rotation.set(TILT.queue[0], TILT.queue[1], 0);
    const path = new CatmullRomCurve3(
      ([[0, 0, 0.5], [0, 0.5, 0.5], [0, 0.94, 0.47], [0, 1, 0.36], [0, 1, 0], [0, 1, -0.36], [0, 0.94, -0.47], [0, 0.5, -0.5], [0, 0, -0.5]] as const).map((p) => new Vector3(...p)),
    );
    const tube = new TubeGeometry(path, 80, 0.024, 12);
    tube.deleteAttribute("uv");
    this.frame = new Soft(madeOf(tube, "brass"), PACK.gold, simple);
    this.pane = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({ color: "#ffd66b", transparent: true, opacity: 0.38, side: DoubleSide, depthWrite: false }));
    this.pane.rotation.y = Math.PI / 2;
    this.group.add(this.frame, this.pane);
  }
  update(dt: number, s: SceneState) {
    const shown = this.appear(dt, s);
    if (!this.group.visible) return;
    const steps = queueLayout(s.slot, s.values);
    const pitch = steps[1]!.x - steps[0]!.x;
    this.at.target = steps[0]!.x + (Math.min(10, Math.max(1, Math.round(s.share / 10))) - 0.5) * pitch;
    const x = this.at.step(dt);
    const tall = s.slot.h * 0.74;
    const deep = Math.min(tall * 0.5, pitch * 2.6);
    this.frame.scale.set(tall, tall * shown, deep);
    this.frame.position.set(x, steps[0]!.foot, 0);
    this.frame.u.uBend.value.x = Math.max(-0.3, Math.min(0.3, -this.at.velocity * 0.035));
    this.pane.scale.set(deep * 0.94, tall * 0.96 * Math.min(1, shown), 1);
    this.pane.position.set(x, steps[0]!.foot + (tall * 0.96 * shown) / 2, 0);
  }
}

export class Pieces {
  readonly bars: Bars;
  readonly queue: Bars;
  readonly belt: Belt;
  readonly layers: Layers;
  readonly stands: Stands;
  readonly gate: Gate;
  constructor(simple: boolean) {
    this.bars = new Bars(12, (slot, values) => barLayout(slot, values), () => PACK.blue, simple, TILT.bars);
    this.queue = new Bars(10, queueLayout, (i, s) => ((i + 1) * 10 <= s.share ? PACK.gold : PACK.white), simple, TILT.queue);
    this.belt = new Belt(simple);
    this.layers = new Layers(simple);
    this.stands = new Stands(simple);
    this.gate = new Gate(simple);
  }
  get all() {
    return [this.bars, this.queue, this.belt, this.layers, this.stands, this.gate];
  }
  dispose() {
    this.all.forEach((p) => p.dispose());
  }
}

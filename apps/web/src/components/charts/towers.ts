import {
  BoxGeometry, BufferAttribute, Color, DirectionalLight, DynamicDrawUsage, Group, HemisphereLight, InstancedBufferAttribute, InstancedMesh, Matrix4, Mesh, MeshDepthMaterial,
  MeshStandardMaterial, NeutralToneMapping, PCFShadowMap, PerspectiveCamera, PlaneGeometry, Raycaster, RGBADepthPacking, Scene, ShadowMaterial, Vector2, Vector3, WebGLRenderer,
  type BufferGeometry, type Texture,
} from "three";
import { softBox } from "@/components/stage/soft-geometry";
import { bakeStudio, studioLight } from "@/components/stage/studio";
import { watchView } from "@/components/ui/in-view";
import { clear } from "./clear";
import { PLUMS, RAMP, ramp } from "./scale";

/**
 * A grid of numbers as towers on a plate, as tall as their value. Drag turns it, a pointer or tap reads a tower,
 * and a tap sends a ripple through the towers around it. It shows the same grid as the flat view and the table,
 * never anything more.
 *
 * All charts of a page share one WebGL context: each is drawn in it and copied to the chart's own canvas.
 */
export type Tower = { row: number; col: number };
/** what stands beside the plate and in front of it: one name for each row and column, and a title for each side */
export type TowerNames = { rows: readonly string[]; cols: readonly string[]; rowsTitle?: string; colsTitle?: string; /** many long names in front: at an angle */ slant?: boolean };
export type TowerData = {
  /** null = withheld: a pale tile */
  values: readonly (readonly (number | null)[])[];
  /** the value as tall as a tower can be; the largest one if not given */
  top?: number;
  /** CSS colours instead of the light-to-dark blue */
  colors?: readonly (readonly string[])[];
  /** how dark the blue is, from 0 to 1; the height if not given */
  shades?: readonly (readonly (number | null)[])[];
  /** a glass sheet at this height: what rises through it is above it */
  level?: { at: number; text: string };
  /** a word on top of each tower: its value, where there are few enough to read */
  marks?: readonly (readonly (string | null)[])[];
  /** a gate across the plate after this many columns: where a list ends */
  gate?: { at: number; text: string };
};
type Events = { hover: (tower: Tower | null, at: { x: number; y: number }) => void; pick: (tower: Tower) => void; lost: () => void };

/** a name laid over the drawing: where it belongs, and how much room it takes */
type Word = { el: HTMLElement; at: Vector3; w: number; h: number };
type Side = "start" | "middle" | "end" | "slant";

const TALL = 3.2;
const [PALE, MARK] = ["#e3e8f4", "#ffb61e"];
const none = [0, 0, 0, 0] as const;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

// ------------------------------------------------------------------ the shared room
class Room {
  private static open: Room | null = null;
  /** The room, made for the first chart and kept while any chart is in it. */
  static enter(chart: { gone: () => void }) {
    const room = (this.open ??= new Room());
    room.charts.add(chart);
    return room;
  }

  readonly charts = new Set<{ gone: () => void }>();
  readonly ready: Promise<unknown>;
  private readonly renderer = new WebGLRenderer({ alpha: true, antialias: true });
  private readonly scene = new Scene();
  private readonly light: Texture = studioLight();
  private size = { w: 0, h: 0, dpr: 0 };
  private closed = false;
  readonly solid = this.towerPaint(false);
  /** diagonal stripes: simulated data, as everywhere on this site */
  readonly striped = this.towerPaint(true);
  readonly shade = lifted(new MeshDepthMaterial({ depthPacking: RGBADepthPacking }));
  readonly plate = new MeshStandardMaterial({ color: "#ffffff", roughness: 0.6 });
  readonly ground = new ShadowMaterial({ color: "#0a1040", opacity: 0.24 });
  readonly glass = new MeshStandardMaterial({ color: "#ffffff", roughness: 0.3, transparent: true, opacity: 0.5, depthWrite: false });
  readonly frame = new MeshStandardMaterial({ color: MARK, roughness: 0.4 });

  private constructor() {
    const { renderer, scene } = this;
    renderer.toneMapping = NeutralToneMapping;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = PCFShadowMap;
    renderer.setScissorTest(true);
    scene.environment = this.light;
    scene.environmentIntensity = 0.7;
    const sun = new DirectionalLight("#fff4e4", 2.3);
    sun.position.set(-5, 9, 6);
    sun.castShadow = true;
    sun.shadow.mapSize.setScalar(1024);
    sun.shadow.radius = 4;
    sun.shadow.bias = -0.0006;
    sun.shadow.normalBias = 0.03;
    Object.assign(sun.shadow.camera, { left: -7.4, right: 7.4, top: 6.5, bottom: -6.5, near: 1, far: 26 });
    scene.add(sun, new HemisphereLight("#ffffff", "#b9ccff", 0.6));
    renderer.domElement.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      const charts = [...this.charts];
      this.close();
      charts.forEach((c) => c.gone());
    });
    // every shader once before the first frame, so the page never stalls on one
    const one = new Group();
    for (const paint of [this.solid, this.striped]) one.add(towers(softBox([1, 1, 1], 0.1, { front: none }, { middle: [1, 1, 1] }), paint, this.shade, 1));
    const flat = new Mesh(new BoxGeometry(1, 1, 1), this.plate);
    flat.receiveShadow = true;
    for (const m of [this.glass, this.ground, this.frame]) one.add(new Mesh(flat.geometry, m));
    one.add(flat);
    scene.add(one);
    this.ready = renderer.compileAsync(scene, new PerspectiveCamera()).finally(() => {
      scene.remove(one);
      one.traverse((o) => o instanceof Mesh && (o.geometry as BufferGeometry).dispose());
    });
  }

  private towerPaint(striped: boolean) {
    const m = new MeshStandardMaterial({ roughness: 0.42 });
    lifted(m, striped);
    return m;
  }

  draw(group: Group, camera: PerspectiveCamera, onto: CanvasRenderingContext2D, w: number, h: number) {
    if (this.closed) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(3.4e6 / (w * h)));
    const { renderer, size } = this;
    if (w > size.w || h > size.h || dpr !== size.dpr) {
      Object.assign(size, { w: Math.max(w, size.w), h: Math.max(h, size.h), dpr });
      renderer.setPixelRatio(dpr);
      renderer.setSize(size.w, size.h, false);
    }
    renderer.setViewport(0, 0, w, h);
    renderer.setScissor(0, 0, w, h);
    this.scene.add(group);
    renderer.render(this.scene, camera);
    this.scene.remove(group);
    const [pw, ph] = [Math.round(w * dpr), Math.round(h * dpr)];
    if (onto.canvas.width !== pw || onto.canvas.height !== ph) Object.assign(onto.canvas, { width: pw, height: ph });
    else onto.clearRect(0, 0, pw, ph);
    const from = renderer.domElement;
    onto.drawImage(from, 0, from.height - ph, pw, ph, 0, 0, pw, ph);
  }

  leave(chart: { gone: () => void }) {
    this.charts.delete(chart);
    if (!this.charts.size) this.close();
  }
  private close() {
    if (this.closed) return;
    this.closed = true;
    if (Room.open === this) Room.open = null;
    [this.solid, this.striped, this.shade, this.plate, this.ground, this.glass, this.frame, this.light].forEach((x) => x.dispose());
    this.renderer.dispose();
    this.renderer.forceContextLoss(); // give the drawing context back now, not whenever memory is next cleaned
  }
}

/** Moves the upper half of a block up to its height, so its rounded edges keep their shape. */
function lifted<M extends MeshStandardMaterial | MeshDepthMaterial>(m: M, striped = false): M {
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace("#include <common>", `#include <common>\nattribute float tall;${striped ? "\nvarying vec3 vAt;" : ""}`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>\ntransformed.y += step(0.0, position.y) * (tall - 1.0);${striped ? "\nvAt = transformed;" : ""}`);
    if (striped)
      s.fragmentShader = s.fragmentShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vAt;")
        .replace("#include <color_fragment>", "#include <color_fragment>\nfloat stripe = (vAt.x + vAt.y - vAt.z) * 3.4;\nfloat edge = fwidth(stripe);\nfloat wave = abs(fract(stripe) - 0.5) * 2.0;\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0), 0.72 * smoothstep(0.52 - edge, 0.52 + edge, wave));");
  };
  m.customProgramCacheKey = () => `tower${striped ? "-striped" : ""}`;
  return m;
}

function towers(block: BufferGeometry, paint: MeshStandardMaterial, shade: MeshDepthMaterial, n: number) {
  const tall = new InstancedBufferAttribute(new Float32Array(n).fill(0.1), 1).setUsage(DynamicDrawUsage);
  block.setAttribute("tall", tall);
  const mesh = new InstancedMesh(block, paint, n);
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.customDepthMaterial = shade;
  mesh.frustumCulled = false;
  for (let i = 0; i < n; i++) mesh.setColorAt(i, new Color(PALE));
  return mesh;
}

/** Makes the light ahead of time, a little at a time, so the page keeps answering meanwhile. */
export { bakeStudio as prepare };

// ------------------------------------------------------------------ one chart
export class Towers {
  private readonly room: Room;
  private readonly onto: CanvasRenderingContext2D;
  private readonly group = new Group();
  private readonly camera = new PerspectiveCamera(26, 1, 0.1, 100);
  private readonly blocks: InstancedMesh;
  private readonly tall: InstancedBufferAttribute;
  /** the glass sheet in its marigold frame */
  private readonly sheet = new Group();
  private readonly cells: { value: number; v: number; /** its height, and where it is going: down when another row is chosen */ full: number; target: number; wave: number; waveV: number; wait: number; on: Color; to: Color; own: string }[];
  private readonly labels: Word[] = [];
  /** the values that ride on the towers */
  private tops: (Word & { cell: number })[] = [];
  /** the gate, and where it is along the plate */
  private readonly gate = new Group();
  private readonly door = still$(0);
  private readonly stop = new AbortController();
  private readonly watchers: { disconnect: () => void }[];
  private readonly ray = new Raycaster();
  private readonly gap: { x: number; z: number };
  private readonly block: { w: number; d: number; flat: number };
  private readonly yaw: { value: number; v: number; target: number };
  private readonly pitch: { value: number; v: number; target: number };
  private readonly across: number;
  private readonly down: number;
  /** the room for the names in front of the plate */
  private readonly apron: number;
  private level: Word | null = null;
  private sign: Word | null = null;
  /** where the camera stands: how far away, and how high it looks */
  private stand: { reach: number; rise: number } | null = null;
  private size = { w: 0, h: 0 };
  private held = -1;
  private focus: { row: number | null; col: number | null } = { row: null, col: null };
  private drag: { id: number; x: number; y: number; far: number } | null = null;
  private raf = 0;
  private last = 0;
  private ready = false;
  private seen = false;
  private dead = false;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly overlay: HTMLElement,
    names: TowerNames,
    private readonly events: Events,
    private readonly still: boolean,
    private readonly striped = false,
  ) {
    this.room = Room.enter(this);
    const { room, group } = this;
    this.onto = canvas.getContext("2d")!;
    [this.down, this.across] = [names.rows.length, names.cols.length];
    this.apron = names.slant ? 2.3 : 0.9;
    const x = Math.min(1.7, 11 / this.across);
    this.gap = { x, z: Math.min(1.45, 6.2 / this.down, this.down > 2 ? x * 1.45 : 1.45) };
    const [w, d] = [this.gap.x * 0.8, this.gap.z * 0.76];
    const r = clamp(Math.min(w, d) * 0.16, 0.05, 0.12);
    this.block = { w, d, flat: 2 * r + 0.01 };
    // a few rows are read from the front, many from a corner, and a narrow window sees the long side run away from it
    const narrow = canvas.clientWidth < canvas.clientHeight * 1.15;
    this.yaw = still$(narrow ? -0.92 : this.down > 2 ? -0.62 : -0.34);
    this.pitch = still$(narrow ? 0.7 : this.down > 2 ? 0.62 : 0.4);

    const plate = [this.across * this.gap.x + 0.6, 0.36, this.down * this.gap.z + 0.5] as const;
    const floor = new Mesh(softBox(plate, 0.16, { front: none }, { middle: [2, 2, 2] }), room.plate);
    floor.position.y = -0.18;
    floor.castShadow = floor.receiveShadow = true;
    const ground = new Mesh(new PlaneGeometry(26, 26).rotateX(-Math.PI / 2), room.ground);
    ground.position.y = -0.9; // the plate floats a little, so its shadow shows
    ground.receiveShadow = true;
    const [sw, sd, bar] = [plate[0] - 0.2, plate[2] - 0.15, 0.05];
    const glass = new Mesh(new BoxGeometry(sw, 0.02, sd), room.glass);
    glass.renderOrder = 2;
    this.sheet.add(glass);
    for (const s of [-1, 1]) {
      const [long, short] = [new Mesh(new BoxGeometry(sw + bar, bar, bar), room.frame), new Mesh(new BoxGeometry(bar, bar, sd + bar), room.frame)];
      long.position.z = (s * sd) / 2;
      short.position.x = (s * sw) / 2;
      this.sheet.add(long, short);
    }
    this.sheet.visible = false;
    const [post, high] = [0.13, TALL + 0.55];
    for (const s of [-1, 1]) {
      const leg = new Mesh(new BoxGeometry(post, high, post), room.frame);
      leg.position.set(0, high / 2, (s * plate[2]) / 2);
      leg.castShadow = true;
      this.gate.add(leg);
    }
    const beam = new Mesh(new BoxGeometry(post, post * 1.8, plate[2] + post), room.frame);
    beam.position.y = high;
    beam.castShadow = true;
    this.gate.add(beam);
    this.gate.visible = false;

    const n = this.down * this.across;
    this.cells = Array.from({ length: n }, () => ({ value: this.block.flat, v: 0, full: this.block.flat, target: this.block.flat, wave: 0, waveV: 0, wait: 0, on: new Color(PALE), to: new Color(PALE), own: PALE }));
    this.blocks = towers(softBox([w, 1, d], r, { front: none }, { middle: [1, 1, 1] }), striped ? room.striped : room.solid, room.shade, n);
    this.tall = this.blocks.geometry.getAttribute("tall") as InstancedBufferAttribute;
    const m = new Matrix4();
    for (let i = 0; i < n; i++) this.blocks.setMatrixAt(i, m.makeTranslation(this.x(i % this.across), 0.5, this.z(Math.floor(i / this.across))));
    group.add(floor, ground, this.blocks, this.sheet, this.gate);

    const front = (this.down * this.gap.z) / 2 + (names.slant ? 0.42 : 0.6);
    names.cols.forEach((name, c) => name && this.labels.push(this.word(name, new Vector3(this.x(c), 0, front), names.slant ? "slant" : "middle")));
    const left = -(this.across * this.gap.x) / 2 - 0.5;
    names.rows.forEach((name, q) => name && this.labels.push(this.word(name, new Vector3(left, 0, this.z(q)), "end"))); // after the columns: in a small window some rows give way
    if (names.rowsTitle) this.labels.push(this.word(names.rowsTitle, new Vector3(left, 0, this.z(0) - Math.max(0.7, this.gap.z * 0.8)), "end", true));
    if (names.colsTitle) this.labels.push(this.word(names.colsTitle, new Vector3(this.x(this.across - 1) * 0.3, 0, front + 1), "start", true));

    const { signal } = this.stop;
    canvas.addEventListener("pointerdown", (e) => this.press(e), { signal });
    canvas.addEventListener("pointermove", (e) => this.move(e), { signal });
    canvas.addEventListener("pointerup", (e) => this.lift(e), { signal });
    canvas.addEventListener("pointercancel", () => (this.drag = null), { signal });
    canvas.addEventListener("pointerleave", (e) => e.pointerType === "mouse" && this.show(null), { signal });
    document.addEventListener("pointerdown", (e) => e.target !== canvas && this.show(null), { signal, capture: true });
    window.addEventListener("scroll", () => this.show(null), { signal, passive: true });
    const resize = new ResizeObserver(() => this.fit());
    resize.observe(canvas);
    // it moves only while someone can see it: a change made further up plays when its chart comes into view
    const look = watchView(canvas, (inView) => {
      this.seen = inView;
      this.wake();
    }, { threshold: 0.12 });
    this.watchers = [resize, look];
    this.fit();
    void room.ready.then(() => {
      this.ready = true;
      this.wake();
    });
  }

  private x = (col: number) => (col - (this.across - 1) / 2) * this.gap.x;
  private z = (row: number) => (row - (this.down - 1) / 2) * this.gap.z;
  private word(text: string, at: Vector3, side: Side = "middle", title = false): Word {
    const el = document.createElement("span");
    el.textContent = text;
    el.className = `absolute left-0 top-0 whitespace-nowrap text-[0.8125rem] sm:text-base ${title ? "font-extrabold" : "font-semibold"}`;
    el.style.visibility = "hidden"; // until the first drawing says where it belongs
    this.overlay.append(el);
    const h = el.offsetHeight * 0.75; // the letters, without the space between lines
    const w = side === "slant" ? h * 1.1 : el.offsetWidth; // side by side, slanted names take up no more than their height
    el.dataset.side = side;
    return { el, at, w, h };
  }

  /** A word on a small plate of its own, so it can be read in front of a tower. */
  private plaque(text: string, at: Vector3, ground: string): Word {
    const word = this.word(text, at);
    word.el.className += ` rounded px-2 leading-7 tabular sm:text-lg sm:leading-8 text-foreground ${ground}`;
    return { ...word, w: word.el.offsetWidth, h: word.el.offsetHeight };
  }

  /** New values. The towers spring to them in a wave that runs across the plate. */
  set({ values, top, colors, shades, level, marks, gate }: TowerData) {
    const most = top ?? (Math.max(...values.flat().map((v) => v ?? 0)) || 1);
    this.cells.forEach((c, i) => {
      const [row, col] = [Math.floor(i / this.across), i % this.across];
      const v = values[row]![col]!;
      const share = clamp((v ?? 0) / most, 0, 1);
      c.full = Math.max(this.block.flat, share * TALL);
      c.own = v === null ? PALE : (colors?.[row]?.[col] ?? ramp(shades?.[row]?.[col] ?? share, this.striped ? PLUMS : RAMP).replace(/ /g, ","));
      c.wait = this.still ? 0 : 0.42 * (col / this.across) + 0.16 * (row / this.down);
    });
    this.level?.el.remove();
    this.level = null;
    this.sheet.visible = Boolean(level);
    if (level) {
      this.sheet.position.y = clamp(level.at / most, 0, 1) * TALL;
      this.level = this.plaque(level.text, new Vector3((this.across * this.gap.x) / 2 + 0.2, this.sheet.position.y, (this.down * this.gap.z) / 2 + 0.1), "bg-gold");
    }
    this.sign?.el.remove();
    this.sign = null;
    if (gate) {
      this.door.target = (gate.at - this.across / 2) * this.gap.x;
      if (this.still || !this.gate.visible) this.door.value = this.door.target;
      this.sign = this.plaque(gate.text, new Vector3(this.door.value, TALL + 0.95, (this.down * this.gap.z) / 2), "bg-gold");
    }
    this.gate.visible = Boolean(gate);
    this.tops.forEach((t) => t.el.remove());
    this.tops = (marks ?? []).flatMap((line, q) => line.flatMap((text, c) => (text ? [{ ...this.plaque(text, new Vector3(this.x(c), 0, this.z(q)), "bg-white/85"), cell: q * this.across + c }] : [])));
    this.paint();
  }
  /** Leaves one row or column standing: the others sink to pale tiles. */
  look(row: number | null, col: number | null) {
    if (row === this.focus.row && col === this.focus.col) return;
    this.focus = { row, col };
    if (!this.still) this.cells.forEach((c, i) => (c.wait = 0.36 * ((i % this.across) / this.across)));
    this.paint();
  }
  /** For the turn buttons. */
  turn(by: number) {
    const to = clamp(this.yaw.target + by, -1.35, 1.35);
    if (this.still) this.yaw.value = to;
    else if (to === this.yaw.target) this.yaw.v += by * 5; // at the end of its turn it gives a little, and swings back
    this.yaw.target = to;
    this.wake();
  }
  /** Marks one tower, and says where its top is. */
  show(tower: Tower | null) {
    const i = tower ? tower.row * this.across + tower.col : -1;
    if (i === this.held) return;
    this.held = i;
    if (!tower) this.events.hover(null, { x: 0, y: 0 });
    else {
      const p = new Vector3(this.x(tower.col), this.cells[i]!.target, this.z(tower.row)).project(this.camera);
      this.events.hover(tower, { x: (p.x * 0.5 + 0.5) * this.size.w, y: (0.5 - p.y * 0.5) * this.size.h });
    }
    this.paint();
  }

  /** The drawing context was lost: whoever shows this chart falls back to the flat view. */
  gone() {
    this.dispose();
    this.events.lost();
  }
  dispose() {
    if (this.dead) return;
    this.dead = true;
    cancelAnimationFrame(this.raf);
    this.stop.abort();
    this.watchers.forEach((w) => w.disconnect());
    this.labels.forEach((l) => l.el.remove());
    for (const w of [this.level, this.sign, ...this.tops]) w?.el.remove();
    this.group.traverse((o) => o instanceof Mesh && (o.geometry as BufferGeometry).dispose());
    this.blocks.dispose();
    this.room.leave(this);
  }

  private paint() {
    this.cells.forEach((c, i) => {
      const [row, col] = [Math.floor(i / this.across), i % this.across];
      const out = (this.focus.row !== null && this.focus.row !== row) || (this.focus.col !== null && this.focus.col !== col);
      c.target = out ? this.block.flat : c.full;
      if (this.still) c.value = c.target;
      c.to.set(i === this.held ? MARK : out ? PALE : c.own);
      if (this.still || i === this.held) c.on.copy(c.to);
    });
    this.wake();
  }
  private fit() {
    const { clientWidth: w, clientHeight: h } = this.canvas;
    if (!w || !h || this.dead) return;
    this.size = { w, h };
    this.stand = null;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.wake();
  }
  private wake() {
    if (!this.raf && !this.dead && this.ready && this.seen && this.size.w) this.raf = requestAnimationFrame(this.frame);
  }
  private frame = (now: number) => {
    this.raf = 0;
    if (this.dead) return;
    const dt = Math.min(0.032, (now - this.last) / 1000 || 0.016);
    this.last = now;
    let busy = this.spin(this.yaw, dt);
    busy = this.spin(this.pitch, dt) || busy;
    if (this.sign) {
      busy = this.spin(this.door, dt) || busy;
      this.gate.position.x = this.sign.at.x = this.door.value;
    }
    busy = this.grow(dt) || busy;
    busy = this.aim(dt) || busy;
    this.name();
    this.room.draw(this.group, this.camera, this.onto, this.size.w, this.size.h);
    if (busy) this.wake();
  };

  /** Puts the names where their rows and columns are now. Where two would touch, the later one gives way. */
  private name() {
    const p = new Vector3();
    const tops = this.tops.filter((t) => {
      const c = this.cells[t.cell]!;
      t.at.y = Math.max(this.block.flat, c.value + c.wave) + 0.26;
      const standing = c.target === c.full;
      if (!standing) t.el.style.visibility = "hidden";
      return standing;
    });
    const all = [this.sign, this.level, ...this.labels, ...tops].filter((w) => w !== null);
    const spots = all.map(({ el, at, w, h }) => {
      p.copy(at).project(this.camera);
      const x = (p.x * 0.5 + 0.5) * this.size.w + { start: w / 2, middle: 0, end: -w / 2, slant: 0 }[el.dataset.side as Side];
      return { x: clamp(x, w / 2 + 4, Math.max(w / 2 + 4, this.size.w - w / 2 - 4)), y: (0.5 - p.y * 0.5) * this.size.h, w: w + 6, h };
    });
    const free = clear(spots);
    all.forEach(({ el }, i) => {
      const slant = el.dataset.side === "slant";
      el.style.transform = `translate3d(${spots[i]!.x.toFixed(1)}px, ${spots[i]!.y.toFixed(1)}px, 0) ${slant ? "translate(0, -50%) rotate(56deg)" : "translate(-50%, -50%)"}`;
      if (slant) el.style.transformOrigin = "0 50%";
      el.style.visibility = free[i] ? "visible" : "hidden";
    });
  }
  /** Stands where the whole chart, its names and tallest towers included, just fits the window from this side. */
  private aim(dt: number) {
    const { camera } = this;
    const [yaw, pitch] = [this.yaw.value, this.pitch.value];
    const from = new Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
    const [half, deep] = [(this.across * this.gap.x) / 2, (this.down * this.gap.z) / 2];
    const widest = Math.max(0, ...this.labels.filter((l) => l.el.dataset.side === "end").map((l) => l.w)) / this.size.w; // the longest row name, as a share of the window
    const p = new Vector3();
    const place = (reach: number, rise: number) => {
      camera.position.copy(from).multiplyScalar(reach);
      camera.position.y += rise;
      camera.lookAt(0, rise, 0);
      camera.updateMatrixWorld();
    };
    let [reach, rise] = [18, 0.9];
    for (let i = 0; i < 4; i++) {
      place(reach, rise);
      let [wide, low, high] = [0, 9, -9];
      const include = (x: number, y: number, z: number, names = 0) => {
        p.set(x, y, z).project(camera);
        wide = Math.max(wide, Math.abs(p.x) + (p.x < 0 ? names : 0));
        low = Math.min(low, p.y);
        high = Math.max(high, p.y);
      };
      for (const z of [-deep - 0.4, deep + this.apron]) {
        include(-half - 0.6, 0, z, 1.6 * widest * Math.max(0, Math.cos(yaw)));
        include(half + 0.4, 0, z);
      }
      this.cells.forEach((c, k) => include(this.x(k % this.across), c.target + (this.tops.length ? 0.5 : 0.1), this.z(Math.floor(k / this.across))));
      if (this.sign) include(this.door.target, TALL + 1.1, 0);
      reach *= Math.max(wide / 0.96, (high - low) / 1.8);
      rise += ((high + low) / 2) * Math.tan((camera.fov * Math.PI) / 360) * reach * 0.9;
    }
    // new values have new tops: walk to the new place instead of jumping there
    this.stand ??= { reach, rise };
    const step = this.still || this.drag ? 1 : 1 - Math.exp(-dt * 7);
    this.stand.reach += (reach - this.stand.reach) * step;
    this.stand.rise += (rise - this.stand.rise) * step;
    place(this.stand.reach, this.stand.rise);
    return Math.abs(reach - this.stand.reach) + Math.abs(rise - this.stand.rise) > 0.01;
  }
  private spin(s: { value: number; v: number; target: number }, dt: number) {
    s.v += (70 * (s.target - s.value) - 11 * s.v) * dt;
    s.value += s.v * dt;
    return Math.abs(s.v) + Math.abs(s.target - s.value) > 0.002;
  }
  private grow(dt: number) {
    let busy = false;
    const { across } = this;
    const h = dt / 2;
    for (let k = 0; k < 2; k++) {
      this.cells.forEach((c, i) => {
        if (c.wait > 0) c.wait -= h;
        else c.v += (120 * (c.target - c.value) - 9 * c.v) * h;
        // a tap travels: each tower is tugged by its neighbours
        const col = i % across;
        const near = (j: number, ok: boolean) => (ok ? this.cells[j]!.wave - c.wave : 0);
        const pull = near(i - 1, col > 0) + near(i + 1, col < across - 1) + near(i - across, i >= across) + near(i + across, i + across < this.cells.length);
        c.waveV += (260 * pull - 46 * c.wave - 3.4 * c.waveV) * h;
      });
      for (const c of this.cells) {
        c.value += c.v * h;
        c.wave += c.waveV * h;
      }
    }
    const blend = 1 - Math.exp(-dt * 11);
    this.cells.forEach((c, i) => {
      if (c.wait > 0 || Math.abs(c.v) + Math.abs(c.target - c.value) + Math.abs(c.wave) + Math.abs(c.waveV) * 0.2 > 0.004) busy = true;
      c.on.lerp(c.to, blend);
      if (Math.abs(c.on.r - c.to.r) + Math.abs(c.on.g - c.to.g) + Math.abs(c.on.b - c.to.b) > 0.01) busy = true;
      else c.on.copy(c.to);
      this.tall.setX(i, Math.max(this.block.flat, c.value + c.wave));
      this.blocks.setColorAt(i, c.on);
    });
    this.tall.needsUpdate = true;
    (this.blocks.instanceColor as BufferAttribute).needsUpdate = true;
    return busy;
  }

  // ------------------------------------------------------------------ hands
  /** The tower under the pointer: a ray against each one's real height. */
  private under(e: PointerEvent): Tower | null {
    const r = this.canvas.getBoundingClientRect();
    this.ray.setFromCamera(new Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2), this.camera);
    const { origin: o, direction: d } = this.ray.ray;
    let [best, nearest] = [-1, Infinity];
    this.cells.forEach((c, i) => {
      const [cx, cz] = [this.x(i % this.across), this.z(Math.floor(i / this.across))];
      const lo = [cx - this.gap.x * 0.45, 0, cz - this.gap.z * 0.42];
      const hi = [cx + this.gap.x * 0.45, Math.max(0.2, c.value), cz + this.gap.z * 0.42];
      let [near, far] = [0, Infinity];
      (["x", "y", "z"] as const).forEach((axis, k) => {
        const [a, b] = [(lo[k]! - o[axis]) / d[axis], (hi[k]! - o[axis]) / d[axis]];
        near = Math.max(near, Math.min(a, b));
        far = Math.min(far, Math.max(a, b));
      });
      if (near <= far && near < nearest) [best, nearest] = [i, near];
    });
    return best < 0 ? null : { row: Math.floor(best / this.across), col: best % this.across };
  }
  private press(e: PointerEvent) {
    this.drag = { id: e.pointerId, x: e.clientX, y: e.clientY, far: 0 };
    this.canvas.setPointerCapture(e.pointerId);
  }
  private move(e: PointerEvent) {
    const d = this.drag;
    if (!d) {
      if (e.pointerType === "mouse") this.show(this.under(e));
      return;
    }
    const [dx, dy] = [e.clientX - d.x, e.clientY - d.y];
    Object.assign(d, { x: e.clientX, y: e.clientY, far: d.far + Math.hypot(dx, dy) });
    this.yaw.target = clamp(this.yaw.target - dx * 0.0075, -1.35, 1.35);
    this.pitch.target = clamp(this.pitch.target + dy * 0.005, 0.24, 1.25);
    if (this.still) [this.yaw.value, this.pitch.value] = [this.yaw.target, this.pitch.target];
    if (d.far > 6) this.show(null);
    this.wake();
  }
  private lift(e: PointerEvent) {
    const d = this.drag;
    this.drag = null;
    if (!d || d.far > 8) return;
    const tower = this.under(e);
    const i = tower ? tower.row * this.across + tower.col : -1;
    this.show(e.pointerType !== "mouse" && i === this.held ? null : tower); // a second tap closes it
    if (!tower) return;
    if (!this.still) this.cells[i]!.waveV -= 15; // pushed down, then the ripple spreads
    this.events.pick(tower);
    this.wake();
  }
}

const still$ = (value: number) => ({ value, v: 0, target: value });
